'use client';
// src/components/findings/FindingCard.tsx

import React, { useState, useCallback } from 'react';
import { Sparkles, ChevronRight } from 'lucide-react';
import { toggleFindingExclusion } from '@/lib/api/scans';
import type { Finding } from '@/lib/types/index';
import { FindingSeverityBadge } from './FindingSeverityBadge';
import { formatDate } from '@/features/findings/services/findings.service';

const SEV_COLOR: Record<string, string> = {
    critical: 'var(--sev-critical)',
    high:     'var(--sev-high)',
    medium:   'var(--sev-medium)',
    low:      'var(--sev-low)',
    info:     'var(--sev-info)',
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
    open:           { label: 'Open',          color: 'var(--warn)',            bg: 'var(--warn-dim)',             border: 'rgba(245,158,11,0.25)'  },
    fixed:          { label: 'Fixed',         color: 'var(--status-success)',  bg: 'var(--status-success-bg)',    border: 'var(--success-border)'  },
    accepted_risk:  { label: 'Accepted Risk', color: 'var(--sev-medium)',      bg: 'var(--sev-medium-bg)',        border: 'var(--sev-medium-border)'},
    false_positive: { label: 'False Positive',color: 'var(--text-muted)',      bg: 'var(--bg-elevated)',          border: 'var(--border-default)'  },
};

interface Props {
    finding:           Finding;
    selected:          boolean;
    onSelect:          () => void;
    onFix:             () => void;
    onAccept:          () => void;
    onDetails:         () => void;
    onExclusionChange?: (id: string, excluded: boolean) => void;
}

export default function FindingCard({ finding, selected, onSelect, onFix, onAccept, onDetails, onExclusionChange }: Props) {
    const sev      = finding.severity?.toLowerCase() ?? 'info';
    const st       = finding.status ?? 'open';
    const stCfg    = STATUS_CFG[st] ?? STATUS_CFG.open;
    const sevColor = SEV_COLOR[sev] ?? 'var(--sev-info)';
    const target   = finding.scan_info?.target || finding.target || '—';
    const tool     = finding.tool || '—';

    const raw    = finding.ai_remediation as Record<string, unknown> | null;
    const hasAI  = !!(raw && typeof raw.text === 'string' && !raw.__error__);
    const excluded = finding.excluded ?? false;

    const [exclusionPending, setExclusionPending] = useState(false);

    const handleExclusionClick = useCallback(async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (exclusionPending) return;
        const next = !excluded;
        setExclusionPending(true);
        onExclusionChange?.(finding.id, next);
        try {
            await toggleFindingExclusion(finding.id, next);
        } catch {
            onExclusionChange?.(finding.id, excluded);
        } finally {
            setExclusionPending(false);
        }
    }, [finding.id, excluded, exclusionPending, onExclusionChange]);

    const effectiveBorder = excluded ? 'var(--border-subtle)' : (selected ? 'var(--accent-primary)' : 'var(--border-default)');
    const cardStyle: React.CSSProperties = {
        backgroundColor: selected
            ? 'color-mix(in srgb, var(--accent-primary) 6%, var(--bg-card))'
            : 'var(--bg-card)',
        borderTop:    `1px solid ${effectiveBorder}`,
        borderRight:  `1px solid ${effectiveBorder}`,
        borderBottom: `1px solid ${effectiveBorder}`,
        borderLeft:   `3px solid ${excluded ? 'var(--border-subtle)' : sevColor}`,
        borderRadius: 'var(--radius-md)',
        padding:      '14px 16px',
        cursor:       'pointer',
        transition:   'all var(--transition-fast)',
        display:      'flex',
        gap:          12,
        alignItems:   'flex-start',
        opacity:      excluded ? 0.6 : 1,
    };

    const ghostBtn: React.CSSProperties = {
        height:          28,
        padding:         '0 10px',
        borderRadius:    'var(--radius-sm)',
        border:          '1px solid var(--border-default)',
        background:      'transparent',
        color:           'var(--text-secondary)',
        fontSize:        12,
        fontWeight:      500,
        fontFamily:      'var(--font-sans)',
        cursor:          'pointer',
        display:         'inline-flex',
        alignItems:      'center',
        gap:             4,
        transition:      'all var(--transition-fast)',
        flexShrink:      0,
    };

    return (
        <div
            style={cardStyle}
            onClick={onSelect}
            onMouseEnter={e => {
                if (!selected) {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderTopColor    = 'var(--accent-primary)';
                    el.style.borderRightColor  = 'var(--accent-primary)';
                    el.style.borderBottomColor = 'var(--accent-primary)';
                    el.style.backgroundColor   = 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-card))';
                }
            }}
            onMouseLeave={e => {
                if (!selected) {
                    const el = e.currentTarget as HTMLElement;
                    el.style.borderTopColor    = 'var(--border-default)';
                    el.style.borderRightColor  = 'var(--border-default)';
                    el.style.borderBottomColor = 'var(--border-default)';
                    el.style.backgroundColor   = 'var(--bg-card)';
                }
            }}
        >
            {/* Col 1 — title + meta */}
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <FindingSeverityBadge severity={finding.severity} size="sm" />
                    <span style={{
                        flex:       1,
                        fontSize:   14,
                        fontWeight: 600,
                        color:      'var(--text-primary)',
                        fontFamily: 'var(--font-sans)',
                        overflow:   'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                    }} title={finding.title}>
                        {finding.title}
                    </span>
                    {hasAI ? (
                        <span style={{
                            display:      'inline-flex',
                            alignItems:   'center',
                            gap:          4,
                            padding:      '2px 8px',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'var(--accent-subtle)',
                            color:        'var(--accent-primary)',
                            border:       '1px solid var(--accent-border)',
                            fontSize:     11,
                            fontWeight:   600,
                            fontFamily:   'var(--font-sans)',
                            flexShrink:   0,
                        }}>
                            <Sparkles size={11} />
                            AI Analyzed
                        </span>
                    ) : (
                        <span style={{
                            display:      'inline-flex',
                            alignItems:   'center',
                            gap:          4,
                            padding:      '2px 8px',
                            borderRadius: 'var(--radius-pill)',
                            backgroundColor: 'transparent',
                            color:        'var(--text-muted)',
                            border:       '1px solid var(--border-default)',
                            fontSize:     11,
                            fontWeight:   500,
                            fontFamily:   'var(--font-sans)',
                            flexShrink:   0,
                        }}>
                            <Sparkles size={11} />
                            AI Ready
                        </span>
                    )}
                    {onExclusionChange && (
                        <button
                            onClick={handleExclusionClick}
                            title={excluded ? 'Click to include in report' : 'Click to exclude from report'}
                            style={{
                                fontSize:        11,
                                padding:         '3px 8px',
                                borderRadius:    'var(--radius-sm)',
                                border:          excluded ? '1px solid var(--border-default)' : '1px solid var(--success-border)',
                                color:           excluded ? 'var(--text-muted)' : 'var(--status-success)',
                                backgroundColor: excluded ? 'var(--bg-elevated)' : 'var(--status-success-bg)',
                                cursor:          exclusionPending ? 'wait' : 'pointer',
                                fontFamily:      'var(--font-sans)',
                                fontWeight:      500,
                                opacity:         exclusionPending ? 0.6 : 1,
                                transition:      'all var(--transition-fast)',
                                flexShrink:      0,
                            }}
                        >
                            {excluded ? 'Excluded' : 'In Report'}
                        </button>
                    )}
                </div>
                {finding.description && (
                    <p style={{
                        fontSize:     12,
                        color:        'var(--text-muted)',
                        fontFamily:   'var(--font-sans)',
                        margin:       '0 0 10px',
                        overflow:     'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace:   'nowrap',
                    }}>
                        {finding.description}
                    </p>
                )}
                {/* Bottom row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {/* Status badge */}
                    <span style={{
                        display:         'inline-flex',
                        alignItems:      'center',
                        gap:             5,
                        padding:         '3px 10px',
                        borderRadius:    'var(--radius-pill)',
                        fontSize:        12,
                        fontWeight:      500,
                        fontFamily:      'var(--font-sans)',
                        color:           stCfg.color,
                        backgroundColor: stCfg.bg,
                        border:          `1px solid ${stCfg.border}`,
                    }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: stCfg.color, flexShrink: 0 }} />
                        {stCfg.label}
                    </span>

                    {/* CVSS score badge */}
                    {finding.cvss_score != null && (
                        <span title={finding.cvss_vector ?? undefined} style={{
                            fontSize:        11,
                            fontWeight:      700,
                            fontFamily:      'var(--font-mono)',
                            padding:         '2px 7px',
                            borderRadius:    'var(--radius-xs)',
                            backgroundColor: finding.cvss_score >= 9 ? 'rgba(220,38,38,0.12)' :
                                             finding.cvss_score >= 7 ? 'rgba(234,88,12,0.12)' :
                                             finding.cvss_score >= 4 ? 'rgba(245,158,11,0.12)' :
                                             'rgba(59,130,246,0.12)',
                            color:           finding.cvss_score >= 9 ? '#DC2626' :
                                             finding.cvss_score >= 7 ? '#EA580C' :
                                             finding.cvss_score >= 4 ? '#F59E0B' :
                                             '#3B82F6',
                            border:          `1px solid ${
                                             finding.cvss_score >= 9 ? 'rgba(220,38,38,0.3)' :
                                             finding.cvss_score >= 7 ? 'rgba(234,88,12,0.3)' :
                                             finding.cvss_score >= 4 ? 'rgba(245,158,11,0.3)' :
                                             'rgba(59,130,246,0.3)'}`,
                        }}>
                            CVSS {finding.cvss_score.toFixed(1)}
                        </span>
                    )}

                    {/* OWASP category */}
                    {finding.owasp_category && (
                        <span style={{
                            fontSize:        11,
                            fontWeight:      600,
                            fontFamily:      'var(--font-sans)',
                            padding:         '2px 7px',
                            borderRadius:    'var(--radius-xs)',
                            backgroundColor: 'rgba(139,92,246,0.10)',
                            color:           '#8B5CF6',
                            border:          '1px solid rgba(139,92,246,0.25)',
                        }}>
                            {finding.owasp_category}
                        </span>
                    )}

                    {/* CVE IDs */}
                    {finding.cve_ids && finding.cve_ids.length > 0 && (
                        <>
                            {finding.cve_ids.slice(0, 2).map(cve => (
                                <a
                                    key={cve}
                                    href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={e => e.stopPropagation()}
                                    style={{
                                        fontSize:        11,
                                        fontWeight:      500,
                                        fontFamily:      'var(--font-mono)',
                                        padding:         '2px 7px',
                                        borderRadius:    'var(--radius-xs)',
                                        backgroundColor: 'rgba(99,102,241,0.10)',
                                        color:           '#6366F1',
                                        border:          '1px solid rgba(99,102,241,0.25)',
                                        textDecoration:  'none',
                                    }}
                                >
                                    {cve}
                                </a>
                            ))}
                            {finding.cve_ids.length > 2 && (
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                    +{finding.cve_ids.length - 2} more
                                </span>
                            )}
                        </>
                    )}

                    {/* Target */}
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{target}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>·</span>
                    {/* Tool chip */}
                    <span style={{
                        fontSize:        11,
                        color:           'var(--text-muted)',
                        fontFamily:      'var(--font-mono)',
                        backgroundColor: 'var(--bg-elevated)',
                        padding:         '1px 6px',
                        borderRadius:    'var(--radius-xs)',
                    }}>
                        {tool}
                    </span>

                    <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {finding.first_seen ? formatDate(finding.first_seen) : formatDate(finding.created_at)}
                    </span>
                </div>
            </div>

            {/* Col 2 — action buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flexShrink: 0, alignItems: 'flex-end' }}>
                <button
                    onClick={e => { e.stopPropagation(); onFix(); }}
                    style={{ ...ghostBtn, backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', border: 'none', height: 28 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'}
                >
                    ✓ Fix
                </button>
                <button
                    onClick={e => { e.stopPropagation(); onAccept(); }}
                    style={ghostBtn}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
                >
                    ~ Accept
                </button>
                <button
                    onClick={e => { e.stopPropagation(); onDetails(); }}
                    style={ghostBtn}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
                >
                    Details <ChevronRight size={12} />
                </button>
            </div>
        </div>
    );
}
