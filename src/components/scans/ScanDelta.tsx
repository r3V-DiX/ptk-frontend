'use client';
// src/components/scans/ScanDelta.tsx

import React, { useState, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono','Fira Code',monospace" };

interface DiffFinding {
    id:       string;
    title:    string;
    severity: string;
    tool:     string;
}

interface DiffData {
    has_previous:   boolean;
    scan_id:        string;
    prev_scan_id:   string | null;
    prev_scan_date: string | null;
    new:            DiffFinding[];
    fixed:          DiffFinding[];
    recurring:      DiffFinding[];
    summary: {
        new:       number;
        fixed:     number;
        recurring: number;
    };
}

const SEV_DOT: Record<string, string> = {
    critical: 'var(--sev-critical)',
    high:     'var(--sev-high)',
    medium:   'var(--sev-medium)',
    low:      'var(--sev-low)',
    info:     'var(--border-strong)',
};

function SeverityDot({ severity }: { severity: string }) {
    return (
        <span
            role="img"
            aria-label={severity}
            style={{
                width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                backgroundColor: SEV_DOT[severity] ?? 'var(--border-strong)',
            }}
        />
    );
}

import { getToolDisplayName } from '@/lib/config/tools';

function ToolPill({ tool }: { tool: string }) {
    return (
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] shrink-0">
            {getToolDisplayName(tool)}
        </span>
    );
}

function FindingRow({ finding }: { finding: DiffFinding }) {
    return (
        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] transition-colors">
            <SeverityDot severity={finding.severity} />
            <span className="flex-1 text-xs font-medium text-[var(--text-primary)] truncate">
                {finding.title}
            </span>
            <ToolPill tool={finding.tool} />
        </div>
    );
}

type Tab = 'new' | 'fixed' | 'recurring';

const TAB_CONFIG: { key: Tab; label: string; color: string; emptyMsg: string }[] = [
    { key: 'new',       label: 'New',       color: 'var(--danger)',          emptyMsg: 'No new findings — nothing new appeared.' },
    { key: 'fixed',     label: 'Fixed',     color: 'var(--status-success)',  emptyMsg: 'No findings were fixed since last scan.' },
    { key: 'recurring', label: 'Recurring', color: 'var(--text-muted)',      emptyMsg: 'No recurring findings.' },
];

interface ScanDeltaProps {
    scanId: string;
}

export function ScanDelta({ scanId }: ScanDeltaProps) {
    const [diff,    setDiff]    = useState<DiffData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState(false);
    const [tab,     setTab]     = useState<Tab>('new');

    useEffect(() => {
        let cancelled = false;
        ptkClient.get(`/api/v2/scans/${scanId}/diff`)
            .then(res => {
                if (cancelled) return;
                const d: DiffData = res.data?.data ?? res.data;
                setDiff(d);
                setLoading(false);
                // Default to whichever tab has findings
                if (d.has_previous) {
                    if (d.summary.new > 0)       setTab('new');
                    else if (d.summary.fixed > 0) setTab('fixed');
                    else                          setTab('recurring');
                }
            })
            .catch(() => { if (!cancelled) setError(true); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [scanId]);

    if (loading) return (
        <div style={{
            padding: '14px 20px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            display: 'flex', alignItems: 'center', gap: 10,
        }}>
            <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'sdelta-spin 0.7s linear infinite', flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)', ...mono }}>Loading scan comparison…</span>
            <style>{`@keyframes sdelta-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (error || !diff) return null;

    // First scan on this target — baseline established
    if (!diff.has_previous) {
        return (
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3 shadow-2xs flex items-center gap-2.5 text-xs text-[var(--text-muted)] font-mono">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                <span>Baseline established — no previous scan on this target to compare against.</span>
            </div>
        );
    }

    const { summary, prev_scan_id, prev_scan_date } = diff;
    const totalChange = summary.new - summary.fixed;

    const headerAccent =
        totalChange > 0 ? 'var(--danger)' :
        totalChange < 0 ? 'var(--status-success)' :
        'var(--text-muted)';

    const arrow = totalChange > 0 ? '↑' : totalChange < 0 ? '↓' : '→';

    const headline =
        totalChange > 0 ? `${summary.new} new finding${summary.new !== 1 ? 's' : ''} appeared` :
        totalChange < 0 ? `${summary.fixed} finding${summary.fixed !== 1 ? 's' : ''} resolved since last scan` :
        `No net change since last scan`;

    const prevDate = prev_scan_date
        ? new Date(prev_scan_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        : null;

    const activeFindings: DiffFinding[] = diff[tab];

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden flex flex-col">
            {/* Summary header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40">
                <div className="flex items-center gap-3">
                    <span className="text-lg font-black font-mono" style={{ color: headerAccent }}>{arrow}</span>
                    <div>
                        <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">{headline}</div>
                        {prevDate && (
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                                Compared to scan from {prevDate}
                            </div>
                        )}
                    </div>
                </div>

                {/* Summary pills */}
                <div className="flex items-center gap-2 flex-wrap">
                    {summary.new > 0 && (
                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg text-[var(--danger)] bg-[var(--status-error-bg)] border border-[var(--danger-border)] shadow-2xs">
                            +{summary.new} new
                        </span>
                    )}
                    {summary.fixed > 0 && (
                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg text-[var(--status-success)] bg-[var(--status-success-bg)] border border-[var(--success-border)] shadow-2xs">
                            −{summary.fixed} fixed
                        </span>
                    )}
                    {summary.recurring > 0 && (
                        <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                            {summary.recurring} recurring
                        </span>
                    )}
                    {prev_scan_id && (
                        <a
                            href={`/dashboard/scans/${prev_scan_id}`}
                            className="text-xs font-semibold text-[var(--accent-primary-text)] hover:underline ml-1"
                        >
                            View prev scan →
                        </a>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 p-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
                {TAB_CONFIG.map(({ key, label, color }) => {
                    const count = summary[key];
                    const isActive = tab === key;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                isActive
                                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] shadow-2xs'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <span>{label}</span>
                            <span
                                className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-md"
                                style={{
                                    backgroundColor: isActive ? `${color}20` : 'var(--bg-elevated)',
                                    color: isActive ? color : 'var(--text-muted)',
                                    border: `1px solid ${isActive ? color : 'var(--border-subtle)'}`,
                                }}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Finding rows */}
            <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {activeFindings.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                        {TAB_CONFIG.find(t => t.key === tab)?.emptyMsg}
                    </div>
                ) : (
                    activeFindings.map(f => <FindingRow key={f.id} finding={f} />)
                )}
            </div>
        </div>
    );
}
