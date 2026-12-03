'use client';
// src/app/dashboard/targets/[id]/page.tsx
// Target Details. Standalone targets have 8 tabs:
//   Overview · Scans · AI Pentest · Findings · Attack Surface · Intelligence · Access · Reports
// Scans holds Scans | Schedules; Access holds Ownership | Auth & Roles | Credentials.
// Tab and view live in the URL (?tab=…&view=…). Old keys (risk, ai-summary, timeline,
// credentials, verification) still resolve via resolveTab() so deep links keep working.
// One AssetIntelligenceProvider shares the /intelligence profile and AI Summary across tabs.

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import EditTargetModal from '@/components/targets/EditTargetModal';
import { enterIn } from '@/lib/animations';
import PresetModal from '@/components/scans/PresetModal';
import { TargetHeader } from '@/features/targets/components/TargetHeader';
import { OverviewTab, type TargetScan } from '@/features/targets/components/OverviewTab';
import { SubdomainsTab }    from '@/features/targets/components/SubdomainsTab';
import { FindingsTab }      from '@/features/targets/components/FindingsTab';
import { TargetScansTab } from '@/features/targets/components/TargetScansTab';
import { TargetAiPentestTab } from '@/features/targets/components/TargetAiPentestTab';
import { TargetReportsTab } from '@/features/targets/components/TargetReportsTab';
import { TargetAccessTab } from '@/features/targets/components/TargetAccessTab';
import { AttackSurfaceTab } from '@/features/targets/components/AttackSurfaceTab';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { AssetIntelligenceTab, AssetIntelligenceProvider } from '@/features/targets/intelligence';
import { getTabKeys, resolveTab } from '@/features/targets/components/target-tabs';
import type { AccessView, ScansView, TabView } from '@/features/targets/components/target-tabs';
import type { Tab, TabDef, VisibleTab } from '@/features/targets/components/TargetHeader';
import { isAiPentestEnabled } from '@/lib/config/features';

interface TargetDetail {
    id: string;
    host: string;
    name: string | null;
    tags: string[];
    notes: string | null;
    is_active: boolean;
    is_group: boolean;
    type?: string;
    parent_id: string | null;
    parent?: { id: string; host: string; name: string | null } | null;
    created_at: string;
    updated_at?: string | null;
    created_by_name?: string | null;
    last_scanned_at: string | null;
    default_preset?: string | null;
    stats?: {
        total_scans: number;
        open_findings: number;
        total_findings: number;
        fixed_findings: number;
        score: number;
        by_severity: Record<string, number>;
        open_by_severity: Record<string, number>;
        last_scan_status: string | null;
        child_count?: number;
        children_at_risk?: {
            id: string; host: string; score: number;
            open_critical: number; open_high: number;
        }[];
    };
    is_verified?: boolean;
    verified_at?: string | null;
    verification_method?: string | null;
    score_history?: { score: number; recorded_at: string }[];
    children?: {
        id: string; host: string; name: string | null; tags: string[];
        is_active: boolean; last_scanned_at: string | null;
        stats: {
            total_scans: number; open_findings: number;
            total_findings: number; score: number;
            by_severity: Record<string, number>; last_scan_status: string | null;
        };
    }[];
}

function TargetDetailPageContent() {
    const params       = useParams();
    const router       = useRouter();
    const pathname     = usePathname();
    const searchParams = useSearchParams();
    const targetId     = params.id as string;

    const [target,       setTarget]       = useState<TargetDetail | null>(null);
    const [scans,        setScans]        = useState<TargetScan[]>([]);
    const [loading,      setLoading]      = useState(true);
    const [scansLoading, setScansLoading] = useState(true);
    const [scansError,   setScansError]   = useState(false);
    const [error,        setError]        = useState('');
    // Requested tab / view come from the URL and are resolved (allowlisted) against the target type at render.
    const requestedTab  = searchParams.get('tab');
    const requestedView = searchParams.get('view');
    const [deleteConfirm, setDeleteConfirm] = useState(false);
    const [deleting,     setDeleting]    = useState(false);
    const [deleteError,  setDeleteError] = useState('');
    const [editOpen,     setEditOpen]    = useState(false);
    const [scanModalOpen, setScanModalOpen] = useState(false);
    // Severity to pre-select when the Findings tab is opened from an Intelligence severity pill.
    const [findingsSeverity, setFindingsSeverity] = useState('');
    const [credsCount,   setCredsCount]   = useState<number | undefined>(undefined);
    const [asmStagedCount, setAsmStagedCount] = useState<number | undefined>(undefined);

    useSetBreadcrumb(targetId, target?.host);

    useEffect(() => {
        if (target?.host) {
            document.title = `${target.host} — Targets — Pentoolkit`;
        }
        return () => { document.title = 'Pentoolkit'; };
    }, [target?.host]);

    useEffect(() => {
        let cancelled = false;
        ptkClient.get(`/api/v2/targets/${targetId}/summary`)
            .then(r => { if (!cancelled) setTarget(r.data?.data ?? r.data); })
            .catch(() => { if (!cancelled) setError('Target not found'); })
            .finally(() => { if (!cancelled) setLoading(false); });
        ptkClient.get(`/api/v2/targets/${targetId}/scans`, { params: { limit: 50 } })
            .then(r => {
                if (!cancelled) {
                    const list = Array.isArray(r.data?.data) ? r.data.data : (r.data?.items ?? []);
                    setScans(list);
                }
            })
            .catch(() => { if (!cancelled) setScansError(true); })
            .finally(() => { if (!cancelled) setScansLoading(false); });
        ptkClient.get(`/api/v2/targets/${targetId}/credentials`)
            .then(r => { if (!cancelled) setCredsCount(r.data?.total ?? r.data?.items?.length ?? 0); })
            .catch(() => { /* silent fallback */ });
        targetsAPI.getAsmSummary(targetId)
            .then(data => {
                if (!cancelled) {
                    const count = data?.staged_count ?? data?.staged_for_review;
                    if (count !== undefined) setAsmStagedCount(count);
                }
            })
            .catch(() => { /* silent fallback */ });
        return () => { cancelled = true; };
    }, [targetId]);

    // Updates ?tab / ?view in place (no navigation, no server round-trip) and keeps other params.
    const navigate = (nextTab: Tab, nextView?: TabView) => {
        const next = new URLSearchParams(searchParams.toString());
        next.set('tab', nextTab);
        if (nextView) next.set('view', nextView); else next.delete('view');
        window.history.replaceState(null, '', `${pathname}?${next.toString()}`);
    };
    const setTab = (t: Tab) => navigate(t);

    const refreshScans = () => {
        setScansError(false);
        ptkClient.get(`/api/v2/targets/${targetId}/scans`, { params: { limit: 50 } })
            .then(r => {
                const list = Array.isArray(r.data?.data) ? r.data.data : (r.data?.items ?? []);
                setScans(list);
            })
            .catch(() => setScansError(true));
    };

    const handleDelete = async () => {
        if (deleting) return;
        setDeleting(true);
        setDeleteError('');
        try {
            await ptkClient.delete(`/api/v2/targets/${targetId}`);
            // Navigation is deferred to onAfterClose so it doesn't unmount
            // this page before the modal's close animation finishes.
            setDeleteConfirm(false);
        } catch (err: unknown) {
            setDeleting(false);
            setDeleteError(extractApiError(err, 'Failed to delete target.'));
        }
    };

    if (loading) return (
        <SkeletonContainer label="Loading target details" className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-16 flex flex-col gap-4">
            {/* TargetHeader card shell */}
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-2">
                        <Skeleton width={96} height={12} />
                        <div className="flex items-center gap-2.5">
                            <Skeleton width={220} height={22} />
                            <Skeleton width={68} height={22} radius={999} />
                            <Skeleton width={76} height={22} radius={999} />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Skeleton width={110} height={36} radius={8} />
                        <Skeleton width={96} height={36} radius={8} />
                        <Skeleton width={36} height={36} radius={8} />
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                    {[84, 96, 72, 92, 82, 110, 92].map((w, i) => (
                        <Skeleton key={i} width={w} height={32} radius={8} />
                    ))}
                </div>
            </div>

            {/* OverviewTab Row 1: 3-column bento strip */}
            <div className="grid min-w-0 grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-[var(--border-default)] bg-[var(--border-default)] shadow-xs md:grid-cols-2 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)_minmax(0,1fr)]">
                <div className="bg-[var(--bg-card)] p-6 flex items-center gap-5 md:col-span-2 xl:col-span-1">
                    <Skeleton width={108} height={108} radius={999} className="shrink-0" />
                    <div className="space-y-2 flex-1">
                        <Skeleton width={100} height={12} />
                        <Skeleton width={72} height={26} />
                        <Skeleton width={120} height={11} />
                    </div>
                </div>
                <div className="bg-[var(--bg-card)] p-6 flex items-center gap-5">
                    <Skeleton width={104} height={104} radius={999} className="shrink-0" />
                    <div className="space-y-2 flex-1">
                        {[0, 1, 2, 3].map(i => <Skeleton key={i} width="85%" height={12} />)}
                    </div>
                </div>
                <div className="bg-[var(--bg-card)] p-6 grid grid-cols-2 gap-4">
                    {[0, 1, 2, 3].map(i => (
                        <div key={i} className="space-y-1.5">
                            <Skeleton width={72} height={10} />
                            <Skeleton width={48} height={22} />
                        </div>
                    ))}
                </div>
            </div>

            {/* OverviewTab Row 2: Chart + AI Summary */}
            <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4">
                    <Skeleton width={170} height={16} />
                    <Skeleton width="100%" height={220} radius={10} />
                </div>
                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
                    <Skeleton width={140} height={16} />
                    <Skeleton width="100%" height={12} />
                    <Skeleton width="88%" height={12} />
                    <Skeleton width="72%" height={12} />
                    <Skeleton width="100%" height={96} radius={10} />
                </div>
            </div>

            {/* OverviewTab Row 3: 2-column cards */}
            <div className="grid min-w-0 gap-5 lg:grid-cols-2">
                {[0, 1].map(i => (
                    <div key={i} className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-3">
                        <Skeleton width={150} height={16} />
                        <Skeleton width="100%" height={160} radius={10} />
                    </div>
                ))}
            </div>
        </SkeletonContainer>
    );

    if (error || !target) return (
        <div style={{ padding: '24px' }}>
            <button
                onClick={() => router.push('/dashboard/targets')}
                style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-sans)', padding: 0 }}>
                <ArrowLeft size={14} /> Back to Targets
            </button>
            <div style={{ padding: '24px', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', fontSize: 12 }}>
                {error || 'Target not found'}
            </div>
        </div>
    );

    const stats   = target.stats;
    const isGroup = target.is_group;

    const { tab, view, section: intelSection } = resolveTab(requestedTab, isGroup, requestedView);
    const scansView: ScansView   = view === 'schedules' ? 'schedules' : 'scans';
    const accessView: AccessView = view === 'auth-roles' ? 'auth-roles' : 'ownership';

    const aiEnabled = isAiPentestEnabled();
    const TAB_META: Record<VisibleTab, { label: string; badge?: number; badgeText?: string }> = {
        overview:     { label: 'Overview' },
        subdomains:   { label: 'Subdomains',      badge: stats?.child_count },
        scans:        { label: 'Scans',           badge: stats?.total_scans },
        'ai-pentest': { label: 'AI Pentest',      badgeText: aiEnabled ? undefined : 'Soon' },
        findings:     { label: 'Findings',        badge: stats?.open_findings },
        surface:      { label: 'Attack Surface',  badge: asmStagedCount },
        intelligence: { label: 'Intelligence' },
        access:       { label: 'Access',          badge: credsCount },
        reports:      { label: 'Reports' },
    };
    const TABS: TabDef[] = getTabKeys(isGroup).map(key => ({ key, ...TAB_META[key] }));

    return (
        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-16 flex flex-col gap-4 font-sans animate-fadeIn">

            {/* Target Header */}
            <TargetHeader
                target={target}
                scans={scans}
                tabs={TABS}
                activeTab={tab}
                onTabChange={t => { setFindingsSeverity(''); setTab(t); }}
                onDeleteClick={() => setDeleteConfirm(true)}
                onEditClick={() => setEditOpen(true)}
                onPresetSaved={(preset) => setTarget(prev => prev ? { ...prev, default_preset: preset } : prev)}
            />

            {/* Tab content — one provider shares /intelligence + AI Summary across tabs */}
            <AssetIntelligenceProvider key={targetId} targetId={targetId}>
                <div key={tab} style={enterIn('fade-in', 200, 30)}>
                    {tab === 'overview' && (
                        <OverviewTab
                            target={{ ...target, id: targetId }}
                            scans={scans}
                            credentialsTotal={credsCount}
                            onScanLaunched={() => setScanModalOpen(true)}
                            scansLoading={scansLoading}
                            scansError={scansError}
                            onRetryScans={refreshScans}
                            onViewAllScans={() => setTab('scans')}
                            onViewFindings={severity => { setFindingsSeverity(severity ?? ''); setTab('findings'); }}
                            onNavigate={setTab}
                        />
                    )}
                    {tab === 'subdomains'  && <SubdomainsTab target={target} />}
                    {tab === 'findings'    && <FindingsTab targetId={targetId} initialSeverity={findingsSeverity} />}
                    {tab === 'scans'       && (
                        <TargetScansTab
                            targetId={targetId}
                            targetHost={target.host}
                            isGroup={isGroup}
                            view={scansView}
                            onViewChange={v => navigate('scans', v)}
                            scans={scans}
                            loading={scansLoading}
                            error={scansError}
                            onRetry={refreshScans}
                        />
                    )}
                    {tab === 'surface'     && <AttackSurfaceTab targetId={targetId} isGroup={isGroup} onStagedCountChange={setAsmStagedCount} />}
                    {tab === 'ai-pentest'  && (
                        <TargetAiPentestTab target={{ id: targetId, host: target.host, name: target.name, is_verified: target.is_verified }} />
                    )}
                    {tab === 'intelligence' && (
                        <AssetIntelligenceTab
                            targetId={targetId}
                            focusSection={intelSection}
                            onViewFindings={(severity) => { setFindingsSeverity(severity ?? ''); setTab('findings'); }}
                            onViewScans={() => setTab('scans')}
                        />
                    )}
                    {tab === 'access' && (
                        <TargetAccessTab
                            targetId={targetId}
                            targetHost={target.host}
                            view={accessView}
                            onViewChange={v => navigate('access', v)}
                            onVerified={() => setTarget(prev => prev ? { ...prev, is_verified: true, verified_at: new Date().toISOString() } : prev)}
                            onRevoked={() => setTarget(prev => prev ? { ...prev, is_verified: false, verified_at: null } : prev)}
                            onCredentialsCountChange={setCredsCount}
                        />
                    )}
                    {tab === 'reports' && (
                        <TargetReportsTab
                            targetHost={target.host}
                            hasCompletedScans={scans.some(s => s.status.toLowerCase() === 'completed')}
                        />
                    )}
                </div>
            </AssetIntelligenceProvider>

            {/* Edit modal */}
            {editOpen && target && (
                <EditTargetModal
                    targetId={targetId}
                    initial={{ name: target.name, tags: target.tags, notes: target.notes }}
                    onClose={() => setEditOpen(false)}
                    onUpdated={(patch) => setTarget(prev => prev ? { ...prev, ...patch } : prev)}
                />
            )}

            {/* Delete confirm */}
            <ActionConfirmModal
                open={deleteConfirm}
                intent="danger"
                title={isGroup ? 'Delete Group' : 'Delete Target'}
                description={isGroup
                    ? `Remove group "${target.host}"? Child targets will become standalone — scans and findings are preserved.`
                    : `Remove "${target.host}" from your inventory? Scans and findings are preserved.`}
                consequences={isGroup ? [
                    { icon: 'lose', text: 'The target group will be permanently deleted' },
                    { icon: 'gain', text: 'Child targets will become standalone' },
                    { icon: 'gain', text: 'Scans and findings are preserved' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ] : [
                    { icon: 'lose', text: 'The target will be removed from inventory' },
                    { icon: 'gain', text: 'Scans and findings are preserved' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ]}
                confirmLabel={deleting ? 'Deleting…' : isGroup ? 'Delete Group' : 'Delete Target'}
                cancelLabel="Cancel"
                error={deleteError || undefined}
                loading={deleting}
                onConfirm={handleDelete}
                onAfterClose={() => router.push('/dashboard/targets')}
                onCancel={() => { setDeleteConfirm(false); setDeleteError(''); }}
                onOpenChange={() => setDeleteConfirm(false)}
            />

            {/* Scan modal */}
            {scanModalOpen && target && (
                <PresetModal
                    targetHost={target.host}
                    targetId={target.id}
                    isGroup={target.is_group}
                    childHosts={target.children?.map(c => c.host) ?? []}
                    childCount={target.children?.length ?? 0}
                    onClose={() => setScanModalOpen(false)}
                    onLaunched={(preset: string) => {
                        setScanModalOpen(false);
                        setTarget(prev => prev ? { ...prev, default_preset: preset } : prev);
                        refreshScans();
                    }}
                />
            )}
        </div>
    );
}

export default function TargetDetailPage() {
    return (
        <Suspense
            fallback={
                <SkeletonContainer label="Loading target details" className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-16 flex flex-col gap-4">
                    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 space-y-4">
                        <Skeleton width={220} height={22} />
                        <Skeleton width="60%" height={14} />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <Skeleton width="100%" height={200} radius={16} />
                        <Skeleton width="100%" height={200} radius={16} />
                    </div>
                </SkeletonContainer>
            }
        >
            <TargetDetailPageContent />
        </Suspense>
    );
}
