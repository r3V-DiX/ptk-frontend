'use client';
// src/components/findings/FindingsTableRow.tsx
// Single finding row: dot | title+meta | target | tool | severity | status | CVSS

import React from 'react';
import { useRouter } from 'next/navigation';
import type { Finding } from '@/lib/types/index';
import { sevCfg, cvssColor } from './findings-shared';

interface Props {
    finding:    Finding;
    isSelected: boolean;
    cols:       string;
    onClick?:   () => void;
}

function ageLabel(dateStr?: string | null): string {
    if (!dateStr) return '';
    const ms   = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(ms / 86_400_000);
    if (days === 0)  return 'today';
    if (days === 1)  return '1d';
    if (days < 30)   return `${days}d`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo`;
    return `${Math.floor(months / 12)}y`;
}

// Per-status pill styles (FIX 2)
const STATUS_PILL: Record<string, { color: string; bg: string; border: string }> = {
    open:           { color: 'var(--text-muted)',    bg: 'transparent',               border: 'var(--border-default)'    },
    fixed:          { color: 'var(--status-success)', bg: 'var(--status-success-bg)',  border: 'rgba(34,197,94,0.30)'     },
    accepted_risk:  { color: 'var(--sev-low-text)',  bg: 'var(--sev-low-bg)',          border: 'var(--sev-low-border)'    },
    false_positive: { color: 'var(--text-muted)',    bg: 'var(--bg-elevated)',         border: 'var(--border-default)'    },
};

export default function FindingsTableRow({ finding, isSelected, cols, onClick }: Props) {
    const router = useRouter();
    const sev    = sevCfg(finding.severity);
    const target = finding.scan_info?.target || finding.target || '—';
    const tool   = finding.tool || '—';
    const age    = ageLabel(finding.first_seen || finding.created_at);
    const occ    = finding.occurrence_count ?? 1;
    const pill   = STATUS_PILL[finding.status ?? 'open'] ?? STATUS_PILL.open;

    const handleClick = () => {
        router.push(`/dashboard/findings/${finding.id}`);
        onClick?.();
    };

    // FIX 3: hide description if title is long; truncate at 45 chars
    const titleTooLong  = (finding.title?.length ?? 0) > 60;
    const descSnippet   = !titleTooLong && finding.description
        ? finding.description.length > 45
            ? finding.description.slice(0, 45) + '…'
            : finding.description
        : null;

    // FIX 4: show "no fix" if has_fix is false or fix_version is absent
    const noFix = (finding as any).has_fix === false || (finding as any).fix_version === null;

    return (
        <div
            onClick={handleClick}
            className={`findings-row${isSelected ? ' findings-row--active' : ''}`}
            style={{
                display:             'grid',
                gridTemplateColumns: cols,
                padding:             '0 24px',
                height:              40,
                alignItems:          'center',
                borderBottom:        '1px solid var(--border-subtle)',
                cursor:              'pointer',
                position:            'relative',
                transition:          'background var(--transition-fast)',
                background:          isSelected ? 'var(--accent-subtle)' : 'transparent',
                gap:                 10,
            }}
        >
            {/* Left accent bar */}
            <div
                className="findings-row-accent"
                style={{
                    position:   'absolute',
                    left:       0,
                    top:        0,
                    height:     '100%',
                    width:      3,
                    background: isSelected ? 'var(--accent-primary)' : sev.dot,
                    opacity:    isSelected || finding.severity === 'critical' || finding.severity === 'high' ? 1 : 0,
                    transition: 'opacity var(--transition-fast)',
                }}
            />

            {/* Col 1 — severity dot */}
            <span style={{
                width:           7,
                height:          7,
                borderRadius:    '50%',
                backgroundColor: sev.dot,
                display:         'block',
                flexShrink:      0,
                margin:          '0 auto',
            }} />

            {/* Col 2 — title + meta row */}
            <div style={{ minWidth: 0 }}>
                <p style={{
                    fontSize:     13,
                    fontWeight:   500,
                    color:        'var(--text-primary)',
                    margin:       0,
                    overflow:     'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace:   'nowrap',
                    lineHeight:   1.3,
                }}>
                    {finding.title}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                    {occ > 1 && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '0px 4px', lineHeight: 1.6, flexShrink: 0 }}>
                            {occ}×
                        </span>
                    )}
                    {age && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 }}>{age}</span>
                    )}
                    {noFix && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--sev-critical-text)', background: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)', borderRadius: 3, padding: '0px 5px', lineHeight: 1.6, flexShrink: 0 }}>
                            no fix
                        </span>
                    )}
                    {descSnippet && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {descSnippet}
                        </span>
                    )}
                </div>
            </div>

            {/* Col 3 — target */}
            <span style={{
                fontSize:     11,
                fontFamily:   'var(--font-mono)',
                color:        'var(--text-secondary)',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
                whiteSpace:   'nowrap',
            }} title={target}>
                {target}
            </span>

            {/* Col 4 — tool */}
            <span style={{
                display:         'inline-block',
                fontSize:        10,
                fontFamily:      'var(--font-mono)',
                backgroundColor: 'var(--bg-elevated)',
                border:          '1px solid var(--border-default)',
                color:           'var(--text-muted)',
                padding:         '1px 5px',
                borderRadius:    'var(--radius-sm)',
                overflow:        'hidden',
                textOverflow:    'ellipsis',
                whiteSpace:      'nowrap',
                maxWidth:        '100%',
            }}>
                {tool}
            </span>

            {/* Col 5 — severity text-only */}
            <span style={{
                fontSize:     11,
                fontWeight:   600,
                color:        sev.color,
                whiteSpace:   'nowrap',
                overflow:     'hidden',
                textOverflow: 'ellipsis',
            }}>
                {sev.label}
            </span>

            {/* Col 6 — status pill (FIX 2) */}
            <span style={{
                display:         'inline-block',
                fontSize:        10,
                fontWeight:      600,
                padding:         '2px 8px',
                borderRadius:    3,
                color:           pill.color,
                backgroundColor: pill.bg,
                border:          `1px solid ${pill.border}`,
                whiteSpace:      'nowrap',
                overflow:        'hidden',
                textOverflow:    'ellipsis',
            }}>
                {finding.status === 'accepted_risk' ? 'Accepted' : finding.status === 'false_positive' ? 'False +' : finding.status === 'fixed' ? 'Fixed' : 'Open'}
            </span>

            {/* Col 7 — CVSS score */}
            <span style={{
                fontSize:   12,
                fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                color:      finding.cvss_score != null ? cvssColor(finding.cvss_score) : 'var(--text-muted)',
                whiteSpace: 'nowrap',
                textAlign:  'right',
            }}>
                {finding.cvss_score != null ? finding.cvss_score.toFixed(1) : '—'}
            </span>
        </div>
    );
}
