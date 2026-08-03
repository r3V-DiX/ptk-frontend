'use client';
// src/features/scans/components/ScanFindingsTable.tsx

import React, { useState, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import FindingStatusBadge   from '@/components/findings/FindingStatusBadge';
import { type Finding } from '@/features/findings/services/findings.service';
import { toggleFindingExclusion } from '@/features/scans/services/scans.service';
import { deriveExecutionSummary, coverageZeroFindingsText } from '@/lib/utils/execution-coverage';

function hasAIRemediation(f: Finding): boolean {
    const raw = f.ai_remediation as Record<string, unknown> | null;
    return !!(raw && typeof raw.text === 'string' && !raw.__error__);
}

interface Props {
    findings:         Finding[];
    filteredFindings: Finding[];
    findingsLoading:  boolean;
    findingsError?:   string;
    severityFilter:   string;
    currentStatus:    string;
    toolStatuses?:    Record<string, string> | null;
    tools?:           string[];
    onClearFilter:    () => void;
    onRefresh:        () => void;
    onSelectFinding:  (f: Finding) => void;
    onExclusionChange: (findingId: string, excluded: boolean) => void;
}

function ExclusionToggle({ finding, onExclusionChange }: {
    finding: Finding;
    onExclusionChange: (id: string, excluded: boolean) => void;
}) {
    const [pending, setPending] = useState(false);
    const excluded = (finding as any).excluded_from_report ?? finding.excluded ?? false;

    const handleClick = useCallback(async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (pending) return;
        const next = !excluded;
        setPending(true);
        // Optimistic update
        onExclusionChange(finding.id, next);
        try {
            await toggleFindingExclusion(finding.id, next);
        } catch {
            // Revert on error
            onExclusionChange(finding.id, excluded);
        } finally {
            setPending(false);
        }
    }, [finding.id, excluded, pending, onExclusionChange]);

    const includedStyle: React.CSSProperties = {
        fontSize:        11,
        padding:         '3px 8px',
        borderRadius:    'var(--radius-sm)',
        border:          '1px solid var(--success-border)',
        color:           'var(--status-success)',
        backgroundColor: 'var(--status-success-bg)',
        cursor:          pending ? 'wait' : 'pointer',
        fontFamily:      'var(--font-sans)',
        fontWeight:      500,
        opacity:         pending ? 0.6 : 1,
        transition:      'all var(--transition-fast)',
        flexShrink:      0,
        whiteSpace:      'nowrap' as const,
    };

    const excludedStyle: React.CSSProperties = {
        fontSize:        11,
        padding:         '3px 8px',
        borderRadius:    'var(--radius-sm)',
        border:          '1px solid var(--border-default)',
        color:           'var(--text-muted)',
        backgroundColor: 'var(--bg-elevated)',
        cursor:          pending ? 'wait' : 'pointer',
        fontFamily:      'var(--font-sans)',
        fontWeight:      500,
        opacity:         pending ? 0.6 : 1,
        transition:      'all var(--transition-fast)',
        flexShrink:      0,
        whiteSpace:      'nowrap' as const,
    };

    return (
        <button
            onClick={handleClick}
            style={excluded ? excludedStyle : includedStyle}
            title={excluded ? 'Click to include in report' : 'Click to exclude from report'}
        >
            {excluded ? 'Excluded' : 'In Report'}
        </button>
    );
}

export function ScanFindingsTable({
    findings, filteredFindings, findingsLoading, findingsError,
    severityFilter, currentStatus, toolStatuses, tools,
    onClearFilter, onRefresh, onSelectFinding, onExclusionChange,
}: Props) {
    const excludedCount = findings.filter(f => f.excluded).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Exclusion summary line */}
            {excludedCount > 0 && (
                <p style={{
                    fontSize:   12,
                    color:      'var(--text-muted)',
                    fontFamily: 'var(--font-sans)',
                    margin:     0,
                    paddingLeft: 2,
                }}>
                    {excludedCount} of {findings.length} finding{findings.length !== 1 ? 's' : ''} excluded from report
                </p>
            )}

            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderBottom: '1px solid var(--border-default)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                            Findings
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            {!findingsLoading && `(${filteredFindings.length}${severityFilter !== 'all' ? ` ${severityFilter}` : ''})`}
                        </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {severityFilter !== 'all' && (
                            <button onClick={onClearFilter} style={{ fontSize: 12, color: 'var(--sev-high-text)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>✕ Clear filter</button>
                        )}
                        <button onClick={onRefresh}
                            style={{ fontSize: 12, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                            ↻ Refresh
                        </button>
                    </div>
                </div>

                {findingsError ? (
                    <div style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: 'var(--status-error-bg)', borderBottom: '1px solid var(--danger-border)' }}>
                        <span style={{ fontSize: 12, color: 'var(--danger)', fontFamily: 'var(--font-sans)' }}>{findingsError}</span>
                        <button onClick={onRefresh} style={{ fontSize: 12, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', flexShrink: 0 }}>Retry</button>
                    </div>
                ) : findingsLoading ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 0', gap: 8, color: 'var(--text-muted)' }}>
                        <div style={{ width: 16, height: 16, borderRadius: '50%', border: '1.5px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
                        <span style={{ fontSize: 12, fontFamily: 'var(--font-sans)' }}>Loading findings...</span>
                    </div>
                ) : filteredFindings.length === 0 ? (
                    <div style={{ padding: '48px 20px', textAlign: 'center' }}>
                        {currentStatus === 'completed' ? (() => {
                            if (severityFilter !== 'all') {
                                return (
                                    <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                        No {severityFilter} findings
                                    </p>
                                );
                            }
                            const summary = deriveExecutionSummary(currentStatus, toolStatuses, tools ?? []);
                            const txt = coverageZeroFindingsText(summary);
                            return (
                                <>
                                    <p style={{ fontSize: 13, color: summary.coverage === 'no_success' ? 'var(--sev-high-text)' : summary.coverage === 'partial' ? 'var(--status-warning)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)', marginBottom: txt.secondary ? 6 : 0 }}>
                                        {txt.primary}
                                    </p>
                                    {txt.secondary && (
                                        <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0, maxWidth: 420, marginLeft: 'auto', marginRight: 'auto' }}>
                                            {txt.secondary}
                                        </p>
                                    )}
                                </>
                            );
                        })() : (
                            <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                Findings will appear when scan completes
                            </p>
                        )}
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                                    {[
                                        { label: 'Severity',    cls: ''            },
                                        { label: 'Title',       cls: ''            },
                                        { label: 'Tool',        cls: 'fcol-tool'   },
                                        { label: 'CVSS',        cls: 'fcol-cve'    },
                                        { label: 'CVE',         cls: 'fcol-cve'    },
                                        { label: 'Status',      cls: 'fcol-status' },
                                        { label: 'Report',      cls: ''            },
                                        { label: '',            cls: ''            },
                                    ].map((h, i) => (
                                        <th key={i} className={h.cls} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>{h.label}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredFindings.map((finding, idx) => {
                                    const f        = finding as any;
                                    const excluded = f.excluded_from_report ?? finding.excluded ?? false;
                                    const cveList: string[] = Array.isArray(f.cve_ids) && f.cve_ids.length > 0
                                        ? f.cve_ids
                                        : [];
                                    const cvss       = f.cvss_score as number | null | undefined;
                                    // Only show R badge when override actually changes the severity
                                    const isOverride = !!f.severity_override && f.severity_override !== finding.severity;
                                    const displaySeverity = f.effective_severity || finding.severity;
                                    const occCount   = (f.occurrence_count ?? 1) as number;
                                    return (
                                        <tr key={finding.id}
                                            style={{
                                                borderBottom: idx < filteredFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                                cursor:       'pointer',
                                                transition:   'background 0.1s',
                                                opacity:      excluded ? 0.55 : 1,
                                            }}
                                            onClick={() => onSelectFinding(finding)}
                                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>

                                            {/* Severity */}
                                            <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                                                    <FindingSeverityBadge severity={displaySeverity} size="sm" />
                                                    {isOverride && (
                                                        <span title={`Rule-elevated from ${finding.severity} → ${f.severity_override}`} style={{ fontSize: 9, padding: '1px 4px', borderRadius: 3, fontWeight: 700, color: 'var(--sev-medium-text)', backgroundColor: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', cursor: 'default' }}>↑</span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Title + meta */}
                                            <td style={{ padding: '10px 16px', maxWidth: 260 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{finding.title}</span>
                                                    {hasAIRemediation(finding) && (
                                                        <span title="AI remediation available" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '1px 5px', fontSize: 9, fontWeight: 600, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', flexShrink: 0 }}>
                                                            <Sparkles size={8} />AI
                                                        </span>
                                                    )}
                                                </div>
                                                {occCount > 1 && (
                                                    <span style={{ display: 'inline-block', marginTop: 3, fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 3, padding: '0 5px', lineHeight: 1.7 }}>
                                                        {occCount}× seen
                                                    </span>
                                                )}
                                            </td>

                                            {/* Tool */}
                                            <td className="fcol-tool" style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                                                <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '2px 6px' }}>{finding.tool}</span>
                                            </td>

                                            {/* CVSS */}
                                            <td className="fcol-cve" style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                                                {cvss != null
                                                    ? <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--font-mono)', color: cvss >= 9 ? 'var(--sev-critical-text)' : cvss >= 7 ? 'var(--sev-high-text)' : cvss >= 4 ? 'var(--sev-medium-text)' : 'var(--sev-low-text)' }}>{cvss.toFixed(1)}</span>
                                                    : <span style={{ color: 'var(--text-faint)' }}>—</span>}
                                            </td>

                                            {/* CVE */}
                                            <td className="fcol-cve" style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>
                                                {cveList.length > 0
                                                    ? <a href={`https://nvd.nist.gov/vuln/detail/${cveList[0]}`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-info-text)', backgroundColor: 'var(--sev-info-bg)', border: '1px solid var(--sev-info-border)', fontFamily: 'var(--font-mono)', textDecoration: 'none' }}>
                                                        {cveList[0]}{cveList.length > 1 ? ` +${cveList.length - 1}` : ''}
                                                      </a>
                                                    : <span style={{ color: 'var(--text-faint)' }}>—</span>}
                                            </td>

                                            {/* Status */}
                                            <td className="fcol-status" style={{ padding: '10px 16px' }}><FindingStatusBadge status={finding.status} size="sm" /></td>

                                            {/* Report exclusion */}
                                            <td style={{ padding: '10px 16px' }}>
                                                <ExclusionToggle finding={finding} onExclusionChange={onExclusionChange} />
                                            </td>

                                            {/* Details */}
                                            <td style={{ padding: '10px 16px', textAlign: 'right' }}>
                                                <button onClick={e => { e.stopPropagation(); onSelectFinding(finding); }}
                                                    style={{ fontSize: 12, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', opacity: 0, transition: 'opacity 0.1s', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}
                                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '0')}>
                                                    Details →
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
