'use client';
// src/features/reports/components/wizard/StepFindings.tsx
// Step 2 — Choose Findings: include / exclude per-finding.

import React, { useEffect, useState, useCallback } from 'react';
import { Search, X, AlertCircle, Loader, CheckSquare, Square } from 'lucide-react';
import type { WizardState, WizardFinding } from '../../hooks/useWizard';
import ptkClient from '@/lib/api/client';

interface Props {
    state:             WizardState;
    filteredFindings:  WizardFinding[];
    includedCount:     number;
    onSetFindings:     (findings: WizardFinding[]) => void;
    onToggle:          (id: string) => void;
    onToggleAll:       (included: boolean) => void;
    onSeverityFilter:  (v: WizardState['severityFilter']) => void;
    onSearch:          (v: string) => void;
}

const SEV_COLORS: Record<string, { color: string; bg: string; border: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)'     },
};

const SEV_TABS: Array<WizardState['severityFilter']> = ['all', 'critical', 'high', 'medium', 'low', 'info'];

export function StepFindings({
    state, filteredFindings, includedCount,
    onSetFindings, onToggle, onToggleAll, onSeverityFilter, onSearch,
}: Props) {
    const [loading, setLoading] = useState(false);
    const [error, setError]     = useState<string | null>(null);

    const loadFindings = useCallback(async () => {
        if (!state.scanId) return;
        if (state.findings.length > 0) return;
        setLoading(true);
        setError(null);
        try {
            const res = await ptkClient.get<{ findings: Array<{ id: string; title: string; severity: string; tool?: string }> }>(
                `/api/v1/scans/${state.scanId}/findings`,
            );
            const payload = res.data as { findings?: Array<{ id: string; title: string; severity: string; tool?: string }> };
            const findings: WizardFinding[] = (payload.findings ?? []).map(f => ({
                id:       f.id,
                title:    f.title,
                severity: (f.severity as WizardFinding['severity']) || 'info',
                tool:     f.tool ?? 'unknown',
                included: true,
            }));
            onSetFindings(findings);
        } catch {
            setError('Could not load findings. Ensure the scan completed successfully.');
        } finally {
            setLoading(false);
        }
    }, [state.scanId, state.findings.length, onSetFindings]);

    useEffect(() => { loadFindings(); }, [loadFindings]);

    const allVisible  = filteredFindings.length > 0 && filteredFindings.every(f => f.included);
    const noneVisible = filteredFindings.every(f => !f.included);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
                <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Choose findings to include
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Select which findings appear in the report.
                    {state.findings.length > 0 && ` ${includedCount} of ${state.findings.length} selected.`}
                </p>
            </div>

            {/* Severity filter tabs */}
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {SEV_TABS.map(sev => {
                    const isActive = state.severityFilter === sev;
                    const s = sev !== 'all' ? SEV_COLORS[sev] : null;
                    return (
                        <button key={sev} onClick={() => onSeverityFilter(sev)}
                            style={{
                                height: 26, padding: '0 10px', fontSize: 10, fontWeight: 700,
                                textTransform: 'uppercase', letterSpacing: '0.05em', cursor: 'pointer',
                                borderRadius: 'var(--radius-pill)', fontFamily: 'var(--font-sans)',
                                border: `1px solid ${isActive ? (s?.border ?? 'var(--accent-border)') : 'var(--border-default)'}`,
                                backgroundColor: isActive ? (s?.bg ?? 'var(--accent-subtle)') : 'transparent',
                                color: isActive ? (s?.color ?? 'var(--accent-primary)') : 'var(--text-muted)',
                            }}>
                            {sev === 'all' ? 'All' : sev.charAt(0).toUpperCase() + sev.slice(1)}
                        </button>
                    );
                })}
            </div>

            {/* Search + select all */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                    <Search size={12} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                    <input
                        value={state.findingSearch}
                        onChange={e => onSearch(e.target.value)}
                        placeholder="Search findings…"
                        style={{ width: '100%', height: 32, padding: '0 28px 0 28px', fontSize: 11, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box' }}
                    />
                    {state.findingSearch && (
                        <button onClick={() => onSearch('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                            <X size={10} />
                        </button>
                    )}
                </div>
                <button
                    onClick={() => onToggleAll(!allVisible)}
                    style={{ display: 'flex', alignItems: 'center', gap: 5, height: 32, padding: '0 10px', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}
                >
                    {allVisible ? <CheckSquare size={12} /> : <Square size={12} />}
                    {allVisible ? 'Deselect all' : noneVisible ? 'Select all' : 'Select all'}
                </button>
            </div>

            {/* Finding list */}
            <div style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', maxHeight: 320, overflowY: 'auto' }}>
                {loading && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28, gap: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                        <Loader size={13} style={{ animation: 'ptk-spin 0.7s linear infinite' }} /> Loading findings…
                    </div>
                )}
                {!loading && error && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px', color: 'var(--sev-high-text)', fontSize: 12 }}>
                        <AlertCircle size={13} /> {error}
                    </div>
                )}
                {!loading && !error && filteredFindings.length === 0 && (
                    <p style={{ padding: 24, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                        {state.findings.length === 0 ? 'No findings found for this scan.' : 'No findings match the current filter.'}
                    </p>
                )}
                {!loading && !error && filteredFindings.map((finding, idx) => {
                    const sev = SEV_COLORS[finding.severity] ?? SEV_COLORS.info;
                    return (
                        <button
                            key={finding.id}
                            onClick={() => onToggle(finding.id)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                                padding: '9px 12px', textAlign: 'left', cursor: 'pointer',
                                backgroundColor: finding.included ? 'transparent' : 'rgba(0,0,0,0.04)',
                                opacity: finding.included ? 1 : 0.5,
                                border: 'none',
                                borderBottom: idx < filteredFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                fontFamily: 'var(--font-sans)',
                                transition: 'opacity 80ms, background 80ms',
                            }}
                        >
                            {/* Checkbox */}
                            <span style={{ color: finding.included ? 'var(--accent-primary)' : 'var(--border-strong)', flexShrink: 0 }}>
                                {finding.included ? <CheckSquare size={14} /> : <Square size={14} />}
                            </span>

                            {/* Severity badge */}
                            <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', padding: '2px 6px', borderRadius: 'var(--radius-pill)', backgroundColor: sev.bg, border: `1px solid ${sev.border}`, color: sev.color, flexShrink: 0, letterSpacing: '0.05em' }}>
                                {finding.severity}
                            </span>

                            {/* Title + tool */}
                            <span style={{ flex: 1, minWidth: 0 }}>
                                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                                    {finding.title}
                                </span>
                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{finding.tool}</span>
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
