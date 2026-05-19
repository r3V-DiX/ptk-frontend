'use client';
// src/app/dashboard/targets/[id]/page.tsx

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { enterIn } from '@/lib/animations';
import PresetModal from '@/components/scans/PresetModal';
import { TargetHeader, TargetBreadcrumb } from '@/features/targets/components/TargetHeader';
import { OverviewTab } from '@/features/targets/components/OverviewTab';
import { SubdomainsTab } from '@/features/targets/components/SubdomainsTab';
import { FindingsTab } from '@/features/targets/components/FindingsTab';
import { ScansTab } from '@/features/targets/components/ScansTab';
import { AttackSurfaceTab } from '@/features/targets/components/AttackSurfaceTab';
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

export default function TargetDetailPage() {
    const params = useParams();
    const router = useRouter();
    const targetId = params.id as string;

    const [target, setTarget] = useState<TargetDetail | null>(null);
    const [scans, setScans] = useState<TargetScan[]>([]);
    const [loading, setLoading] = useState(true);
    const [scansLoading, setScansLoading] = useState(true);
    const [error, setError] = useState('');
    const [tab, setTab] = useState<Tab>('overview');
    const [deleteConfirm, setDeleteConfirm] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [scanModalOpen, setScanModalOpen] = useState(false);

    // FIX 1: Set breadcrumb to hostname instead of raw ID
    useSetBreadcrumb(targetId, target?.host);

    // FIX 5: Dynamic browser tab title
    useEffect(() => {
        if (target?.host) {
            document.title = `${target.host} — Targets — Pentoolkit`;
        }
        return () => { document.title = 'Pentoolkit'; };
    }, [target?.host]);

    useEffect(() => {
        setLoading(true);
        ptkClient.get(`/api/v1/targets/${targetId}/summary`)
            .then(r => setTarget(r.data))
            .catch(() => setError('Target not found'))
            .finally(() => setLoading(false));

        ptkClient.get(`/api/v1/targets/${targetId}/scans`, { params: { limit: 50 } })
            .then(r => setScans(r.data?.items ?? []))
            .catch(() => {})
            .finally(() => setScansLoading(false));
    }, [targetId]);

    const refreshScans = () => {
        ptkClient.get(`/api/v1/targets/${targetId}/scans`, { params: { limit: 50 } })
            .then(r => setScans(r.data?.items ?? []))
            .catch(() => {});
    };

    const handleDelete = async () => {
        if (deleting) return;
        setDeleting(true);
        try {
            await ptkClient.delete(`/api/v1/targets/${targetId}`);
            router.push('/dashboard/targets');
        } catch {
            setDeleting(false);
            setDeleteConfirm(false);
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
                style={{
                    display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16,
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--text-muted)', fontSize: 12, fontFamily: 'var(--font-sans)', padding: 0,
                }}>
                <ArrowLeft size={14} /> Back to Targets
            </button>
            <div style={{
                padding: '24px',
                backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)',
                borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', fontSize: 12, fontFamily: 'var(--font-sans)',
            }}>
                {error || 'Target not found'}
            </div>
        </div>
    );

    const stats = target.stats;
    const isGroup = target.is_group;

    const TABS: TabDef[] = isGroup
        ? [
            { key: 'overview', label: 'Overview' },
            { key: 'subdomains', label: 'Subdomains', badge: stats?.child_count },
            { key: 'findings', label: 'Findings', badge: stats?.open_findings },
            { key: 'surface', label: 'Attack Surface' },
        ]
        : [
            { key: 'overview', label: 'Overview' },
            { key: 'findings', label: 'Findings', badge: stats?.open_findings },
            { key: 'scans', label: 'Scans', badge: stats?.total_scans },
            { key: 'surface', label: 'Attack Surface' },
        ];

    return (
        <div style={{ padding: 'clamp(12px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Back + Breadcrumb */}
            <div style={{ ...enterIn('fade-in', 200), display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                    onClick={() => router.push('/dashboard/targets')}
                    style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: 28, height: 28, borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'transparent', border: '1px solid var(--border-default)',
                        cursor: 'pointer', color: 'var(--text-muted)', transition: 'all 0.12s', flexShrink: 0,
                    }}
                    onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = 'var(--accent-primary)'; el.style.color = 'var(--accent-primary)'; el.style.backgroundColor = 'var(--accent-primary-muted)'; }}
                    onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = 'var(--border-default)'; el.style.color = 'var(--text-muted)'; el.style.backgroundColor = 'transparent'; }}>
                    <ArrowLeft size={14} />
                </button>
                <TargetBreadcrumb target={target} />
            </div>

            {/* Header card */}
            <div style={enterIn('slide-down', 300, 50)}>
                <TargetHeader
                    target={target}
                    tabs={TABS}
                    activeTab={tab}
                    onTabChange={setTab}
                    onDeleteClick={() => setDeleteConfirm(true)}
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
                    />
                )}
                {tab === 'subdomains' && <SubdomainsTab target={target} />}
                {tab === 'findings' && <FindingsTab targetId={targetId} />}
                {tab === 'scans' && <ScansTab scans={scans} loading={scansLoading} />}
                {tab === 'surface' && <AttackSurfaceTab targetId={targetId} />}
            </div>

            {/* Delete confirm */}
            {deleteConfirm && (
                <ConfirmDialog
                    open={true}
                    title={isGroup ? 'Delete Group' : 'Delete Target'}
                    message={isGroup
                        ? `Remove group "${target.host}"? Child targets will become standalone — scans and findings are preserved.`
                        : `Remove "${target.host}" from your inventory? Scans and findings are preserved.`}
                    confirmLabel={deleting ? 'Deleting…' : isGroup ? 'Delete Group' : 'Delete Target'}
                    danger={true}
                    onConfirm={handleDelete}
                    onCancel={() => setDeleteConfirm(false)}
                />
            )}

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
