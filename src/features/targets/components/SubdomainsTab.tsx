'use client';
// src/features/targets/components/SubdomainsTab.tsx

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { timeAgo } from '@/lib/utils/time';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function scoreColor(s: number): string {
    if (s >= 80) return 'var(--accent-primary)';
    if (s >= 60) return 'var(--sev-medium-text)';
    return 'var(--sev-critical-text)';
}

export interface ChildTargetSummary {
    id: string;
    host: string;
    name: string | null;
    tags: string[];
    is_active: boolean;
    last_scanned_at: string | null;
    stats: {
        total_scans:      number;
        open_findings:    number;
        total_findings:   number;
        score:            number;
        by_severity:      Record<string, number>;
        last_scan_status: string | null;
    };
}

export interface SubdomainsTabProps {
    target: {
        host: string;
        id: string;
        children?: ChildTargetSummary[];
    };
}

export function SubdomainsTab({ target }: SubdomainsTabProps) {
    const router   = useRouter();
    const children = target.children ?? [];
    const allHosts = children.map(c => c.host);

    const [showAll, setShowAll] = useState(false);
    const INITIAL_LIMIT = 50;
    const visibleChildren = showAll ? children : children.slice(0, INITIAL_LIMIT);

    if (children.length === 0) return (
        <div style={card({ padding: '48px', textAlign: 'center' })}>
            <div style={{ fontSize: 20, marginBottom: 12, color: 'var(--text-faint)' }}>◎</div>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>
                No subdomains yet
            </p>
            <p style={{ fontSize: 11, color: 'var(--text-faint)', marginBottom: 20, fontFamily: 'var(--font-sans)' }}>
                Discover subdomains via Attack Surface Management or run a manual Subfinder enumeration.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                    onClick={() => router.push(`/dashboard/targets/${target.id}?tab=surface`)}
                    style={{
                        padding: '8px 16px', fontSize: 12, fontWeight: 600,
                        color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
                        border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer', fontFamily: 'var(--font-sans)',
                    }}>
                    Review Attack Surface Inbox →
                </button>
                <button
                    onClick={() => router.push(`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&tools=subfinder`)}
                    style={{
                        padding: '8px 16px', fontSize: 12, fontWeight: 600,
                        color: 'var(--text-primary)', backgroundColor: 'var(--bg-elevated)',
                        border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer', fontFamily: 'var(--font-sans)',
                    }}>
                    Run Subfinder Scan
                </button>
            </div>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {children.length} subdomain{children.length !== 1 ? 's' : ''}
                </span>
                <button
                    onClick={() => router.push(`/dashboard/scans/new?mode=bulk&targets=${encodeURIComponent(allHosts.join(','))}`)}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        padding: '7px 14px', fontSize: 11, fontWeight: 600,
                        color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
                        border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer', transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-inverse)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-muted)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}>
                    Scan All Subdomains
                </button>
            </div>

            {/* Table */}
            <div style={card({ overflow: 'auto' })}>
                <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table style={{ width: '100%', minWidth: 560, fontSize: 12, borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                            {['SUBDOMAIN', 'SCORE', 'FINDINGS', 'LAST SCAN', 'STATUS', ''].map(h => (
                                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 9, fontWeight: 600, letterSpacing: '0.08em', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visibleChildren.map((child, i) => {
                            const rawScore = child.stats?.score;
                            const score    = rawScore != null ? Math.round(rawScore) : null;
                            const sc       = score != null ? scoreColor(score) : 'var(--text-faint)';
                            return (
                                <tr key={child.id}
                                    style={{ borderBottom: i < children.length - 1 ? '1px solid var(--border-subtle)' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                                    onClick={() => router.push(`/dashboard/targets/${child.id}`)}
                                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                                    <td style={{ padding: '12px 16px' }}>
                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{child.host}</div>
                                        {child.name && <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>{child.name}</div>}
                                    </td>
                                    <td style={{ padding: '12px 16px' }}>
                                        {score != null ? (
                                            <span style={{ fontSize: 14, fontWeight: 800, color: sc, fontFamily: 'var(--font-sans)' }}>{score}</span>
                                        ) : (
                                            <span style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>—</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '12px 16px' }}>
                                        <span style={{ fontSize: 13, fontWeight: 700, color: child.stats?.open_findings > 0 ? 'var(--sev-high-text)' : 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
                                            {child.stats?.open_findings ?? 0}
                                        </span>
                                        <span style={{ fontSize: 10, color: 'var(--text-faint)', marginLeft: 4, fontFamily: 'var(--font-sans)' }}>open</span>
                                    </td>
                                    <td style={{ padding: '12px 16px', color: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--font-sans)' }}>
                                        {timeAgo(child.last_scanned_at)}
                                    </td>
                                    <td style={{ padding: '12px 16px' }}>
                                        {child.stats?.last_scan_status ? (
                                            <StatusBadge status={child.stats.last_scan_status} />
                                        ) : (
                                            <span style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>—</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '12px 16px' }}>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <button
                                                onClick={e => { e.stopPropagation(); router.push(`/dashboard/scans/new?target=${encodeURIComponent(child.host)}&target_id=${child.id}`); }}
                                                style={{
                                                    padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                                    color: 'var(--text-muted)', backgroundColor: 'transparent',
                                                    border: '1px solid var(--border-default)', minHeight: 28, fontFamily: 'var(--font-sans)',
                                                }}
                                                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                                                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                                                Scan
                                            </button>
                                            <button
                                                onClick={e => { e.stopPropagation(); router.push(`/dashboard/targets/${child.id}`); }}
                                                style={{
                                                    padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                                    color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
                                                    border: '1px solid var(--accent-primary)', minHeight: 28, fontFamily: 'var(--font-sans)',
                                                }}>
                                                View
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {children.length > INITIAL_LIMIT && !showAll && (
                    <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                        <button
                            onClick={() => setShowAll(true)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-primary)', fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                            Show {children.length - INITIAL_LIMIT} more subdomains
                        </button>
                    </div>
                )}
            </div>
            </div>
        </div>
    );
}
