'use client';
// src/features/scans/components/ScanFindingsTable.tsx

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
    Sparkles,
    Search,
    SlidersHorizontal,
    Maximize2,
    Minimize2,
    RotateCcw,
    ChevronRight,
    X,
    Check,
} from 'lucide-react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import FindingStatusBadge   from '@/components/findings/FindingStatusBadge';
import { type Finding } from '@/features/findings/services/findings.service';
import { toggleFindingExclusion } from '@/features/scans/services/scans.service';
import { deriveExecutionSummary, coverageZeroFindingsText } from '@/lib/utils/execution-coverage';
import { getToolDisplayName } from '@/lib/config/tools';

function hasAIRemediation(f: Finding): boolean {
    const raw = f.ai_remediation as Record<string, unknown> | null;
    return !!(raw && typeof raw.text === 'string' && !raw.__error__);
}

interface ColumnVisibility {
    module: boolean;
    cvss: boolean;
    cve: boolean;
    status: boolean;
    report: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
    module: true,
    cvss: true,
    cve: true,
    status: true,
    report: true,
};

interface Props {
    findings:          Finding[];
    filteredFindings:  Finding[];
    findingsLoading:   boolean;
    findingsError?:    string;
    severityFilter:    string;
    currentStatus:     string;
    toolStatuses?:     Record<string, string> | null;
    tools?:            string[];
    onClearFilter:     () => void;
    onRefresh:         () => void;
    onSelectFinding:   (f: Finding) => void;
    onExclusionChange: (findingId: string, excluded: boolean) => void;
    isFullWidth?:      boolean;
    onToggleFullWidth?: () => void;
}

function ExclusionToggle({ finding, onExclusionChange }: {
    finding: Finding;
    onExclusionChange: (id: string, excluded: boolean) => void;
}) {
    const [pending, setPending] = useState(false);
    const excluded = finding.excluded_from_report ?? finding.excluded ?? false;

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
        fontSize:        10,
        padding:         '2.5px 7px',
        borderRadius:    'var(--radius-sm)',
        border:          '1px solid var(--success-border)',
        color:           'var(--status-success)',
        backgroundColor: 'var(--status-success-bg)',
        cursor:          pending ? 'wait' : 'pointer',
        fontFamily:      'var(--font-sans)',
        fontWeight:      600,
        opacity:         pending ? 0.6 : 1,
        transition:      'all var(--transition-fast)',
        flexShrink:      0,
        whiteSpace:      'nowrap',
        display:         'inline-block',
    };

    const excludedStyle: React.CSSProperties = {
        fontSize:        10,
        padding:         '2.5px 7px',
        borderRadius:    'var(--radius-sm)',
        border:          '1px solid var(--border-default)',
        color:           'var(--text-muted)',
        backgroundColor: 'var(--bg-elevated)',
        cursor:          pending ? 'wait' : 'pointer',
        fontFamily:      'var(--font-sans)',
        fontWeight:      600,
        opacity:         pending ? 0.6 : 1,
        transition:      'all var(--transition-fast)',
        flexShrink:      0,
        whiteSpace:      'nowrap',
        display:         'inline-block',
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            style={excluded ? excludedStyle : includedStyle}
            title={excluded ? 'Click to include in report' : 'Click to exclude from report'}
        >
            {excluded ? 'Excluded' : 'In Report'}
        </button>
    );
}

export function ScanFindingsTable({
    findings,
    filteredFindings,
    findingsLoading,
    findingsError,
    severityFilter,
    currentStatus,
    toolStatuses,
    tools,
    onClearFilter,
    onRefresh,
    onSelectFinding,
    onExclusionChange,
    isFullWidth = false,
    onToggleFullWidth,
}: Props) {
    const [searchQuery, setSearchQuery] = useState('');
    const [showColMenu, setShowColMenu] = useState(false);
    const colMenuRef = useRef<HTMLDivElement>(null);

    const [columns, setColumns] = useState<ColumnVisibility>(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem('ptk_scan_findings_cols');
                if (saved) return { ...DEFAULT_COLUMNS, ...JSON.parse(saved) };
            } catch {
                // Ignore storage error
            }
        }
        return DEFAULT_COLUMNS;
    });

    const toggleColumn = (col: keyof ColumnVisibility) => {
        setColumns(prev => {
            const next = { ...prev, [col]: !prev[col] };
            try {
                localStorage.setItem('ptk_scan_findings_cols', JSON.stringify(next));
            } catch {
                // Ignore storage error
            }
            return next;
        });
    };

    const resetColumns = () => {
        setColumns(DEFAULT_COLUMNS);
        try {
            localStorage.removeItem('ptk_scan_findings_cols');
        } catch {
            // Ignore storage error
        }
    };

    // Close column menu on outside click
    useEffect(() => {
        if (!showColMenu) return;
        const handler = (e: MouseEvent) => {
            if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
                setShowColMenu(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [showColMenu]);

    // Live search filter
    const displayFindings = useMemo(() => {
        if (!searchQuery.trim()) return filteredFindings;
        const q = searchQuery.toLowerCase().trim();
        return filteredFindings.filter((f) => {
            const titleMatch = f.title?.toLowerCase().includes(q);
            const toolMatch = f.tool?.toLowerCase().includes(q) || getToolDisplayName(f.tool).toLowerCase().includes(q);
            const cveMatch = Array.isArray(f.cve_ids) && f.cve_ids.some((c) => c.toLowerCase().includes(q));
            const statusMatch = f.status?.toLowerCase().includes(q);
            const sevMatch = f.severity?.toLowerCase().includes(q);
            const descMatch = f.description?.toLowerCase().includes(q);
            const cvssMatch = f.cvss_score != null && f.cvss_score.toString().includes(q);
            return titleMatch || toolMatch || cveMatch || statusMatch || sevMatch || descMatch || cvssMatch;
        });
    }, [filteredFindings, searchQuery]);

    const excludedCount = findings.filter(f => f.excluded).length;

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            {/* Header bar */}
            <div className="p-3.5 sm:p-4 border-b border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        Findings &amp; Vulnerabilities
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)]">
                        {!findingsLoading && (
                            searchQuery
                                ? `${displayFindings.length}/${filteredFindings.length}`
                                : `${filteredFindings.length}${severityFilter !== 'all' ? ` ${severityFilter}` : ''}`
                        )}
                    </span>
                    {severityFilter !== 'all' && (
                        <button
                            type="button"
                            onClick={onClearFilter}
                            className="text-xs font-bold text-[var(--sev-high-text)] hover:underline cursor-pointer bg-transparent border-none ml-1"
                        >
                            ✕ Clear filter
                        </button>
                    )}
                </div>

                {/* Controls toolbar */}
                <div className="flex items-center gap-2 flex-wrap">
                    {/* Search box */}
                    <div className="relative flex-1 sm:w-52 md:w-56 min-w-[140px]">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="Search findings, CVEs..."
                            className="w-full h-8 pl-7 pr-7 text-xs rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer bg-transparent border-none p-0"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    {/* Column visibility dropdown */}
                    <div className="relative" ref={colMenuRef}>
                        <button
                            type="button"
                            onClick={() => setShowColMenu(prev => !prev)}
                            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                                showColMenu
                                    ? 'bg-[var(--bg-card)] border-[var(--accent-border)] text-[var(--accent-primary-text)]'
                                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                            title="Adjust visible columns"
                        >
                            <SlidersHorizontal size={13} />
                            <span className="hidden sm:inline">Columns</span>
                        </button>

                        {showColMenu && (
                            <div className="absolute right-0 top-full mt-1.5 w-48 p-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-lg z-30 flex flex-col gap-1 text-xs">
                                <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-[var(--border-subtle)] px-1">
                                    <span className="font-bold text-[var(--text-secondary)] uppercase text-[10px] tracking-wider">
                                        Columns
                                    </span>
                                    <button
                                        type="button"
                                        onClick={resetColumns}
                                        className="text-[10px] text-[var(--text-muted)] hover:text-[var(--accent-primary)] flex items-center gap-0.5 cursor-pointer bg-transparent border-none p-0"
                                    >
                                        <RotateCcw size={10} /> Reset
                                    </button>
                                </div>

                                {[
                                    { key: 'module' as const, label: 'Engine Module' },
                                    { key: 'cvss'   as const, label: 'CVSS Score' },
                                    { key: 'cve'    as const, label: 'CVE ID' },
                                    { key: 'status' as const, label: 'Status' },
                                    { key: 'report' as const, label: 'Report Inclusion' },
                                ].map(({ key, label }) => {
                                    const active = columns[key];
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => toggleColumn(key)}
                                            className="flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer bg-transparent border-none transition-colors"
                                        >
                                            <span>{label}</span>
                                            <span className={`size-4 rounded flex items-center justify-center border ${
                                                active
                                                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                                                    : 'border-[var(--border-strong)] bg-transparent'
                                            }`}>
                                                {active && <Check size={11} strokeWidth={3} />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Expand / Split Toggle (if provided) */}
                    {onToggleFullWidth && (
                        <button
                            type="button"
                            onClick={onToggleFullWidth}
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                            title={isFullWidth ? 'Split view with activity terminal' : 'Expand findings to full width'}
                        >
                            {isFullWidth ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                            <span className="hidden md:inline">{isFullWidth ? 'Split View' : 'Full Width'}</span>
                        </button>
                    )}

                    {/* Refresh button */}
                    <button
                        type="button"
                        onClick={onRefresh}
                        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                        title="Refresh findings"
                    >
                        ↻ <span className="hidden sm:inline">Refresh</span>
                    </button>
                </div>
            </div>

            {/* Exclusion notice */}
            {excludedCount > 0 && (
                <div className="px-4 py-2 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)] font-medium">
                    ℹ️ {excludedCount} of {findings.length} finding{findings.length !== 1 ? 's' : ''} excluded from generated reports
                </div>
            )}

            {findingsError ? (
                <div className="p-4 flex items-center justify-between gap-4 bg-[var(--status-error-bg)] border-b border-[var(--danger-border)]">
                    <span className="text-xs font-semibold text-[var(--danger)]">{findingsError}</span>
                    <button onClick={onRefresh} className="text-xs font-bold text-[var(--danger)] hover:underline cursor-pointer bg-transparent border-none">Retry</button>
                </div>
            ) : findingsLoading ? (
                <div className="flex items-center justify-center p-12 gap-3 text-[var(--text-muted)]">
                    <div className="w-5 h-5 rounded-full border-2 border-[var(--accent-primary)] border-t-transparent animate-spin" />
                    <span className="text-xs font-semibold">Loading findings...</span>
                </div>
            ) : displayFindings.length === 0 ? (
                <div className="p-10 text-center">
                    {searchQuery ? (
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-muted)] m-0">
                                No findings matching &quot;{searchQuery}&quot;
                            </p>
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="mt-2 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                            >
                                Clear search
                            </button>
                        </div>
                    ) : currentStatus === 'completed' ? (() => {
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
                <div className="w-full overflow-hidden">
                    <table className="w-full text-left border-collapse table-auto">
                        <thead>
                            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                <th className="px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap w-[90px]">
                                    SEVERITY
                                </th>
                                <th className="px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                                    VULNERABILITY
                                </th>
                                {columns.module && (
                                    <th className="hidden lg:table-cell px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap w-[120px]">
                                        MODULE
                                    </th>
                                )}
                                {columns.cvss && (
                                    <th className="hidden md:table-cell px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap text-center w-[60px]">
                                        CVSS
                                    </th>
                                )}
                                {columns.cve && (
                                    <th className="hidden xl:table-cell px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap w-[110px]">
                                        CVE
                                    </th>
                                )}
                                {columns.status && (
                                    <th className="hidden sm:table-cell px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap w-[90px]">
                                        STATUS
                                    </th>
                                )}
                                {columns.report && (
                                    <th className="px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap text-center w-[85px]">
                                        REPORT
                                    </th>
                                )}
                                <th className="px-2 sm:px-3 py-2.5 text-right w-[36px]"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                            {displayFindings.map((finding) => {
                                const excluded = finding.excluded_from_report ?? finding.excluded ?? false;
                                const cveList: string[] = Array.isArray(finding.cve_ids) && finding.cve_ids.length > 0
                                    ? finding.cve_ids
                                    : [];
                                const cvss = finding.cvss_score;
                                const isOverride = !!finding.severity_override && finding.severity_override !== finding.severity;
                                const displaySeverity = finding.effective_severity || finding.severity;
                                const occCount = finding.occurrence_count ?? 1;

                                return (
                                    <tr
                                        key={finding.id}
                                        onClick={() => onSelectFinding(finding)}
                                        className={`hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer group ${
                                            excluded ? 'opacity-50' : ''
                                        }`}
                                    >
                                        {/* Severity */}
                                        <td className="px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap align-middle">
                                            <div className="flex items-center gap-1">
                                                <FindingSeverityBadge severity={displaySeverity} size="sm" />
                                                {isOverride && (
                                                    <span
                                                        title={`Rule-elevated from ${finding.severity} → ${finding.severity_override}`}
                                                        className="text-[9px] font-bold px-1 py-0.2 rounded bg-[var(--sev-medium-bg)] border border-[var(--sev-medium-border)] text-[var(--sev-medium-text)]"
                                                    >
                                                        ↑
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        {/* Vulnerability Title + inline metadata on compact viewports */}
                                        <td className="px-3 sm:px-3.5 py-2.5 sm:py-3 align-middle min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug break-words">
                                                    {finding.title}
                                                </span>
                                                {hasAIRemediation(finding) && (
                                                    <span
                                                        title="AI remediation briefing available"
                                                        className="inline-flex items-center gap-1 px-1.5 py-0.2 text-[9px] font-bold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] rounded flex-shrink-0"
                                                    >
                                                        <Sparkles size={8} />
                                                        <span>AI Fix</span>
                                                    </span>
                                                )}
                                                {occCount > 1 && (
                                                    <span className="text-[9px] font-mono font-bold text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-1 py-0.2 shrink-0">
                                                        {occCount}×
                                                    </span>
                                                )}
                                            </div>

                                            {/* Responsive subtitle tags (shown on smaller viewports or when columns are hidden) */}
                                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                {/* Tool/Module tag on screens < lg or if module col is hidden */}
                                                <span className={`${columns.module ? 'lg:hidden' : ''} text-[10px] font-medium px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]`}>
                                                    {getToolDisplayName(finding.tool)}
                                                </span>

                                                {/* CVSS tag on screens < md or if cvss col is hidden */}
                                                {cvss != null && (
                                                    <span
                                                        className={`${columns.cvss ? 'md:hidden' : ''} text-[10px] font-mono font-bold px-1.5 py-0.2 rounded`}
                                                        style={{
                                                            color: cvss >= 9 ? 'var(--sev-critical-text)' : cvss >= 7 ? 'var(--sev-high-text)' : cvss >= 4 ? 'var(--sev-medium-text)' : 'var(--sev-low-text)',
                                                            backgroundColor: cvss >= 9 ? 'var(--sev-critical-bg)' : cvss >= 7 ? 'var(--sev-high-bg)' : cvss >= 4 ? 'var(--sev-medium-bg)' : 'var(--sev-low-bg)',
                                                            border: `1px solid ${cvss >= 9 ? 'var(--sev-critical-border)' : cvss >= 7 ? 'var(--sev-high-border)' : cvss >= 4 ? 'var(--sev-medium-border)' : 'var(--sev-low-border)'}`,
                                                        }}
                                                    >
                                                        CVSS {cvss.toFixed(1)}
                                                    </span>
                                                )}

                                                {/* CVE tag on screens < xl or if cve col is hidden */}
                                                {cveList.length > 0 && (
                                                    <span className={`${columns.cve ? 'xl:hidden' : ''} text-[10px] font-mono font-bold px-1.5 py-0.2 rounded text-[var(--sev-info-text)] bg-[var(--sev-info-bg)] border border-[var(--sev-info-border)]`}>
                                                        {cveList[0]}
                                                        {cveList.length > 1 ? ` +${cveList.length - 1}` : ''}
                                                    </span>
                                                )}

                                                {/* Status tag on screens < sm or if status col is hidden */}
                                                <span className={`${columns.status ? 'sm:hidden' : ''} text-[10px] capitalize text-[var(--text-secondary)] font-medium`}>
                                                    • {finding.status}
                                                </span>
                                            </div>
                                        </td>

                                        {/* Tool Column */}
                                        {columns.module && (
                                            <td className="hidden lg:table-cell px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap align-middle">
                                                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                                                    {getToolDisplayName(finding.tool)}
                                                </span>
                                            </td>
                                        )}

                                        {/* CVSS Column */}
                                        {columns.cvss && (
                                            <td className="hidden md:table-cell px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap text-center align-middle">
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
                                        )}

                                        {/* CVE Column */}
                                        {columns.cve && (
                                            <td className="hidden xl:table-cell px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap align-middle">
                                                {cveList.length > 0 ? (
                                                    <a
                                                        href={`https://nvd.nist.gov/vuln/detail/${cveList[0]}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="text-xs font-mono font-bold px-2 py-0.5 rounded-md text-[var(--sev-info-text)] bg-[var(--sev-info-bg)] border border-[var(--sev-info-border)] no-underline hover:opacity-80 transition-opacity inline-block"
                                                    >
                                                        {cveList[0]}
                                                        {cveList.length > 1 ? ` +${cveList.length - 1}` : ''}
                                                    </a>
                                                ) : (
                                                    <span className="text-xs text-[var(--text-muted)] font-mono">—</span>
                                                )}
                                            </td>
                                        )}

                                        {/* Status Column */}
                                        {columns.status && (
                                            <td className="hidden sm:table-cell px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap align-middle">
                                                <FindingStatusBadge status={finding.status} size="sm" />
                                            </td>
                                        )}

                                        {/* Report Exclusion Column */}
                                        {columns.report && (
                                            <td className="px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap text-center align-middle">
                                                <ExclusionToggle finding={finding} onExclusionChange={onExclusionChange} />
                                            </td>
                                        )}

                                        {/* Action Arrow */}
                                        <td className="px-2 sm:px-3 py-2.5 sm:py-3 text-right whitespace-nowrap align-middle">
                                            <span className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition-colors inline-flex items-center">
                                                <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                                            </span>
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
