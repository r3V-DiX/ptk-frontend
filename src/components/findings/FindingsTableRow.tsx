'use client';
// src/components/findings/FindingsTableRow.tsx
// Single finding row: accent | dot | title+meta | target | tool | severity | status | CVSS

import React from 'react';
import type { Finding } from '@/lib/types/index';
import { sevCfg, cvssColor, getEffectiveCvss } from './findings-shared';
import { ageLabelCompact } from '@/lib/utils/time';
import { getToolDisplayName } from '@/lib/config/tools';

interface Props {
    finding:        Finding;
    isSelected:     boolean;
    isFocused?:     boolean;
    isChecked?:     boolean;
    onToggleCheck?: (e: React.MouseEvent) => void;
    cols:           string;
    onClick?:       () => void;
}

const STATUS_PILL: Record<string, { color: string; bg: string; border: string; label: string }> = {
    open:           { label: 'Open',     color: 'var(--warn)',          bg: 'var(--warn-dim)',           border: 'color-mix(in srgb, var(--warn) 30%, transparent)'  },
    fixed:          { label: 'Fixed',    color: 'var(--status-success)', bg: 'var(--status-success-bg)', border: 'var(--success-border)'  },
    accepted_risk:  { label: 'Accepted', color: 'var(--sev-low-text)',  bg: 'var(--sev-low-bg)',         border: 'var(--sev-low-border)' },
    false_positive: { label: 'False +',  color: 'var(--text-muted)',    bg: 'var(--bg-elevated)',        border: 'var(--border-default)' },
};

export default function FindingsTableRow({ finding, isSelected, isFocused, isChecked, onToggleCheck, cols, onClick }: Props) {
    const sev    = sevCfg(finding.severity);
    const target = finding.scan_info?.target || finding.target || '—';
    const tool   = finding.tool ? getToolDisplayName(finding.tool) : '—';
    const age    = ageLabelCompact(finding.first_seen || finding.created_at);
    const occ    = finding.occurrence_count ?? 1;
    const pill   = STATUS_PILL[finding.status ?? 'open'] ?? STATUS_PILL.open;

    const titleTooLong = (finding.title?.length ?? 0) > 60;
    const descSnippet  = !titleTooLong && finding.description
        ? finding.description.length > 48 ? finding.description.slice(0, 48) + '…' : finding.description
        : null;

    const findingExt = finding as Finding & { has_fix?: boolean; fix_version?: string | null };
    const noFix = findingExt.has_fix === false || findingExt.fix_version === null;

    // Extra identifier chips — show the most useful one available
    const owaspShort = finding.owasp_category
        ? finding.owasp_category.replace(/^OWASP\s+/i, '').replace(/\s*[-–]\s*.+$/, '').trim()
        : null;
    const cweShort   = finding.cwe_id ?? null;
    const cveCount   = (finding.cve_ids?.length ?? 0);

    // Effective CVSS score: database score with fallback to FIRST.org baseline
    const effectiveCvss = getEffectiveCvss(finding.cvss_score, finding.severity);

    return (
        <div
            onClick={onClick}
            className={`findings-row findings-tbl-row${isSelected ? ' findings-row--active' : ''}${isFocused ? ' ring-1 ring-inset ring-[var(--accent-primary)]' : ''}`}
            style={{
                display:             'grid',
                gridTemplateColumns: cols,
                padding:             '0 20px',
                height:              46,
                alignItems:          'center',
                borderBottom:        '1px solid var(--border-subtle)',
                cursor:              'pointer',
                position:            'relative',
                transition:          'background var(--transition-fast)',
                background:          isChecked ? 'var(--accent-subtle)' : isSelected ? 'var(--accent-subtle)' : 'transparent',
                gap:                 10,
            }}
        >
            {/* Left accent bar */}
            <div
                className="findings-row-accent"
                style={{
                    position:     'absolute',
                    left:         0,
                    top:          0,
                    height:       '100%',
                    width:        3,
                    background:   isSelected || isChecked ? 'var(--accent-primary)' : sev.dot,
                    opacity:      isSelected || isChecked || ['critical', 'high'].includes(finding.severity ?? '') ? 1 : 0.35,
                    transition:   'opacity var(--transition-fast)',
                    borderRadius: '0 2px 2px 0',
                }}
            />

            {/* Col 1 — Checkbox / Severity dot */}
            <div
                onClick={e => {
                    if (onToggleCheck) {
                        e.stopPropagation();
                        onToggleCheck(e);
                    }
                }}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 20,
                    height: 20,
                    cursor: onToggleCheck ? 'pointer' : 'default',
                }}
            >
                {isChecked ? (
                    <input
                        type="checkbox"
                        checked={true}
                        readOnly
                        style={{ cursor: 'pointer', accentColor: 'var(--accent-primary)', width: 14, height: 14 }}
                    />
                ) : (
                    <span style={{
                        width:           7,
                        height:          7,
                        borderRadius:    '50%',
                        backgroundColor: sev.dot,
                        display:         'block',
                        flexShrink:      0,
                    }} />
                )}
            </div>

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
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2, flexWrap: 'nowrap', overflow: 'hidden' }}>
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
                    {owaspShort && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--accent-primary-text)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 3, padding: '0px 5px', lineHeight: 1.6, flexShrink: 0, maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {owaspShort}
                        </span>
                    )}
                    {cweShort && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--status-info)', background: 'var(--status-info-bg)', border: '1px solid var(--status-info-bg)', borderRadius: 3, padding: '0px 5px', lineHeight: 1.6, flexShrink: 0 }}>
                            {cweShort}
                        </span>
                    )}
                    {cveCount > 0 && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--sev-high-text)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 3, padding: '0px 5px', lineHeight: 1.6, flexShrink: 0 }}>
                            {cveCount} CVE{cveCount > 1 ? 's' : ''}
                        </span>
                    )}
                    {descSnippet && !owaspShort && !cweShort && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {descSnippet}
                        </span>
                    )}
                </div>
            </div>

            {/* Col 3 — target */}
            <span className="ftbl-col-target" style={{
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
            <span className="ftbl-col-tool" style={{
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

            {/* Col 5 — severity chip */}
            <span style={{
                display:       'inline-flex',
                alignItems:    'center',
                gap:           4,
                fontSize:      10,
                fontWeight:    700,
                padding:       '2px 7px',
                borderRadius:  'var(--radius-sm)',
                background:    sev.bg,
                color:         sev.color,
                border:        `1px solid ${sev.border}`,
                whiteSpace:    'nowrap',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                overflow:      'hidden',
                textOverflow:  'ellipsis',
                maxWidth:      '100%',
            }}>
                {sev.label}
            </span>

            {/* Col 6 — status pill */}
            <span className="ftbl-col-status" style={{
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
                {pill.label}
            </span>

            {/* Col 7 — CVSS score */}
            <span className="ftbl-col-cvss" style={{
                fontSize:   12,
                fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                color:      cvssColor(effectiveCvss),
                whiteSpace: 'nowrap',
                textAlign:  'right',
            }}>
                {effectiveCvss.toFixed(1)}
            </span>
        </div>
    );
}
