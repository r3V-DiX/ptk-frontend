'use client';
// src/components/scans/ops/ScanLiveFindings.tsx
// Live findings panel for the ops center.
// Reuses existing FindingInvestigation workspace for detail view.
// Shows severity counters, recent findings list, and new-finding indicator.

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import FindingInvestigation from '@/components/findings/FindingInvestigation';
import { getToolDisplayName } from '@/lib/config/tools';

// ── Severity config ───────────────────────────────────────────────────────────

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEV_CFG: Record<string, { color: string; bg: string; dot: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', dot: 'var(--sev-critical-text)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     dot: 'var(--sev-high-text)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   dot: 'var(--sev-medium-text)'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      dot: 'var(--sev-low-text)'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     dot: 'var(--text-muted)'        },
};

// ── Finding row ───────────────────────────────────────────────────────────────

function FindingRow({ finding, isNew, onClick }: { finding: Finding; isNew: boolean; onClick: () => void }) {
    const cfg = SEV_CFG[finding.severity] ?? SEV_CFG.info;
    return (
        <button
            onClick={onClick}
            style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                padding: '7px 12px', background: isNew ? 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-card))' : 'var(--bg-card)',
                border: 'none', borderBottom: '1px solid var(--border-subtle)',
                cursor: 'pointer', textAlign: 'left', transition: 'background 0.12s',
                fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = isNew ? 'color-mix(in srgb, var(--accent-primary) 4%, var(--bg-card))' : 'var(--bg-card)'}
        >
            {/* Severity dot */}
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />

            {/* Severity badge */}
            <span style={{
                fontSize: 9, fontWeight: 700, textTransform: 'uppercase', padding: '1px 5px',
                borderRadius: 'var(--radius-sm)', color: cfg.color, background: cfg.bg, flexShrink: 0, letterSpacing: '0.05em',
            }}>
                {finding.severity}
            </span>

            {/* Title */}
            <span style={{ fontSize: 11, color: 'var(--text-primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                {finding.title}
            </span>

            {/* Tool */}
            {finding.tool && (
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', flexShrink: 0, border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '1px 5px', background: 'var(--bg-elevated)' }}>
                    {getToolDisplayName(finding.tool)}
                </span>
            )}

            {/* New indicator */}
            {isNew && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 8, fontWeight: 800, color: 'var(--accent-primary)', flexShrink: 0, textTransform: 'uppercase' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-primary)', flexShrink: 0, animation: 'ops-pulse 1.5s ease-in-out infinite' }} />
                    NEW
                </span>
            )}

            <ChevronRight size={11} color="var(--text-muted)" style={{ flexShrink: 0, opacity: 0.4 }} />
        </button>
    );
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
    findings:        Finding[];
    findingsLoading?: boolean;
    scanStatus:       string;
    severityFilter?:  string;
    onSeverityFilter?: (sev: string) => void;
    onStatusChange:   (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
    maxVisible?:      number;
}

export function ScanLiveFindings({
    findings, findingsLoading, scanStatus,
    severityFilter, onSeverityFilter, onStatusChange, maxVisible = 8,
}: Props) {
    const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
    const [showAll,         setShowAll]         = useState(false);
    const prevCountRef = useRef(findings.length);
    const [newIds, setNewIds] = useState<Set<string>>(new Set());

    // Track newly arrived findings during live scan
    useEffect(() => {
        if (scanStatus !== 'running') return;
        const prevCount = prevCountRef.current;
        if (findings.length > prevCount) {
            const fresh = findings.slice(prevCount);
            setNewIds(prev => {
                const next = new Set(prev);
                fresh.forEach(f => next.add(f.id));
                return next;
            });
            // Clear new badge after 8s
            setTimeout(() => {
                setNewIds(prev => {
                    const next = new Set(prev);
                    fresh.forEach(f => next.delete(f.id));
                    return next;
                });
            }, 8000);
        }
        prevCountRef.current = findings.length;
    }, [findings, scanStatus]);

    const counts = useMemo(() => findings.reduce((acc, f) => {
        acc[f.severity] = (acc[f.severity] ?? 0) + 1;
        return acc;
    }, {} as Record<string, number>), [findings]);

    const filtered = useMemo(() => (
        severityFilter && severityFilter !== 'all'
            ? findings.filter(f => f.severity === severityFilter)
            : findings
    ), [findings, severityFilter]);

    const visible = showAll ? filtered : filtered.slice(0, maxVisible);
    const total   = findings.length;
    const newCount = newIds.size;

    return (
        <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertTriangle size={13} color="var(--text-muted)" />
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em', fontFamily: 'var(--font-sans)' }}>
                            Live Findings
                        </span>
                        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{total} total</span>
                        {newCount > 0 && (
                            <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--accent-primary)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 10, padding: '1px 6px', animation: 'ops-pulse 1.5s ease-in-out infinite' }}>
                                +{newCount} new
                            </span>
                        )}
                    </div>
                </div>

                {/* Severity filter pills */}
                {total > 0 && (
                    <div style={{ display: 'flex', gap: 6, padding: '6px 12px', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)', flexWrap: 'wrap' }}>
                        {SEV_ORDER.filter(s => (counts[s] ?? 0) > 0).map(sev => {
                            const cfg = SEV_CFG[sev];
                            const active = severityFilter === sev;
                            return (
                                <button key={sev} onClick={() => onSeverityFilter?.(active ? 'all' : sev)}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: 4,
                                        padding: '3px 9px', borderRadius: 10,
                                        fontSize: 11, fontWeight: 600, cursor: 'pointer',
                                        border: `1px solid ${active ? cfg.color : 'var(--border-default)'}`,
                                        background: active ? cfg.bg : 'transparent',
                                        color: active ? cfg.color : 'var(--text-muted)',
                                        fontFamily: 'var(--font-sans)',
                                    }}>
                                    {counts[sev]} {sev}
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Findings list */}
                <div style={{ overflowY: 'auto', maxHeight: 340 }}>
                    {findingsLoading && total === 0 ? (
                        <div style={{ padding: '24px 12px', textAlign: 'center' }}>
                            <div style={{ width: 16, height: 16, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ops-spin 0.75s linear infinite', margin: '0 auto 8px' }} />
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Awaiting findings…</span>
                        </div>
                    ) : total === 0 ? (
                        <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 11 }}>
                            {scanStatus === 'running' ? 'Scanning… findings will appear here.' : 'No findings discovered.'}
                        </div>
                    ) : (
                        <>
                            {visible.map(f => (
                                <FindingRow
                                    key={f.id} finding={f}
                                    isNew={newIds.has(f.id)}
                                    onClick={() => setSelectedFinding(f)}
                                />
                            ))}
                            {!showAll && filtered.length > maxVisible && (
                                <button
                                    onClick={() => setShowAll(true)}
                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
                                    style={{ width: '100%', padding: '9px 12px', fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500, background: 'var(--bg-elevated)', border: 'none', borderTop: '1px solid var(--border-subtle)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                                >
                                    Show {filtered.length - maxVisible} more findings
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Investigation workspace overlay */}
            {selectedFinding && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 200, display: 'flex' }}>
                    <div onClick={() => setSelectedFinding(null)} style={{ flex: 1, background: 'var(--bg-overlay)', backdropFilter: 'blur(3px)' }} />
                    <div style={{ width: 520, maxWidth: '92vw', height: '100%', overflowY: 'auto', background: 'var(--bg-card)', borderLeft: '1px solid var(--border-default)', boxShadow: '-4px 0 24px rgba(0,0,0,0.18)' }}>
                        <FindingInvestigation
                            finding={selectedFinding}
                            onClose={() => setSelectedFinding(null)}
                            onStatusChange={async (id, status) => {
                                const result = await onStatusChange(id, status);
                                if (result.success) {
                                    setSelectedFinding(prev => prev ? { ...prev, status } : null);
                                }
                                return result;
                            }}
                        />
                    </div>
                </div>
            )}

            <style>{`
                @keyframes ops-spin  { to { transform: rotate(360deg); } }
                @keyframes ops-pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
            `}</style>
        </>
    );
}
