'use client';
// src/app/dashboard/targets/[id]/page.tsx
// Asset Intelligence Platform — Sprint 6.0
// Extends the existing target detail page with intelligence tabs.
// All existing tabs (overview, findings, scans, surface, subdomains) are preserved unchanged.

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import EditTargetModal from '@/components/targets/EditTargetModal';
import { enterIn } from '@/lib/animations';
import PresetModal from '@/components/scans/PresetModal';
import { TargetHeader, TargetBreadcrumb } from '@/features/targets/components/TargetHeader';
import { OverviewTab }      from '@/features/targets/components/OverviewTab';
import { SubdomainsTab }    from '@/features/targets/components/SubdomainsTab';
import { FindingsTab }      from '@/features/targets/components/FindingsTab';
import { ScansTab }         from '@/features/targets/components/ScansTab';
import { AttackSurfaceTab } from '@/features/targets/components/AttackSurfaceTab';
import { TargetCredentialsTab } from '@/features/targets/components/TargetCredentialsTab';
import { OwnershipVerificationPanel } from '@/features/targets/components/OwnershipVerificationPanel';
import {
    AssetIntelligenceTab,
    AssetRiskPanel,
    AssetTimelineTab,
    AssetAISummaryPanel,
    useAssetIntelligence,
} from '@/features/targets/intelligence';
import type { Tab, TabDef } from '@/features/targets/components/TargetHeader';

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

interface TargetScan {
    id: string; target: string; tools: string[]; status: string;
    findings_count: number; started_at: string; completed_at: string | null;
    progress: { percent: number };
}

// ── Thin wrapper: passes intel data to AssetTimelineTab ───────────────────────
function IntelTimelineTabWrapper({ targetId }: { targetId: string }) {
    const { data, loading } = useAssetIntelligence(targetId);
    if (loading || !data) return (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
            Loading timeline…
        </div>
    );
    return <AssetTimelineTab intel={data} />;
}

// ── Thin wrapper: passes risk data to AssetRiskPanel ─────────────────────────
function IntelRiskTabWrapper({ targetId }: { targetId: string }) {
    const { data, loading } = useAssetIntelligence(targetId);
    if (loading || !data) return (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
            Loading risk intelligence…
        </div>
    );
    return <AssetRiskPanel risk={data.risk} />;
}

function TargetDetailPageContent() {
    const params       = useParams();
    const router       = useRouter();
    const searchParams = useSearchParams();
    const targetId     = params.id as string;

    const [target,       setTarget]       = useState<TargetDetail | null>(null);
    const [scans,        setScans]        = useState<TargetScan[]>([]);
    const [loading,      setLoading]      = useState(true);
    const [scansLoading, setScansLoading] = useState(true);
    const [scansError,   setScansError]   = useState(false);
    const [error,        setError]        = useState('');
    const [tab,          setTab]          = useState<Tab>((searchParams.get('tab') as Tab) || 'overview');
    const [deleteConfirm, setDeleteConfirm] = useState(false);
    const [deleting,     setDeleting]    = useState(false);
    const [deleteError,  setDeleteError] = useState('');
    const [editOpen,     setEditOpen]    = useState(false);
    const [scanModalOpen, setScanModalOpen] = useState(false);
    const [credsCount,   setCredsCount]   = useState<number | undefined>(undefined);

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
            .then(r => { if (!cancelled) setScans(r.data?.items ?? []); })
            .catch(() => { if (!cancelled) setScansError(true); })
            .finally(() => { if (!cancelled) setScansLoading(false); });
        ptkClient.get(`/api/v2/targets/${targetId}/credentials`)
            .then(r => { if (!cancelled) setCredsCount(r.data?.total ?? r.data?.items?.length ?? 0); })
            .catch(() => { /* silent fallback */ });
        return () => { cancelled = true; };
    }, [targetId]);

    const refreshScans = () => {
        setScansError(false);
        ptkClient.get(`/api/v2/targets/${targetId}/scans`, { params: { limit: 50 } })
            .then(r => setScans(r.data?.items ?? []))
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
        <div style={{ padding: '24px' }}>
            <div className="ptk-skeleton" style={{ height: 120, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }} />
        </div>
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

    const TABS: TabDef[] = isGroup
        ? [
            { key: 'overview',      label: 'Overview'      },
            { key: 'subdomains',    label: 'Subdomains',    badge: stats?.child_count    },
            { key: 'findings',      label: 'Findings',      badge: stats?.open_findings  },
            { key: 'surface',       label: 'Attack Surface' },
            { key: 'intelligence',  label: 'Intelligence'   },
            { key: 'risk',          label: 'Risk'           },
            { key: 'timeline',      label: 'Timeline'       },
            { key: 'ai-summary',    label: 'AI Summary'     },
        ]
        : [
            { key: 'overview',      label: 'Overview'      },
            { key: 'findings',      label: 'Findings',      badge: stats?.open_findings  },
            { key: 'scans',         label: 'Scans',         badge: stats?.total_scans    },
            { key: 'surface',       label: 'Attack Surface' },
            { key: 'credentials',   label: 'Auth & Roles',  badge: credsCount            },
            { key: 'intelligence',  label: 'Intelligence'   },
            { key: 'risk',          label: 'Risk'           },
            { key: 'timeline',      label: 'Timeline'       },
            { key: 'ai-summary',    label: 'AI Summary'     },
            { key: 'verification',  label: 'Ownership'      },
        ];

    return (
        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-16 flex flex-col gap-4 font-sans animate-fadeIn">

            {/* Back + Breadcrumb */}
            <div className="flex items-center gap-3">
                <button
                    onClick={() => router.push('/dashboard/targets')}
                    title="Back to Target Inventory"
                    className="flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-all cursor-pointer shadow-2xs flex-shrink-0"
                >
                    <ArrowLeft size={14} />
                </button>
                <TargetBreadcrumb target={target} />
            </div>

            {/* Header card */}
            <div>
                <TargetHeader
                    target={target}
                    tabs={TABS}
                    activeTab={tab}
                    onTabChange={setTab}
                    onDeleteClick={() => setDeleteConfirm(true)}
                    onEditClick={() => setEditOpen(true)}
                    onPresetSaved={(preset) => setTarget(prev => prev ? { ...prev, default_preset: preset } : prev)}
                />
            </div>

            {/* Tab content */}
            <div key={tab} style={enterIn('fade-in', 200, 30)}>
                {tab === 'overview' && (
                    <OverviewTab
                        target={{ ...target, id: targetId }}
                        scans={scans}
                        onScanLaunched={() => setScanModalOpen(true)}
                        onViewAllScans={() => setTab('scans')}
                        onViewFindings={() => setTab('findings')}
                    />
                )}
                {tab === 'subdomains'  && <SubdomainsTab target={target} />}
                {tab === 'findings'    && <FindingsTab targetId={targetId} />}
                {tab === 'scans'       && <ScansTab scans={scans} loading={scansLoading} error={scansError} onRetry={refreshScans} />}
                {tab === 'surface'     && <AttackSurfaceTab targetId={targetId} />}
                {tab === 'credentials' && <TargetCredentialsTab targetId={targetId} targetHost={target.host} onCountChange={setCredsCount} />}
                {tab === 'intelligence' && <AssetIntelligenceTab targetId={targetId} />}
                {tab === 'risk'        && <IntelRiskTabWrapper targetId={targetId} />}
                {tab === 'timeline'    && <IntelTimelineTabWrapper targetId={targetId} />}
                {tab === 'ai-summary'  && <AssetAISummaryPanel targetId={targetId} />}
                {tab === 'verification' && (
                    <OwnershipVerificationPanel
                        targetId={targetId}
                        targetHost={target.host}
                        onVerified={() => setTarget(prev => prev ? { ...prev, is_verified: true, verified_at: new Date().toISOString() } : prev)}
                    />
                )}
            </div>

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
        <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading target details…</div>}>
            <TargetDetailPageContent />
        </Suspense>
    );
}
