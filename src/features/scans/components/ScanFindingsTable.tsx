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
    ChevronLeft,
    ChevronRight,
    X,
    Check,
    Filter,
    FilterX,
    ChevronDown,
    ShieldCheck,
    Download,
} from 'lucide-react';
import FindingSeverityBadge from '@/components/findings/FindingSeverityBadge';
import FindingStatusBadge   from '@/components/findings/FindingStatusBadge';
import { type Finding } from '@/features/findings/services/findings.service';
import { toggleFindingExclusion } from '@/features/scans/services/scans.service';
import { deriveExecutionSummary, coverageZeroFindingsText } from '@/lib/utils/execution-coverage';
import { getToolDisplayName } from '@/lib/config/tools';
import { SEV_ORDER, SEVERITY_CONFIG, type SevKey } from '@/lib/utils/severity';

const OWASP_TAB_ITEMS = [
    { id: 'all', label: 'All OWASP', short: 'All OWASP' },
    { id: 'A01', label: 'A01 Broken Access Control', short: 'A01 Access' },
    { id: 'A02', label: 'A02 Cryptographic Failures', short: 'A02 Crypto' },
    { id: 'A03', label: 'A03 Injection', short: 'A03 Injection' },
    { id: 'A04', label: 'A04 Insecure Design', short: 'A04 Design' },
    { id: 'A05', label: 'A05 Security Misconfiguration', short: 'A05 Misconfig' },
    { id: 'A06', label: 'A06 Vulnerable Components', short: 'A06 Outdated' },
    { id: 'A07', label: 'A07 Auth Failures', short: 'A07 Auth' },
    { id: 'A08', label: 'A08 Integrity Failures', short: 'A08 Integrity' },
    { id: 'A09', label: 'A09 Logging Failures', short: 'A09 Logging' },
    { id: 'A10', label: 'A10 SSRF', short: 'A10 SSRF' },
] as const;

function hasAIRemediation(f: Finding): boolean {
    const raw = f.ai_remediation as Record<string, unknown> | null;
    if (raw && !raw.__error__) {
        if (typeof raw.text === 'string' && raw.text.trim()) return true;
        if (Array.isArray(raw.steps) && raw.steps.length > 0) return true;
        if (typeof raw.what_it_means === 'string' && raw.what_it_means.trim()) return true;
    }
    return false;
}

interface ColumnVisibility {
    owasp: boolean;
    module: boolean;
    cvss: boolean;
    cve: boolean;
    status: boolean;
    report: boolean;
}

const DEFAULT_COLUMNS: ColumnVisibility = {
    owasp: true,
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
    onSeverityFilter?: (sev: string) => void;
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
    filteredFindings: _initialFilteredFindings,
    findingsLoading,
    findingsError,
    severityFilter,
    currentStatus,
    toolStatuses,
    tools,
    onClearFilter,
    onSeverityFilter,
    onRefresh,
    onSelectFinding,
    onExclusionChange,
    isFullWidth = false,
    onToggleFullWidth,
}: Props) {
    // Search and filters state
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'fixed' | 'accepted_risk' | 'false_positive'>('all');
    const [toolFilter, setToolFilter] = useState<string>('all');
    const [owaspFilter, setOwaspFilter] = useState<string>('all');
    const [reportFilter, setReportFilter] = useState<'all' | 'included' | 'excluded'>('all');
    const [aiFixOnly, setAiFixOnly] = useState(false);
    const [hasCveOnly, setHasCveOnly] = useState(false);
    const [cvssMinFilter, setCvssMinFilter] = useState<'all' | '9.0' | '7.0' | '4.0'>('all');
    const [showFilters, setShowFilters] = useState(true);

    // Columns state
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

    // Available tools derived from findings + tools prop
    const availableTools = useMemo(() => {
        const counts: Record<string, number> = {};
        findings.forEach(f => {
            if (f.tool) {
                counts[f.tool] = (counts[f.tool] || 0) + 1;
            }
        });
        if (tools) {
            tools.forEach(t => {
                if (!(t in counts)) counts[t] = 0;
            });
        }
        return Object.entries(counts).sort((a, b) => b[1] - a[1]);
    }, [findings, tools]);

    // Severity counts
    const severityCounts = useMemo(() => {
        const c: Record<string, number> = { all: findings.length, critical: 0, high: 0, medium: 0, low: 0, info: 0 };
        findings.forEach(f => {
            const sev = (f.effective_severity || f.severity)?.toLowerCase();
            if (sev && sev in c) {
                c[sev] = (c[sev] || 0) + 1;
            }
        });
        return c;
    }, [findings]);

    // OWASP Top 10 counts
    const owaspCounts = useMemo(() => {
        const counts: Record<string, number> = { all: findings.length };
        findings.forEach(f => {
            const cat = (f.owasp_category || '').toUpperCase();
            if (cat) {
                for (const item of OWASP_TAB_ITEMS) {
                    if (item.id !== 'all' && cat.includes(item.id)) {
                        counts[item.id] = (counts[item.id] || 0) + 1;
                    }
                }
            }
        });
        return counts;
    }, [findings]);

    // AI Fix and CVE counts
    const aiFixCount = useMemo(() => findings.filter(hasAIRemediation).length, [findings]);
    const cveCount = useMemo(() => findings.filter(f => Array.isArray(f.cve_ids) && f.cve_ids.length > 0).length, [findings]);

    // Multi-dimensional filtering logic
    const displayFindings = useMemo(() => {
        let list = findings;

        // 1. Severity filter
        if (severityFilter && severityFilter !== 'all') {
            list = list.filter(f => (f.effective_severity || f.severity)?.toLowerCase() === severityFilter.toLowerCase());
        }

        // 2. Status filter
        if (statusFilter !== 'all') {
            list = list.filter(f => (f.status || 'open').toLowerCase() === statusFilter.toLowerCase());
        }

        // 3. Module / Tool filter
        if (toolFilter !== 'all') {
            list = list.filter(f => f.tool === toolFilter);
        }

        // 4. OWASP Category filter
        if (owaspFilter !== 'all') {
            list = list.filter(f => {
                const cat = (f.owasp_category || '').toUpperCase();
                return cat.includes(owaspFilter.toUpperCase());
            });
        }

        // 5. Report Inclusion filter
        if (reportFilter !== 'all') {
            if (reportFilter === 'included') {
                list = list.filter(f => !(f.excluded_from_report ?? f.excluded ?? false));
            } else if (reportFilter === 'excluded') {
                list = list.filter(f => !!(f.excluded_from_report ?? f.excluded ?? false));
            }
        }

        // 6. AI Fix filter
        if (aiFixOnly) {
            list = list.filter(f => hasAIRemediation(f));
        }

        // 7. Has CVE filter
        if (hasCveOnly) {
            list = list.filter(f => Array.isArray(f.cve_ids) && f.cve_ids.length > 0);
        }

        // 8. CVSS Score Threshold
        if (cvssMinFilter !== 'all') {
            const min = parseFloat(cvssMinFilter);
            list = list.filter(f => f.cvss_score != null && f.cvss_score >= min);
        }

        // 9. Search query
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            list = list.filter((f) => {
                const titleMatch = f.title?.toLowerCase().includes(q);
                const toolMatch = f.tool?.toLowerCase().includes(q) || getToolDisplayName(f.tool).toLowerCase().includes(q);
                const cveMatch = Array.isArray(f.cve_ids) && f.cve_ids.some((c) => c.toLowerCase().includes(q));
                const statusMatch = f.status?.toLowerCase().includes(q);
                const sevMatch = (f.effective_severity || f.severity)?.toLowerCase().includes(q);
                const descMatch = f.description?.toLowerCase().includes(q);
                const cvssMatch = f.cvss_score != null && f.cvss_score.toString().includes(q);
                const owaspMatch = f.owasp_category?.toLowerCase().includes(q);
                return titleMatch || toolMatch || cveMatch || statusMatch || sevMatch || descMatch || cvssMatch || owaspMatch;
            });
        }

        // 10. Canonical Severity Order sorting (Critical -> High -> Medium -> Low -> Info)
        const SEV_RANK: Record<string, number> = {
            critical: 0,
            high: 1,
            medium: 2,
            low: 3,
            info: 4,
        };

        return [...list].sort((a, b) => {
            const sevA = (a.effective_severity || a.severity || 'info').toLowerCase();
            const sevB = (b.effective_severity || b.severity || 'info').toLowerCase();
            const rankA = SEV_RANK[sevA] ?? 4;
            const rankB = SEV_RANK[sevB] ?? 4;
            if (rankA !== rankB) {
                return rankA - rankB;
            }
            const cvssA = a.cvss_score != null ? a.cvss_score : -1;
            const cvssB = b.cvss_score != null ? b.cvss_score : -1;
            if (cvssA !== cvssB) {
                return cvssB - cvssA;
            }
            return (a.title || '').localeCompare(b.title || '');
        });
    }, [findings, severityFilter, statusFilter, toolFilter, owaspFilter, reportFilter, aiFixOnly, hasCveOnly, cvssMinFilter, searchQuery]);

    // Active filters count
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (severityFilter && severityFilter !== 'all') count++;
        if (statusFilter !== 'all') count++;
        if (toolFilter !== 'all') count++;
        if (owaspFilter !== 'all') count++;
        if (reportFilter !== 'all') count++;
        if (aiFixOnly) count++;
        if (hasCveOnly) count++;
        if (cvssMinFilter !== 'all') count++;
        if (searchQuery.trim()) count++;
        return count;
    }, [severityFilter, statusFilter, toolFilter, owaspFilter, reportFilter, aiFixOnly, hasCveOnly, cvssMinFilter, searchQuery]);

    // Client-side pagination state for high-volume finding scalability
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [pageSize, setPageSize] = useState<number>(50);

    useEffect(() => {
        setCurrentPage(1);
    }, [displayFindings.length, severityFilter, statusFilter, toolFilter, owaspFilter, reportFilter, searchQuery]);

    const totalPages = useMemo(() => {
        if (pageSize === 0) return 1;
        return Math.max(1, Math.ceil(displayFindings.length / pageSize));
    }, [displayFindings.length, pageSize]);

    const paginatedFindings = useMemo(() => {
        if (pageSize === 0) return displayFindings;
        const start = (currentPage - 1) * pageSize;
        return displayFindings.slice(start, start + pageSize);
    }, [displayFindings, currentPage, pageSize]);

    const handleClearAllFilters = () => {
        setSearchQuery('');
        setStatusFilter('all');
        setToolFilter('all');
        setOwaspFilter('all');
        setReportFilter('all');
        setAiFixOnly(false);
        setHasCveOnly(false);
        setCvssMinFilter('all');
        onClearFilter();
    };

    const handleSeveritySelect = (sev: string) => {
        if (onSeverityFilter) {
            onSeverityFilter(sev);
        } else if (sev === 'all') {
            onClearFilter();
        }
    };

    const handleExportCsv = useCallback(() => {
        if (displayFindings.length === 0) return;
        const headers = ['Title', 'Severity', 'Status', 'Tool', 'CVSS', 'CVE', 'OWASP'];
        const escapeCsv = (str: string | number | undefined | null) => {
            if (str == null) return '""';
            const s = String(str).replace(/"/g, '""');
            return `"${s}"`;
        };
        const rows = displayFindings.map(f => [
            escapeCsv(f.title),
            escapeCsv(f.effective_severity || f.severity),
            escapeCsv(f.status),
            escapeCsv(f.tool),
            escapeCsv(f.cvss_score),
            escapeCsv(Array.isArray(f.cve_ids) ? f.cve_ids.join('; ') : ''),
            escapeCsv(f.owasp_category || ''),
        ].join(','));

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `findings_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, [displayFindings]);

    const excludedCount = findings.filter(f => f.excluded).length;

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            {/* ── Top Header Toolbar ─────────────────────────────────── */}
            <div className="p-3.5 sm:p-4 border-b border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                        Findings &amp; Vulnerabilities
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)]">
                        {!findingsLoading && (
                            activeFilterCount > 0
                                ? `${displayFindings.length}/${findings.length}`
                                : `${findings.length}`
                        )}
                    </span>
                    {activeFilterCount > 0 && (
                        <button
                            type="button"
                            onClick={handleClearAllFilters}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--sev-high-text)] hover:underline cursor-pointer bg-transparent border-none ml-1"
                        >
                            <FilterX size={12} />
                            <span>Reset filters</span>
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

                    {/* Filter Toggle Button */}
                    <button
                        type="button"
                        onClick={() => setShowFilters(prev => !prev)}
                        className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                            showFilters || activeFilterCount > 0
                                ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)]'
                                : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Toggle filters panel"
                    >
                        <Filter size={13} />
                        <span className="hidden sm:inline">Filters</span>
                        {activeFilterCount > 0 && (
                            <span className="size-4 rounded-full bg-[var(--accent-primary)] text-white font-mono text-[9px] font-bold flex items-center justify-center">
                                {activeFilterCount}
                            </span>
                        )}
                    </button>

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
                                    { key: 'owasp'  as const, label: 'OWASP Category' },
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

                    {/* Export CSV button */}
                    {displayFindings.length > 0 && (
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                            title={`Export ${displayFindings.length} findings as CSV`}
                        >
                            <Download size={13} />
                            <span className="hidden sm:inline">Export CSV</span>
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

            {/* ── Interactive Filter Panel ───────────────────────────── */}
            {showFilters && (
                <div className="p-3 sm:p-3.5 bg-[var(--bg-elevated)] border-b border-[var(--border-default)] flex flex-col gap-2.5">
                    {/* Compact Filter Controls Row */}
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* OWASP Dropdown Filter */}
                        <div className="relative">
                            <select
                                value={owaspFilter}
                                onChange={e => setOwaspFilter(e.target.value)}
                                className={`h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold cursor-pointer border appearance-none outline-none transition-colors ${
                                    owaspFilter !== 'all'
                                        ? 'bg-[#f59e0b]/15 border-[#f59e0b]/40 text-[#f59e0b]'
                                        : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                {OWASP_TAB_ITEMS.map(item => (
                                    <option key={item.id} value={item.id}>
                                        OWASP: {item.label} ({owaspCounts[item.id] ?? 0})
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        </div>

                        {/* Status Filter */}
                        <div className="relative">
                            <select
                                value={statusFilter}
                                onChange={e => setStatusFilter(e.target.value as any)}
                                className={`h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold cursor-pointer border appearance-none outline-none transition-colors ${
                                    statusFilter !== 'all'
                                        ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)]'
                                        : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                <option value="all">Status: All</option>
                                <option value="open">Status: Open</option>
                                <option value="fixed">Status: Fixed</option>
                                <option value="accepted_risk">Status: Accepted Risk</option>
                                <option value="false_positive">Status: False Positive</option>
                            </select>
                            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        </div>

                        {/* Module / Tool Filter */}
                        {availableTools.length > 0 && (
                            <div className="relative">
                                <select
                                    value={toolFilter}
                                    onChange={e => setToolFilter(e.target.value)}
                                    className={`h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold cursor-pointer border appearance-none outline-none transition-colors ${
                                        toolFilter !== 'all'
                                            ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)]'
                                            : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    <option value="all">Module: All ({findings.length})</option>
                                    {availableTools.map(([t, cnt]) => (
                                        <option key={t} value={t}>
                                            {getToolDisplayName(t)} ({cnt})
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                            </div>
                        )}

                        {/* Report Filter */}
                        <div className="relative">
                            <select
                                value={reportFilter}
                                onChange={e => setReportFilter(e.target.value as any)}
                                className={`h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold cursor-pointer border appearance-none outline-none transition-colors ${
                                    reportFilter !== 'all'
                                        ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)]'
                                        : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                <option value="all">Report: All</option>
                                <option value="included">In Report ({findings.length - excludedCount})</option>
                                <option value="excluded">Excluded ({excludedCount})</option>
                            </select>
                            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        </div>

                        {/* CVSS Minimum Filter */}
                        <div className="relative">
                            <select
                                value={cvssMinFilter}
                                onChange={e => setCvssMinFilter(e.target.value as any)}
                                className={`h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold cursor-pointer border appearance-none outline-none transition-colors ${
                                    cvssMinFilter !== 'all'
                                        ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)]'
                                        : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                <option value="all">CVSS: Any</option>
                                <option value="9.0">CVSS ≥ 9.0 (Critical)</option>
                                <option value="7.0">CVSS ≥ 7.0 (High+)</option>
                                <option value="4.0">CVSS ≥ 4.0 (Medium+)</option>
                            </select>
                            <ChevronDown size={11} className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        </div>

                        {/* AI Fix Quick Toggle */}
                        {aiFixCount > 0 && (
                            <button
                                type="button"
                                onClick={() => setAiFixOnly(prev => !prev)}
                                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                                    aiFixOnly
                                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                                        : 'bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                <Sparkles size={12} />
                                <span>AI Fix</span>
                                <span className={`text-[10px] font-mono px-1 rounded ${aiFixOnly ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
                                    {aiFixCount}
                                </span>
                            </button>
                        )}

                        {/* CVE Quick Toggle */}
                        {cveCount > 0 && (
                            <button
                                type="button"
                                onClick={() => setHasCveOnly(prev => !prev)}
                                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                                    hasCveOnly
                                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                                        : 'bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                }`}
                            >
                                <span>Has CVE</span>
                                <span className={`text-[10px] font-mono px-1 rounded ${hasCveOnly ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
                                    {cveCount}
                                </span>
                            </button>
                        )}
                    </div>

                    {/* Active Filter Chips Bar */}
                    {activeFilterCount > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-[var(--border-subtle)] text-xs">
                            <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                                Active:
                            </span>

                            {searchQuery && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                                    Search: &quot;{searchQuery}&quot;
                                    <button type="button" onClick={() => setSearchQuery('')} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {severityFilter && severityFilter !== 'all' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] capitalize">
                                    Sev: {severityFilter}
                                    <button type="button" onClick={() => handleSeveritySelect('all')} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {statusFilter !== 'all' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] capitalize">
                                    Status: {statusFilter.replace('_', ' ')}
                                    <button type="button" onClick={() => setStatusFilter('all')} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {toolFilter !== 'all' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                                    Module: {getToolDisplayName(toolFilter)}
                                    <button type="button" onClick={() => setToolFilter('all')} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {reportFilter !== 'all' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] capitalize">
                                    Report: {reportFilter}
                                    <button type="button" onClick={() => setReportFilter('all')} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {cvssMinFilter !== 'all' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                                    CVSS ≥ {cvssMinFilter}
                                    <button type="button" onClick={() => setCvssMinFilter('all')} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {aiFixOnly && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                                    AI Fix
                                    <button type="button" onClick={() => setAiFixOnly(false)} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            {hasCveOnly && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                                    Has CVE
                                    <button type="button" onClick={() => setHasCveOnly(false)} className="hover:opacity-75 cursor-pointer bg-transparent border-none p-0">
                                        <X size={10} />
                                    </button>
                                </span>
                            )}

                            <button
                                type="button"
                                onClick={handleClearAllFilters}
                                className="text-[11px] font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none ml-auto p-0"
                            >
                                Clear all
                            </button>
                        </div>
                    )}
                </div>
            )}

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
                    {activeFilterCount > 0 ? (
                        <div>
                            <p className="text-sm font-semibold text-[var(--text-muted)] m-0">
                                No findings match the active filters
                            </p>
                            <button
                                type="button"
                                onClick={handleClearAllFilters}
                                className="mt-2 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                            >
                                Reset all filters
                            </button>
                        </div>
                    ) : currentStatus === 'completed' ? (() => {
                        const summary = deriveExecutionSummary(currentStatus, toolStatuses, tools ?? []);
                        const txt = coverageZeroFindingsText(summary);
                        const isCleanPass = summary.coverage === 'complete';
                        return (
                            <div className="flex flex-col items-center justify-center gap-3 py-6 max-w-md mx-auto">
                                <div className={`size-12 rounded-2xl flex items-center justify-center shadow-xs ${
                                    isCleanPass
                                        ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/25'
                                        : summary.coverage === 'no_success'
                                        ? 'bg-[var(--status-error-bg)] text-[var(--danger)] border border-[var(--danger-border)]'
                                        : 'bg-[var(--warning-dim)] text-[var(--status-warning)] border border-[var(--warning-border)]'
                                }`}>
                                    <ShieldCheck size={26} strokeWidth={2.2} />
                                </div>
                                <div className="text-center">
                                    <p className={`text-base font-bold m-0 ${
                                        summary.coverage === 'no_success'
                                            ? 'text-[var(--sev-high-text)]'
                                            : summary.coverage === 'partial'
                                            ? 'text-[var(--status-warning)]'
                                            : 'text-[var(--text-primary)]'
                                    }`}>
                                        {isCleanPass ? 'Clean Assessment · Zero Findings Detected' : txt.primary}
                                    </p>
                                    <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed m-0">
                                        {isCleanPass
                                            ? `All ${tools?.length ?? 0} configured security assessment modules completed execution without discovering exploitable vulnerabilities or policy violations.`
                                            : txt.secondary}
                                    </p>
                                </div>
                                {isCleanPass && tools && tools.length > 0 && (
                                    <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                                        {tools.map((t) => (
                                            <span
                                                key={t}
                                                className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                                            >
                                                <span className="size-1.5 rounded-full bg-emerald-500 inline-block" />
                                                {getToolDisplayName(t)}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })() : (
                        <p className="text-sm text-[var(--text-muted)] font-semibold m-0">
                            Findings will appear when scan modules complete
                        </p>
                    )}
                </div>
            ) : (
                <div className="w-full overflow-x-auto scrollbar-thin">
                    <table className="w-full text-left border-collapse table-auto min-w-[700px] lg:min-w-full">
                        <thead>
                            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                <th className="px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap w-[90px]">
                                    SEVERITY
                                </th>
                                <th className="px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                                    VULNERABILITY
                                </th>
                                {columns.owasp && (
                                    <th className="hidden lg:table-cell px-3 sm:px-3.5 py-2.5 text-[10px] sm:text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap w-[130px]">
                                        OWASP
                                    </th>
                                )}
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
                            {paginatedFindings.map((finding) => {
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

                                                {/* OWASP Category Badge (shown inline on smaller viewports or when owasp col is hidden) */}
                                                {finding.owasp_category && (
                                                    <span
                                                        title={`OWASP Category: ${finding.owasp_category}`}
                                                        className={`${columns.owasp ? 'lg:hidden' : ''} text-[10px] font-mono font-bold px-1.5 py-0.2 rounded text-[#f59e0b] bg-[#f59e0b]/10 border border-[#f59e0b]/30 shrink-0`}
                                                    >
                                                        {finding.owasp_category.split(':')[0]}
                                                    </span>
                                                )}

                                                {/* Status tag on screens < sm or if status col is hidden */}
                                                <span className={`${columns.status ? 'sm:hidden' : ''} text-[10px] capitalize text-[var(--text-secondary)] font-medium`}>
                                                    • {finding.status}
                                                </span>
                                            </div>
                                        </td>

                                        {/* OWASP Column */}
                                        {columns.owasp && (
                                            <td className="hidden lg:table-cell px-3 sm:px-3.5 py-2.5 sm:py-3 whitespace-nowrap align-middle">
                                                {finding.owasp_category ? (
                                                    <span
                                                        title={`OWASP Category: ${finding.owasp_category}`}
                                                        className="text-xs font-mono font-bold px-2 py-0.5 rounded-md text-[#f59e0b] bg-[#f59e0b]/10 border border-[#f59e0b]/30 inline-flex items-center gap-1 max-w-[150px] truncate"
                                                    >
                                                        <ShieldCheck size={11} className="shrink-0" />
                                                        <span className="truncate">
                                                            {finding.owasp_category.split(':')[0]}
                                                        </span>
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-[var(--text-muted)] font-mono">—</span>
                                                )}
                                            </td>
                                        )}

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

                    {/* Pagination Controls Footer */}
                    {displayFindings.length > 0 && (
                        <div className="p-3 bg-[var(--bg-card)] border-t border-[var(--border-default)] flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-[var(--text-secondary)] font-medium">
                            <div>
                                Showing <span className="font-bold text-[var(--text-primary)]">{pageSize > 0 ? (currentPage - 1) * pageSize + 1 : 1}</span> to <span className="font-bold text-[var(--text-primary)]">{pageSize > 0 ? Math.min(currentPage * pageSize, displayFindings.length) : displayFindings.length}</span> of <span className="font-bold text-[var(--text-primary)]">{displayFindings.length}</span> findings
                            </div>

                            <div className="flex items-center gap-3">
                                {/* Page size selector */}
                                <div className="flex items-center gap-1">
                                    <span className="text-[11px] text-[var(--text-muted)]">Show:</span>
                                    {[25, 50, 100, 0].map((size) => (
                                        <button
                                            key={size}
                                            type="button"
                                            onClick={() => { setPageSize(size); setCurrentPage(1); }}
                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                                                pageSize === size
                                                    ? 'bg-[var(--accent-primary)] text-white font-bold'
                                                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                                            }`}
                                        >
                                            {size === 0 ? 'All' : size}
                                        </button>
                                    ))}
                                </div>

                                {/* Page navigation buttons */}
                                {pageSize > 0 && totalPages > 1 && (
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            disabled={currentPage === 1}
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            className="p-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                                            title="Previous page"
                                        >
                                            <ChevronLeft size={13} />
                                        </button>
                                        <span className="px-2 font-mono text-[11px] font-bold">
                                            {currentPage} / {totalPages}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={currentPage === totalPages}
                                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                            className="p-1 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                                            title="Next page"
                                        >
                                            <ChevronRight size={13} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
