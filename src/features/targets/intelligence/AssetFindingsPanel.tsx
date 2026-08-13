'use client';
// AssetFindingsPanel.tsx — Phase 6: Related Findings
// Reuses FindingInvestigation workspace for the detail view.
// Shows findings for this target with severity, status, CVSS, and detection date.

import React, { useEffect, useState, useCallback } from 'react';
import { ShieldAlert } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import FindingInvestigation from '@/components/findings/FindingInvestigation';
import type { Finding } from '@/lib/types';

// ── Severity / Status helpers ─────────────────────────────────────────────────

const SEV_HEX: Record<string, string> = {
    critical: '#DC2626', high: '#EA580C', medium: '#F59E0B', low: '#3B82F6', info: '#6B7280',
};

const STATUS_COLORS: Record<string, string> = {
    open:          'var(--sev-medium-text)',
    fixed:         'var(--status-success)',
    accepted_risk: '#F59E0B',
    false_positive:'var(--text-muted)',
};

const STATUS_LABELS: Record<string, string> = {
    open:          'Open',
    fixed:         'Fixed',
    accepted_risk: 'Accepted',
    false_positive:'False +',
};

// ── Filter pill ───────────────────────────────────────────────────────────────

function FilterPill({ label, active, count, color, onClick }: {
    label: string; active: boolean; count?: number; color: string; onClick: () => void;
}) {
    return (
        <button
            onClick={onClick}
            style={{
                display: 'inline-flex', alignItems: 'center', gap: 4, height: 24,
                padding: '0 9px', borderRadius: 'var(--radius-pill)', fontSize: 10,
                fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s',
                border: `1px solid ${active ? color : 'var(--border-default)'}`,
                backgroundColor: active ? `${color}15` : 'transparent',
                color: active ? color : 'var(--text-muted)',
                fontFamily: 'var(--font-sans)',
            }}>
            {label}{count !== undefined && ` (${count})`}
        </button>
    );
}

// ── Finding row ───────────────────────────────────────────────────────────────

function FindingRow({ finding, active, onClick }: {
    finding: Finding; active: boolean; onClick: () => void;
}) {
    const color = SEV_HEX[finding.severity] ?? '#6B7280';
    const fmtDate = (d: string | null) =>
        d ? new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric', year: '2-digit' }) : '—';

    return (
        <div
            onClick={onClick}
            style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '9px 14px',
                cursor: 'pointer', transition: 'background 0.1s',
                backgroundColor: active ? 'var(--accent-subtle)' : 'transparent',
                borderLeft: `3px solid ${active ? 'var(--accent-primary)' : color}`,
                borderBottom: '1px solid var(--border-subtle)',
            }}
            onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}>

            {/* Severity badge */}
            <span style={{ fontSize: 8, fontWeight: 700, padding: '2px 5px', borderRadius: 'var(--radius-sm)', color, backgroundColor: `${color}12`, border: `1px solid ${color}35`, flexShrink: 0, fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                {finding.severity.toUpperCase()}
            </span>

            {/* Title */}
            <span style={{ flex: 1, fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>
                {finding.title}
            </span>

            {/* CVSS */}
            {finding.cvss_score != null && (
                <span style={{ fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {finding.cvss_score.toFixed(1)}
                </span>
            )}

            {/* Status */}
            <span style={{ fontSize: 9, fontWeight: 600, color: STATUS_COLORS[finding.status] ?? 'var(--text-muted)', flexShrink: 0 }}>
                {STATUS_LABELS[finding.status] ?? finding.status}
            </span>

            {/* Date */}
            <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>
                {fmtDate(finding.first_seen ?? finding.created_at)}
            </span>
        </div>
    );
}

// ── Loading skeleton ───────────────────────────────────────────────────────────

function FindingsSkeleton() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 14px' }}>
            {[0,1,2,3,4].map(i => (
                <div key={i} className="ptk-skeleton" style={{ height: 38, borderRadius: 'var(--radius-sm)' }} />
            ))}
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    targetId: string;
}

const SEV_FILTERS = ['all', 'critical', 'high', 'medium', 'low', 'info'] as const;

export function AssetFindingsPanel({ targetId }: Props) {
    const [findings,       setFindings]       = useState<Finding[]>([]);
    const [loading,        setLoading]        = useState(true);
    const [fetchError,     setFetchError]     = useState(false);
    const [sevFilter,      setSevFilter]      = useState<string>('all');
    const [statusFilter,   setStatusFilter]   = useState<string>('open');
    const [selected,       setSelected]       = useState<Finding | null>(null);
    const [investigationOpen, setInvestigationOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setFetchError(false);
        ptkClient.get(`/api/v1/targets/${targetId}/findings`, {
            params: { limit: 100, ordering: '-severity' },
        })
            .then(r => {
                if (cancelled) return;
                const raw = r.data;
                const items: Finding[] = Array.isArray(raw) ? raw : (raw?.items ?? raw?.findings ?? []);
                setFindings(items);
                setLoading(false);
            })
            .catch(() => {
                if (!cancelled) { setFetchError(true); setLoading(false); }
            });
        return () => { cancelled = true; };
    }, [targetId]);

    const handleStatusChange = useCallback(async (id: string, status: Finding['status']): Promise<{ success: boolean; error?: string }> => {
        try {
            await ptkClient.patch(`/api/v2/findings/${id}`, { status });
            setFindings(prev => prev.map(f => f.id === id ? { ...f, status } : f));
            return { success: true };
        } catch {
            return { success: false, error: 'Failed to update status' };
        }
    }, []);

    // Severity counts for filter pills
    const sevCounts = findings.reduce<Record<string, number>>((acc, f) => {
        if (statusFilter === 'all' || f.status === statusFilter) {
            acc[f.severity] = (acc[f.severity] ?? 0) + 1;
        }
        return acc;
    }, {});

    const filtered = findings.filter(f =>
        (sevFilter === 'all' || f.severity === sevFilter) &&
        (statusFilter === 'all' || f.status === statusFilter)
    );

    const openFinding = (f: Finding) => {
        setSelected(f);
        setInvestigationOpen(true);
    };

    const closeFinding = () => {
        setInvestigationOpen(false);
        setSelected(null);
    };

    return (
        <>
            {/* Main findings panel */}
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>

                {/* Header */}
                <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <ShieldAlert size={12} color="var(--sev-high-text)" />
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-primary)' }}>Related Findings</span>
                    {!loading && (
                        <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--sev-high-bg)', color: 'var(--sev-high-text)', border: '1px solid var(--sev-high-border)' }}>
                            {findings.length}
                        </span>
                    )}
                </div>

                {/* Severity filter row */}
                <div style={{ display: 'flex', gap: 4, padding: '8px 14px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-card)' }}>
                    <FilterPill
                        label="All"
                        active={sevFilter === 'all'}
                        color="var(--accent-primary)"
                        onClick={() => setSevFilter('all')}
                    />
                    {SEV_FILTERS.filter(s => s !== 'all').map(sev => {
                        const count = sevCounts[sev] ?? 0;
                        if (!count && sevFilter !== sev) return null;
                        return (
                            <FilterPill
                                key={sev}
                                label={sev}
                                active={sevFilter === sev}
                                count={count}
                                color={SEV_HEX[sev] ?? 'var(--text-muted)'}
                                onClick={() => setSevFilter(s => s === sev ? 'all' : sev)}
                            />
                        );
                    })}
                    <div style={{ flex: 1 }} />
                    {/* Status filter */}
                    <FilterPill label="Open" active={statusFilter === 'open'} color="var(--sev-medium-text)" onClick={() => setStatusFilter(s => s === 'open' ? 'all' : 'open')} />
                    <FilterPill label="Fixed" active={statusFilter === 'fixed'} color="var(--status-success)" onClick={() => setStatusFilter(s => s === 'fixed' ? 'all' : 'fixed')} />
                </div>

                {/* Content */}
                {loading ? <FindingsSkeleton /> : fetchError ? (
                    <div style={{ padding: '32px', textAlign: 'center' }}>
                        <ShieldAlert size={24} color="var(--status-error)" style={{ display: 'block', margin: '0 auto 8px' }} />
                        <p style={{ fontSize: 12, color: 'var(--status-error)', margin: 0 }}>
                            Could not load findings. Check your connection and try again.
                        </p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div style={{ padding: '32px', textAlign: 'center' }}>
                        <ShieldAlert size={24} color="var(--border-strong)" style={{ display: 'block', margin: '0 auto 8px' }} />
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                            {findings.length === 0 ? 'No findings for this asset yet.' : 'No findings match the current filter.'}
                        </p>
                    </div>
                ) : (
                    <div style={{ maxHeight: 480, overflowY: 'auto' }}>
                        {filtered.map(f => (
                            <FindingRow
                                key={f.id}
                                finding={f}
                                active={selected?.id === f.id}
                                onClick={() => openFinding(f)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Investigation overlay */}
            {investigationOpen && selected && (
                <div
                    style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}
                    onClick={e => { if (e.target === e.currentTarget) closeFinding(); }}>
                    <div style={{ width: 'min(560px, 100vw)', height: '100vh', backgroundColor: 'var(--bg-primary)', boxShadow: '-4px 0 32px rgba(0,0,0,0.25)', borderLeft: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <FindingInvestigation
                            finding={selected}
                            onClose={closeFinding}
                            onStatusChange={handleStatusChange}
                        />
                    </div>
                </div>
            )}
        </>
    );
}
