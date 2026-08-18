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

import { getToolDisplayName } from '@/lib/config/tools';

export function ScanFindingsTable({
    findings, filteredFindings, findingsLoading, findingsError,
    severityFilter, currentStatus, toolStatuses, tools,
    onClearFilter, onRefresh, onSelectFinding, onExclusionChange,
}: Props) {
    const excludedCount = findings.filter(f => f.excluded).length;

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            {/* Header bar */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-[var(--border-default)] bg-[var(--bg-card)]">
                <div className="flex items-center gap-3">
                    <span className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        Findings &amp; Vulnerabilities
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)]">
                        {!findingsLoading && `${filteredFindings.length}${severityFilter !== 'all' ? ` ${severityFilter}` : ''}`}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    {severityFilter !== 'all' && (
                        <button
                            type="button"
                            onClick={onClearFilter}
                            className="text-xs font-bold text-[var(--sev-high-text)] hover:underline cursor-pointer bg-transparent border-none"
                        >
                            ✕ Clear filter
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onRefresh}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                    >
                        ↻ Refresh
                    </button>
                </div>
            </div>

            {/* Exclusion notice */}
            {excludedCount > 0 && (
                <div className="px-5 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-medium">
                    ℹ️ {excludedCount} of {findings.length} finding{findings.length !== 1 ? 's' : ''} excluded from generated reports
                </div>
            )}

            {findingsError ? (
                <div className="p-5 flex items-center justify-between gap-4 bg-[var(--status-error-bg)] border-b border-[var(--danger-border)]">
                    <span className="text-xs font-semibold text-[var(--danger)]">{findingsError}</span>
                    <button onClick={onRefresh} className="text-xs font-bold text-[var(--danger)] hover:underline cursor-pointer bg-transparent border-none">Retry</button>
                </div>
            ) : findingsLoading ? (
                <div className="flex items-center justify-center p-12 gap-3 text-[var(--text-muted)]">
                    <div className="w-5 h-5 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
                    <span className="text-xs font-semibold">Loading findings...</span>
                </div>
            ) : filteredFindings.length === 0 ? (
                <div className="p-12 text-center">
                    {currentStatus === 'completed' ? (() => {
                        if (severityFilter !== 'all') {
                            return (
                                <p className="text-sm font-semibold text-[var(--text-muted)] m-0">
                                    No {severityFilter} findings identified
                                </p>
                            );
                        }
                        const summary = deriveExecutionSummary(currentStatus, toolStatuses, tools ?? []);
                        const txt = coverageZeroFindingsText(summary);
                        return (
                            <>
                                <p className={`text-sm font-bold m-0 ${summary.coverage === 'no_success' ? 'text-[var(--sev-high-text)]' : summary.coverage === 'partial' ? 'text-[var(--status-warning)]' : 'text-[var(--text-muted)]'}`}>
                                    {txt.primary}
                                </p>
                                {txt.secondary && (
                                    <p className="text-xs text-[var(--text-muted)] mt-1.5 max-w-md mx-auto m-0">
                                        {txt.secondary}
                                    </p>
                                )}
                            </>
                        );
                    })() : (
                        <p className="text-sm text-[var(--text-muted)] font-semibold m-0">
                            Findings will appear when scan modules complete
                        </p>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                {[
                                    { label: 'SEVERITY',    cls: ''            },
                                    { label: 'VULNERABILITY TITLE', cls: ''    },
                                    { label: 'ENGINE MODULE', cls: 'fcol-tool' },
                                    { label: 'CVSS',        cls: 'fcol-cve'    },
                                    { label: 'CVE ID',      cls: 'fcol-cve'    },
                                    { label: 'STATUS',      cls: 'fcol-status' },
                                    { label: 'REPORT',      cls: ''            },
                                    { label: '',            cls: ''            },
                                ].map((h, i) => (
                                    <th
                                        key={i}
                                        className={`px-5 py-3.5 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap ${h.cls}`}
                                    >
                                        {h.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                            {filteredFindings.map((finding) => {
                                const f        = finding as any;
                                const excluded = f.excluded_from_report ?? finding.excluded ?? false;
                                const cveList: string[] = Array.isArray(f.cve_ids) && f.cve_ids.length > 0
                                    ? f.cve_ids
                                    : [];
                                const cvss       = f.cvss_score as number | null | undefined;
                                const isOverride = !!f.severity_override && f.severity_override !== finding.severity;
                                const displaySeverity = f.effective_severity || finding.severity;
                                const occCount   = (f.occurrence_count ?? 1) as number;
                                return (
                                    <tr
                                        key={finding.id}
                                        onClick={() => onSelectFinding(finding)}
                                        className={`hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer ${
                                            excluded ? 'opacity-50' : ''
                                        }`}
                                    >
                                        {/* Severity */}
                                        <td className="px-5 py-3.5 whitespace-nowrap">
                                            <div className="flex items-center gap-1.5">
                                                <FindingSeverityBadge severity={displaySeverity} size="sm" />
                                                {isOverride && (
                                                    <span
                                                        title={`Rule-elevated from ${finding.severity} → ${f.severity_override}`}
                                                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--sev-medium-bg)] border border-[var(--sev-medium-border)] text-[var(--sev-medium-text)]"
                                                    >
                                                        ↑
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        {/* Title + meta */}
                                        <td className="px-5 py-3.5 max-w-sm">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors">
                                                    {finding.title}
                                                </span>
                                                {hasAIRemediation(finding) && (
                                                    <span
                                                        title="AI remediation briefing available"
                                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] rounded-md flex-shrink-0"
                                                    >
                                                        <Sparkles size={9} />
                                                        <span>AI Fix</span>
                                                    </span>
                                                )}
                                            </div>
                                            {occCount > 1 && (
                                                <span className="inline-block mt-1 text-[10px] font-mono font-bold text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-1.5 py-0.5">
                                                    {occCount}× detected
                                                </span>
                                            )}
                                        </td>

                                        {/* Tool (with user-friendly display name) */}
                                        <td className="fcol-tool px-5 py-3.5 whitespace-nowrap">
                                            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                                                {getToolDisplayName(finding.tool)}
                                            </span>
                                        </td>

                                        {/* CVSS */}
                                        <td className="fcol-cve px-5 py-3.5 whitespace-nowrap">
                                            {cvss != null ? (
                                                <span
                                                    className="text-xs font-black font-mono"
                                                    style={{
                                                        color: cvss >= 9 ? 'var(--sev-critical-text)' : cvss >= 7 ? 'var(--sev-high-text)' : cvss >= 4 ? 'var(--sev-medium-text)' : 'var(--sev-low-text)',
                                                    }}
                                                >
                                                    {cvss.toFixed(1)}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-[var(--text-muted)] font-mono">—</span>
                                            )}
                                        </td>

                                        {/* CVE */}
                                        <td className="fcol-cve px-5 py-3.5 whitespace-nowrap">
                                            {cveList.length > 0 ? (
                                                <a
                                                    href={`https://nvd.nist.gov/vuln/detail/${cveList[0]}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="text-xs font-mono font-bold px-2 py-0.5 rounded-md text-[var(--sev-info-text)] bg-[var(--sev-info-bg)] border border-[var(--sev-info-border)] no-underline hover:opacity-80 transition-opacity"
                                                >
                                                    {cveList[0]}
                                                    {cveList.length > 1 ? ` +${cveList.length - 1}` : ''}
                                                </a>
                                            ) : (
                                                <span className="text-xs text-[var(--text-muted)] font-mono">—</span>
                                            )}
                                        </td>

                                        {/* Status */}
                                        <td className="fcol-status px-5 py-3.5">
                                            <FindingStatusBadge status={finding.status} size="sm" />
                                        </td>

                                        {/* Report exclusion toggle */}
                                        <td className="px-5 py-3.5">
                                            <ExclusionToggle finding={finding} onExclusionChange={onExclusionChange} />
                                        </td>

                                        {/* Details action */}
                                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); onSelectFinding(finding); }}
                                                className="text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                                            >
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
    );
}
