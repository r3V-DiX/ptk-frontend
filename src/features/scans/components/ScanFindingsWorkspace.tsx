'use client';
// src/features/scans/components/ScanFindingsWorkspace.tsx

import React, { useState, useMemo, useCallback } from 'react';
import {
    Search,
    Download,
    RotateCcw,
    Layers,
    ShieldAlert,
    X,
    Filter,
} from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';
import ScanPriorityGroup from './ScanPriorityGroup';
import ScanFindingCard from './ScanFindingCard';

export type GroupMode = 'priority' | 'severity' | 'table';

interface Props {
    scanId: string;
    target: string;
    findings: Finding[];
    filteredFindings?: Finding[];
    findingsLoading?: boolean;
    findingsError?: string;
    severityFilter: string;
    currentStatus: string;
    toolStatuses?: Record<string, string> | null;
    tools?: string[];
    onClearFilter: () => void;
    onSeverityFilter: (sev: string) => void;
    onRefresh: () => void;
    onSelectFinding: (finding: Finding) => void;
    onExclusionChange?: (findingId: string, excluded: boolean) => void;
}

export default function ScanFindingsWorkspace({
    scanId,
    target,
    findings,
    findingsLoading = false,
    findingsError,
    severityFilter,
    onClearFilter,
    onRefresh,
    onSelectFinding,
}: Props) {
    const [searchQuery, setSearchQuery] = useState('');
    const [groupMode, setGroupMode] = useState<GroupMode>('priority');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [moduleFilter, setModuleFilter] = useState<string>('all');
    const [owaspFilter, setOwaspFilter] = useState<string>('all');
    const [showFilters, setShowFilters] = useState(false);

    // Available modules/tools
    const availableModules = useMemo(() => {
        const set = new Set<string>();
        findings.forEach(f => {
            if (f.tool) set.add(f.tool);
        });
        return Array.from(set);
    }, [findings]);

    // Available OWASP categories
    const availableOwasp = useMemo(() => {
        const set = new Set<string>();
        findings.forEach(f => {
            if (f.owasp_category) set.add(f.owasp_category);
        });
        return Array.from(set);
    }, [findings]);

    // Filter findings
    const displayFindings = useMemo(() => {
        let list = findings;

        // Severity filter
        if (severityFilter && severityFilter !== 'all') {
            list = list.filter(f => (f.effective_severity || f.severity || '').toLowerCase() === severityFilter.toLowerCase());
        }

        // Status filter
        if (statusFilter !== 'all') {
            list = list.filter(f => (f.status || 'open').toLowerCase() === statusFilter.toLowerCase());
        }

        // Module filter
        if (moduleFilter !== 'all') {
            list = list.filter(f => f.tool === moduleFilter);
        }

        // OWASP filter
        if (owaspFilter !== 'all') {
            list = list.filter(f => (f.owasp_category || '').includes(owaspFilter));
        }

        // Search query
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            list = list.filter(f => {
                const titleMatch = f.title?.toLowerCase().includes(q);
                const toolMatch = f.tool?.toLowerCase().includes(q) || getToolDisplayName(f.tool).toLowerCase().includes(q);
                const cveMatch = Array.isArray(f.cve_ids) && f.cve_ids.some(c => c.toLowerCase().includes(q));
                const owaspMatch = f.owasp_category?.toLowerCase().includes(q);
                const descMatch = f.description?.toLowerCase().includes(q);
                return titleMatch || toolMatch || cveMatch || owaspMatch || descMatch;
            });
        }

        return list;
    }, [findings, severityFilter, statusFilter, moduleFilter, owaspFilter, searchQuery]);

    const [pageSize, setPageSize] = useState<number>(50);

    // Paginated findings for high volume safety
    const pagedFindings = useMemo(() => {
        if (pageSize === 0 || displayFindings.length <= pageSize) return displayFindings;
        return displayFindings.slice(0, pageSize);
    }, [displayFindings, pageSize]);

    // Partition into Priority Groups
    const priorityGroups = useMemo(() => {
        const fixnow: Finding[] = [];
        const plan: Finding[] = [];
        const monitor: Finding[] = [];

        pagedFindings.forEach(f => {
            const s = (f.effective_severity || f.severity || '').toLowerCase();
            if (s === 'critical' || s === 'high') {
                fixnow.push(f);
            } else if (s === 'medium') {
                plan.push(f);
            } else {
                monitor.push(f);
            }
        });

        return { fixnow, plan, monitor };
    }, [pagedFindings]);

    // Partition into Severity Groups
    const severityGroups = useMemo(() => {
        const groups: Record<string, Finding[]> = {
            critical: [],
            high: [],
            medium: [],
            low: [],
            info: [],
        };
        pagedFindings.forEach(f => {
            const s = (f.effective_severity || f.severity || 'info').toLowerCase();
            if (groups[s]) groups[s].push(f);
            else groups.info.push(f);
        });
        return groups;
    }, [pagedFindings]);

    // Export CSV with sanitized filename
    const handleExportCsv = useCallback(() => {
        if (displayFindings.length === 0) return;
        const headers = ['Title', 'Severity', 'Status', 'Module', 'CVSS', 'CVE', 'OWASP'];
        const escapeCsv = (str: string | number | undefined | null) => {
            if (str == null) return '""';
            const s = String(str).replace(/"/g, '""');
            return `"${s}"`;
        };
        const rows = displayFindings.map(f => [
            escapeCsv(f.title),
            escapeCsv(f.effective_severity || f.severity),
            escapeCsv(f.status),
            escapeCsv(getToolDisplayName(f.tool)),
            escapeCsv(f.cvss_score ?? '–'),
            escapeCsv(Array.isArray(f.cve_ids) ? f.cve_ids.join('; ') : '–'),
            escapeCsv(f.owasp_category ?? '–'),
        ]);
        const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const safeTarget = (target || 'scan').replace(/[^a-zA-Z0-9.-]/g, '_');
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `findings-${safeTarget}-${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [displayFindings, target]);

    const activeFilterCount = (severityFilter !== 'all' ? 1 : 0) +
        (statusFilter !== 'all' ? 1 : 0) +
        (moduleFilter !== 'all' ? 1 : 0) +
        (owaspFilter !== 'all' ? 1 : 0) +
        (searchQuery ? 1 : 0);

    return (
        <div className="flex flex-col gap-5">
            {/* ── Search & Controls Toolbar ─────────────────────────────── */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-lg">
                    <Search
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search findings, CVEs, OWASP, modules..."
                        className="w-full h-10 pl-9 pr-9 text-xs sm:text-sm bg-[var(--bg-card)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary)]/15 rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none transition-all shadow-2xs"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                {/* Toolbar action buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                    {/* Group Mode Switcher */}
                    <button
                        type="button"
                        onClick={() => {
                            if (groupMode === 'priority') setGroupMode('severity');
                            else if (groupMode === 'severity') setGroupMode('priority');
                        }}
                        className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
                        title="Toggle Grouping Mode"
                    >
                        <Layers size={14} className="text-[var(--accent-primary)]" />
                        <span>Group: {groupMode === 'priority' ? 'Priority' : 'Severity'}</span>
                    </button>

                    {/* Filter Toggle Button */}
                    <button
                        type="button"
                        onClick={() => setShowFilters(!showFilters)}
                        className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-semibold shadow-2xs transition-all cursor-pointer active:scale-[0.98] ${
                            showFilters || activeFilterCount > 0
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] font-bold'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                    >
                        <Filter size={14} />
                        <span>Filters</span>
                        {activeFilterCount > 0 && (
                            <span className="size-4 rounded-full bg-[var(--accent-primary)] text-white text-[10px] flex items-center justify-center font-mono font-bold ml-0.5">
                                {activeFilterCount}
                            </span>
                        )}
                    </button>

                    {/* Refresh */}
                    <button
                        type="button"
                        onClick={onRefresh}
                        className="size-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0 active:scale-[0.98]"
                        title="Refresh findings"
                    >
                        <RotateCcw size={14} className={findingsLoading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {/* ── Expandable Filter Bar ───────────────────────────────── */}
            {showFilters && (
                <div className="p-3 sm:p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-150">
                    {/* Status Dropdown */}
                    <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-[var(--text-muted)] font-medium">Status:</span>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                        >
                            <option value="all">All Statuses</option>
                            <option value="open">Open</option>
                            <option value="fixed">Fixed / Verified</option>
                            <option value="accepted_risk">Accepted Risk</option>
                            <option value="false_positive">False Positive</option>
                        </select>
                    </div>

                    {/* Module / Tool Dropdown */}
                    {availableModules.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-[var(--text-muted)] font-medium">Module:</span>
                            <select
                                value={moduleFilter}
                                onChange={(e) => setModuleFilter(e.target.value)}
                                className="bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                            >
                                <option value="all">All Modules</option>
                                {availableModules.map(m => (
                                    <option key={m} value={m}>{getToolDisplayName(m)}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* OWASP Dropdown */}
                    {availableOwasp.length > 0 && (
                        <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-[var(--text-muted)] font-medium">OWASP:</span>
                            <select
                                value={owaspFilter}
                                onChange={(e) => setOwaspFilter(e.target.value)}
                                className="bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                            >
                                <option value="all">All Categories</option>
                                {availableOwasp.map(o => (
                                    <option key={o} value={o}>{o}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Reset all filters */}
                    {activeFilterCount > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery('');
                                setStatusFilter('all');
                                setModuleFilter('all');
                                setOwaspFilter('all');
                                onClearFilter();
                            }}
                            className="text-xs text-[var(--accent-primary)] hover:underline font-semibold ml-auto"
                        >
                            Reset filters
                        </button>
                    )}
                </div>
            )}

            {/* ── Findings Error State ───────────────────────────────── */}
            {findingsError && (
                <div className="p-4 rounded-xl bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] text-xs text-[var(--sev-critical-text)] flex items-center justify-between">
                    <span>{findingsError}</span>
                    <button type="button" onClick={onRefresh} className="font-bold underline ml-2 cursor-pointer">
                        Retry
                    </button>
                </div>
            )}

            {/* ── Empty State ────────────────────────────────────────── */}
            {displayFindings.length === 0 && !findingsLoading && (
                <div className="p-12 text-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] flex flex-col items-center justify-center gap-3">
                    <div className="size-12 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)]">
                        <ShieldAlert size={24} />
                    </div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                        {findings.length === 0 ? 'No vulnerabilities detected' : 'No matching findings'}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] max-w-sm">
                        {findings.length === 0
                            ? 'All security and compliance checks passed cleanly.'
                            : 'No findings match your current search and filter criteria.'}
                    </p>
                    {activeFilterCount > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery('');
                                setStatusFilter('all');
                                setModuleFilter('all');
                                setOwaspFilter('all');
                                onClearFilter();
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                        >
                            Clear all filters
                        </button>
                    )}
                </div>
            )}

            {/* ── Priority Grouped View ──────────────────────────────── */}
            {displayFindings.length > 0 && groupMode === 'priority' && (
                <div className="flex flex-col gap-6">
                    <ScanPriorityGroup
                        groupId="fixnow"
                        findings={priorityGroups.fixnow}
                        onSelectFinding={onSelectFinding}
                    />
                    <ScanPriorityGroup
                        groupId="plan"
                        findings={priorityGroups.plan}
                        onSelectFinding={onSelectFinding}
                    />
                    <ScanPriorityGroup
                        groupId="monitor"
                        findings={priorityGroups.monitor}
                        onSelectFinding={onSelectFinding}
                    />
                </div>
            )}

            {/* ── Severity Grouped View ──────────────────────────────── */}
            {displayFindings.length > 0 && groupMode === 'severity' && (
                <div className="flex flex-col gap-6">
                    {(['critical', 'high', 'medium', 'low', 'info'] as const).map(sev => {
                        const items = severityGroups[sev];
                        if (items.length === 0) return null;
                        return (
                            <div key={sev} className="flex flex-col gap-3">
                                <div className="flex items-center justify-between gap-3 pt-2 pb-1 px-1">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                            className="size-2 rounded-full shrink-0"
                                            style={{
                                                backgroundColor:
                                                    sev === 'critical' ? 'var(--sev-critical, #dc2626)' :
                                                    sev === 'high' ? 'var(--sev-high, #ea580c)' :
                                                    sev === 'medium' ? 'var(--sev-medium, #d97706)' :
                                                    sev === 'low' ? 'var(--sev-low, #2563eb)' : 'var(--sev-info, #6b7280)',
                                            }}
                                        />
                                        <span className="text-sm font-bold capitalize text-[var(--text-primary)] tracking-tight">
                                            {sev} Severity
                                        </span>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                                            {items.length} {items.length === 1 ? (sev === 'info' ? 'notice' : 'issue') : (sev === 'info' ? 'notices' : 'issues')}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-2.5">
                                    {items.map(f => (
                                        <ScanFindingCard
                                            key={f.id}
                                            finding={f}
                                            onSelectFinding={onSelectFinding}
                                        />
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Footer ─────────────────────────────────────────────── */}
            {displayFindings.length > 0 && (
                <div className="flex items-center justify-between pt-3 pb-1 text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)] flex-wrap gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span>
                            Showing <b className="text-[var(--text-primary)] font-mono">{pagedFindings.length}</b> of{' '}
                            <b className="text-[var(--text-primary)] font-mono">{displayFindings.length}</b> {displayFindings.length !== findings.length ? `(filtered from ${findings.length})` : ''} findings
                        </span>
                        <span className="text-[var(--border-strong)] hidden sm:inline">·</span>
                        <span className="font-mono text-[11px] text-[var(--text-faint)]">
                            {target} · scan #{scanId.slice(0, 8)}
                        </span>
                    </div>

                    {/* Show count selector */}
                    {displayFindings.length > 25 && (
                        <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-[var(--text-muted)]">Show:</span>
                            {[25, 50, 100, 0].map(sz => (
                                <button
                                    key={sz}
                                    type="button"
                                    onClick={() => setPageSize(sz)}
                                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                                        pageSize === sz
                                            ? 'bg-[var(--accent-primary)] text-white'
                                            : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                                    }`}
                                >
                                    {sz === 0 ? 'All' : sz}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
