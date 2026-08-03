'use client';
// src/components/findings/FindingDrawerHeader.tsx
// Sticky investigation header — severity bar, title, status row, quick actions.

import React, { useState } from 'react';
import { X, ExternalLink, Copy, Check, RotateCcw, ChevronDown } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { sevCfg, STATUS_CFG } from './findings-shared';
import type { StatusKey } from './findings-shared';
import { ageLabelVerbose } from '@/lib/utils/time';
import FindingAssigneeControl from './FindingAssigneeControl';

interface Props {
    finding:          Finding;
    currentStatus:    Finding['status'];
    updating:         boolean;
    justUpdated:      string | null;
    statusError:      string | null;
    onClose:          () => void;
    onStatusChange:   (s: Finding['status']) => void;
    onFindingUpdate?: (updated: Finding) => void;
}

const STATUS_ORDER: Finding['status'][] = ['open', 'fixed', 'accepted_risk', 'false_positive'];

export default function FindingDrawerHeader({
    finding, currentStatus, updating, justUpdated, statusError, onClose, onStatusChange, onFindingUpdate,
}: Props) {
    const [copied,         setCopied]         = useState(false);
    const [statusMenuOpen, setStatusMenuOpen] = useState(false);

    const sevConfig = sevCfg(finding.severity);
    const stCfg     = STATUS_CFG[currentStatus as StatusKey];
    const target    = finding.scan_info?.target ?? finding.target ?? '—';

    const handleCopy = async () => {
        const text = [
            `Finding: ${finding.title}`,
            `Severity: ${finding.severity?.toUpperCase()}`,
            `Target: ${target}`,
            `Status: ${stCfg?.label ?? currentStatus}`,
            finding.cvss_score != null ? `CVSS: ${finding.cvss_score.toFixed(1)}` : null,
            finding.cwe_id     ? `CWE: ${finding.cwe_id}`                          : null,
            `ID: ${finding.id}`,
        ].filter(Boolean).join('\n');
        try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ }
    };

    return (
        <div style={{ flexShrink: 0, position: 'relative' }}>
            {/* Severity accent bar */}
            <div style={{ height: 3, background: sevConfig.dot, flexShrink: 0 }} />

            {/* Main header */}
            <div style={{ padding: '12px 16px 10px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        {/* Severity + meta pills */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', marginBottom: 7 }}>
                            <span style={{
                                fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                                letterSpacing: '0.07em', padding: '2px 8px', borderRadius: 3,
                                color: sevConfig.color, backgroundColor: sevConfig.bg,
                                border: `1px solid ${sevConfig.border}`,
                            }}>
                                {sevConfig.label}
                            </span>
                            {finding.cvss_score != null && (
                                <span style={{
                                    fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)',
                                    padding: '2px 7px', borderRadius: 3,
                                    color: sevConfig.color, backgroundColor: sevConfig.bg,
                                    border: `1px solid ${sevConfig.border}`,
                                }}>
                                    CVSS {finding.cvss_score.toFixed(1)}
                                </span>
                            )}
                            {finding.owasp_category && (
                                <span style={{
                                    fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 3,
                                    color: 'var(--accent-primary-text)', background: 'var(--accent-subtle)',
                                    border: '1px solid var(--accent-border)',
                                    maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                }}>
                                    {finding.owasp_category.replace(/^OWASP\s+/i, '').replace(/\s*[-–]\s*.+$/, '').trim()}
                                </span>
                            )}
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
                                {ageLabelVerbose(finding.first_seen ?? finding.created_at)}
                            </span>
                        </div>

                        {/* Title */}
                        <h2 style={{
                            fontSize: 14, fontWeight: 700, color: 'var(--text-primary)',
                            margin: '0 0 5px', lineHeight: 1.4,
                            display: '-webkit-box', WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical', overflow: 'hidden',
                        }}>
                            {finding.title}
                        </h2>

                        {/* Asset + tool */}
                        <p style={{
                            fontSize: 11, color: 'var(--text-muted)', margin: 0,
                            fontFamily: 'var(--font-mono)', overflow: 'hidden',
                            textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                            {target}{finding.tool ? ` · ${finding.tool}` : ''}
                            {finding.occurrence_count > 1 && (
                                <span style={{ marginLeft: 6, color: 'var(--sev-medium-text)', fontSize: 10, fontFamily: 'var(--font-sans)' }}>
                                    ×{finding.occurrence_count} occurrences
                                </span>
                            )}
                        </p>
                    </div>

                    {/* Header action buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        <button
                            onClick={handleCopy}
                            title="Copy finding details"
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: copied ? 'var(--status-success)' : 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.15s' }}
                        >
                            {copied ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                        {finding.scan_id && (
                            <a
                                href={`/dashboard/scans/${finding.scan_id}`}
                                title="Open scan"
                                style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'none', transition: 'all 0.15s' }}
                            >
                                <RotateCcw size={12} />
                            </a>
                        )}
                        <a
                            href={`/dashboard/findings/${finding.id}`}
                            title="Open full page"
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'none', transition: 'all 0.15s' }}
                        >
                            <ExternalLink size={12} />
                        </a>
                        <button
                            onClick={onClose}
                            title="Close"
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.15s' }}
                        >
                            <X size={13} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Status row */}
            <div style={{ padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)', position: 'relative' }}>
                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginRight: 2, whiteSpace: 'nowrap' }}>
                    Status
                </span>
                {statusError && <span style={{ fontSize: 10, color: 'var(--status-error)', flex: 1 }}>{statusError}</span>}

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {STATUS_ORDER.map(s => {
                        const cfg      = STATUS_CFG[s as StatusKey]!;
                        const isActive = currentStatus === s;
                        const isFlash  = justUpdated === s;
                        return (
                            <button key={s} disabled={updating} onClick={() => onStatusChange(s)}
                                style={{
                                    height: 24, padding: '0 9px', fontSize: 10, fontWeight: isActive ? 700 : 500,
                                    fontFamily: 'var(--font-sans)', borderRadius: 'var(--radius-sm)',
                                    cursor: updating ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.15s',
                                    border: isActive ? `1.5px solid ${cfg.border}` : '1px solid var(--border-default)',
                                    backgroundColor: isActive ? cfg.bg : 'transparent',
                                    color: isActive ? cfg.color : 'var(--text-muted)',
                                    whiteSpace: 'nowrap', opacity: updating && !isActive ? 0.5 : 1,
                                }}>
                                {updating && isActive
                                    ? <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: cfg.color, animation: 'ptk-spin 0.75s linear infinite' }} />
                                    : isFlash ? '✓' : isActive ? `✓ ${cfg.label}` : cfg.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Assignment row */}
            <div style={{ padding: '5px 16px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border-default)', background: 'var(--bg-primary)' }}>
                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    Assignee
                </span>
                <FindingAssigneeControl
                    finding={finding}
                    onUpdated={onFindingUpdate ?? (() => {})}
                    disabled={!onFindingUpdate}
                />
            </div>
        </div>
    );
}
