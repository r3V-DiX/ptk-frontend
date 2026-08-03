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

function ToolPill({ tool }: { tool: string }) {
    return (
        <span style={{
            ...mono,
            fontSize: 9, fontWeight: 600, letterSpacing: '0.04em',
            padding: '2px 6px', borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            color: 'var(--text-muted)',
            flexShrink: 0, textTransform: 'uppercase',
        }}>{tool}</span>
    );
}

function FindingRow({ finding }: { finding: DiffFinding }) {
    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 16px',
            borderBottom: '1px solid var(--border-subtle)',
        }}>
            <SeverityDot severity={finding.severity} />
            <span style={{
                flex: 1, fontSize: 12, color: 'var(--text-secondary)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>{finding.title}</span>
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
        setLoading(true); setError(false);
        ptkClient.get(`/api/v1/scans/${scanId}/diff`)
            .then(res => {
                if (cancelled) return;
                const d: DiffData = res.data?.data ?? res.data;
                setDiff(d);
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

    // First scan on this target
    if (!diff.has_previous) {
        return (
            <div style={{
                padding: '14px 20px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                display: 'flex', alignItems: 'center', gap: 10,
            }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>
                    Baseline established — no previous scan on this target to compare against.
                </span>
            </div>
        );
    }

    const { summary, prev_scan_id, prev_scan_date } = diff;
    const totalChange = summary.new - summary.fixed;

    const headerAccent =
        totalChange > 0 ? 'var(--danger)' :
        totalChange < 0 ? 'var(--status-success)' :
        'var(--text-muted)';

    const headerBg =
        totalChange > 0 ? 'var(--status-error-bg)' :
        totalChange < 0 ? 'var(--status-success-bg)' :
        'var(--bg-card)';

    const headerBorder =
        totalChange > 0 ? 'var(--danger-border)' :
        totalChange < 0 ? 'var(--success-border)' :
        'var(--border-default)';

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
        <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: `1px solid ${headerBorder}` }}>

            {/* Summary header */}
            <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 20px', gap: 12, flexWrap: 'wrap',
                backgroundColor: headerBg,
                borderBottom: `1px solid ${headerBorder}`,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: headerAccent, ...mono }}>{arrow}</span>
                    <div>
                        <div style={{ fontSize: 12, fontWeight: 700, color: headerAccent, ...mono }}>{headline}</div>
                        {prevDate && (
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, ...mono }}>
                                Compared to scan from {prevDate}
                            </div>
                        )}
                    </div>
                </div>

                {/* Summary pills */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {summary.new > 0 && (
                        <span style={{ ...mono, fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 'var(--radius-pill)', color: 'var(--danger)', backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)' }}>
                            +{summary.new} new
                        </span>
                    )}
                    {summary.fixed > 0 && (
                        <span style={{ ...mono, fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 'var(--radius-pill)', color: 'var(--status-success)', backgroundColor: 'var(--status-success-bg)', border: '1px solid var(--success-border)' }}>
                            −{summary.fixed} fixed
                        </span>
                    )}
                    {summary.recurring > 0 && (
                        <span style={{ ...mono, fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 'var(--radius-pill)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                            {summary.recurring} recurring
                        </span>
                    )}
                    {prev_scan_id && (
                        <a href={`/dashboard/scans/${prev_scan_id}`}
                            style={{ fontSize: 10, color: 'var(--text-muted)', textDecoration: 'none', ...mono, flexShrink: 0 }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                            View prev scan →
                        </a>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}>
                {TAB_CONFIG.map(({ key, label, color }) => {
                    const count = summary[key];
                    const isActive = tab === key;
                    return (
                        <button key={key} onClick={() => setTab(key)}
                            style={{
                                padding: '9px 18px', fontSize: 12, fontWeight: isActive ? 700 : 500,
                                border: 'none', backgroundColor: 'transparent', cursor: 'pointer',
                                color: isActive ? color : 'var(--text-muted)',
                                borderBottom: isActive ? `2px solid ${color}` : '2px solid transparent',
                                marginBottom: -1, transition: 'all 0.12s',
                                display: 'flex', alignItems: 'center', gap: 6,
                                ...mono,
                            }}>
                            {label}
                            <span style={{
                                fontSize: 10, fontWeight: 700,
                                padding: '1px 6px', borderRadius: 'var(--radius-pill)',
                                backgroundColor: isActive ? (key === 'new' ? 'var(--status-error-bg)' : key === 'fixed' ? 'var(--status-success-bg)' : 'var(--bg-elevated)') : 'var(--bg-elevated)',
                                color: isActive ? color : 'var(--text-muted)',
                                border: `1px solid ${isActive ? (key === 'new' ? 'var(--danger-border)' : key === 'fixed' ? 'var(--success-border)' : 'var(--border-default)') : 'var(--border-default)'}`,
                            }}>{count}</span>
                        </button>
                    );
                })}
            </div>

            {/* Finding rows */}
            <div style={{ backgroundColor: 'var(--bg-card)', maxHeight: 260, overflowY: 'auto' }}>
                {activeFindings.length === 0 ? (
                    <div style={{ padding: '20px 16px', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', ...mono }}>
                        {TAB_CONFIG.find(t => t.key === tab)?.emptyMsg}
                    </div>
                ) : (
                    activeFindings.map(f => <FindingRow key={f.id} finding={f} />)
                )}
            </div>
        </div>
    );
}
