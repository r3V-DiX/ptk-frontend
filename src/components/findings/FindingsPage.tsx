'use client';
// src/components/findings/FindingsPage.tsx

import { useState, useCallback, useRef, useMemo } from 'react';
import { AlertTriangle, ChevronUp, ChevronDown, CheckSquare, Square, X } from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import { useFindings } from '@/features/findings/hooks/use-findings';
import type { Finding } from '@/lib/types/index';
import type { FindingsSummary } from '@/app/dashboard/findings/page';
import { FindingSeverityBadge } from './FindingSeverityBadge';
import FindingsStatsBar   from './FindingsStatsBar';
import FindingsFiltersBar from './FindingsFiltersBar';
import type { FindingsFilterState, ViewMode } from './FindingsFiltersBar';
import FindingCard        from './FindingCard';
import FindingDetailPanel from './FindingDetailPanel';
import CorrelationPanel   from './CorrelationPanel';

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;

const SEV_COLOR: Record<string, string> = {
    critical: 'var(--sev-critical)',
    high:     'var(--sev-high)',
    medium:   'var(--sev-medium)',
    low:      'var(--sev-low)',
    info:     'var(--sev-info)',
};

// Security domain definitions — order determines display order
const DOMAINS: { key: string; label: string; color: string; tools: string[]; owaspPrefixes: string[] }[] = [
    {
        key:           'transport',
        label:         'Transport Security',
        color:         '#e07b39',
        tools:         ['sslscan', 'httpx'],
        owaspPrefixes: ['A02'],
    },
    {
        key:           'http-hardening',
        label:         'HTTP Hardening',
        color:         '#7c6af7',
        tools:         ['headers'],
        owaspPrefixes: ['A05'],
    },
    {
        key:           'cors-access',
        label:         'Access Control',
        color:         '#e05c7b',
        tools:         ['cors'],
        owaspPrefixes: ['A01'],
    },
    {
        key:           'email',
        label:         'Email Security',
        color:         '#4a9eed',
        tools:         ['dmarc'],
        owaspPrefixes: [],
    },
    {
        key:           'dns',
        label:         'DNS & Infrastructure',
        color:         '#56b68b',
        tools:         ['dns', 'takeover', 'subfinder'],
        owaspPrefixes: [],
    },
    {
        key:           'injection',
        label:         'Injection & Input Validation',
        color:         '#d94f4f',
        tools:         ['dalfox', 'sqlmap', 'xon'],
        owaspPrefixes: ['A03'],
    },
    {
        key:           'auth',
        label:         'Authentication & Session',
        color:         '#f5a623',
        tools:         [],
        owaspPrefixes: ['A07'],
    },
    {
        key:           'vulnerabilities',
        label:         'Known Vulnerabilities',
        color:         '#e05c5c',
        tools:         ['nuclei', 'nikto', 'wpscan'],
        owaspPrefixes: ['A06'],
    },
    {
        key:           'exposure',
        label:         'Information Exposure',
        color:         '#9b8ea8',
        tools:         ['shodan', 'censys', 'abuseipdb', 'virustotal', 'ipinfo', 'waf', 'ffuf', 'whatweb'],
        owaspPrefixes: [],
    },
    {
        key:           'recon',
        label:         'Reconnaissance',
        color:         'var(--text-muted)',
        tools:         ['nmap'],
        owaspPrefixes: [],
    },
];

function getDomainKey(f: Finding): string {
    const tool  = f.tool?.toLowerCase() ?? '';
    const owasp = f.owasp_category ?? '';
    for (const d of DOMAINS) {
        if (d.tools.includes(tool))                                  return d.key;
        if (d.owaspPrefixes.some(p => owasp.startsWith(p)))         return d.key;
    }
    return 'exposure'; // catch-all
}

interface Props {
    initialSummary?: FindingsSummary | null;
}

export default function FindingsPage(_props: Props) {
    const { findings, loading, error, total, updateFinding, patchLocalFinding, applyFilters, clearFilters, totalPages, goToPage, page } = useFindings({ status: 'open' });
    const { success: toastSuccess, error: toastError } = useToast();

    const [selectedFinding,  setSelectedFinding]  = useState<Finding | null>(null);
    const [viewMode,         setViewMode]         = useState<ViewMode>('by-severity');
    const [filters,          setFilters]          = useState<FindingsFilterState>({
        status: 'open', severity: 'all', tool: '', target: '', search: '', owasp: '',
    });
    const [expandedGroups,   setExpandedGroups]   = useState<Set<string>>(new Set(SEV_ORDER));
    const [allExpanded,      setAllExpanded]      = useState(true);
    const [fixFirstExpanded, setFixFirstExpanded] = useState(true);
    const [selectMode,       setSelectMode]       = useState(false);
    const [selectedIds,      setSelectedIds]      = useState<Set<string>>(new Set());
    const [bulkUpdating,     setBulkUpdating]     = useState(false);

    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);


    const applyAllFilters = useCallback((f: FindingsFilterState) => {
        const apiFilters: Parameters<typeof applyFilters>[0] = {};
        if (f.status   !== 'all') apiFilters.status   = f.status;
        if (f.severity !== 'all') apiFilters.severity = f.severity;
        if (f.search.trim())      apiFilters.search   = f.search.trim();
        // tool and owasp are client-side filters only — not sent to API
        Object.keys(apiFilters).length ? applyFilters(apiFilters) : clearFilters();
    }, [applyFilters, clearFilters]);

    const handleFilterChange = useCallback((partial: Partial<FindingsFilterState>) => {
        setFilters(prev => {
            const next = { ...prev, ...partial };
            if (searchDebounce.current) clearTimeout(searchDebounce.current);
            if ('search' in partial) {
                searchDebounce.current = setTimeout(() => applyAllFilters(next), 320);
            } else {
                applyAllFilters(next);
            }
            return next;
        });
    }, [applyAllFilters]);

    const handleStatusChange = useCallback(async (id: string, status: Finding['status']) => {
        const result = await updateFinding(id, { status });
        if (result.success && selectedFinding?.id === id) {
            setSelectedFinding(prev => prev ? { ...prev, status } : null);
        }
        return result;
    }, [updateFinding, selectedFinding]);

    const handleCardClick = useCallback((f: Finding) => {
        if (selectMode) {
            setSelectedIds(prev => {
                const next = new Set(prev);
                next.has(f.id) ? next.delete(f.id) : next.add(f.id);
                return next;
            });
        } else {
            setSelectedFinding(f);
        }
    }, [selectMode]);

    const handleBulkUpdate = useCallback(async (status: Finding['status']) => {
        if (selectedIds.size === 0) return;
        setBulkUpdating(true);
        const ids = Array.from(selectedIds);
        const results = await Promise.allSettled(ids.map(id => updateFinding(id, { status })));
        const failed = results.filter(r => r.status === 'rejected').length;
        const done   = ids.length - failed;
        if (failed === 0) {
            toastSuccess(`${done} finding${done !== 1 ? 's' : ''} marked as ${status.replace('_', ' ')}`);
        } else {
            toastError(`${done} updated, ${failed} failed`);
        }
        setSelectedIds(new Set());
        setSelectMode(false);
        setBulkUpdating(false);
    }, [selectedIds, updateFinding, toastSuccess, toastError]);

    const exitSelectMode = useCallback(() => {
        setSelectMode(false);
        setSelectedIds(new Set());
    }, []);

    const handleToggleExpand = () => {
        if (allExpanded) {
            setExpandedGroups(new Set());
        } else {
            const keys = groupedFindings.map(g => g.key);
            setExpandedGroups(new Set(keys));
        }
        setAllExpanded(!allExpanded);
    };

    const handleToggleGroup = (key: string) => {
        setExpandedGroups(prev => {
            const next = new Set(prev);
            next.has(key) ? next.delete(key) : next.add(key);
            return next;
        });
    };

    const handleExclusionChange = useCallback((id: string, excluded: boolean) => {
        patchLocalFinding(id, { excluded });
    }, [patchLocalFinding]);

    // Client-side filtering on top of API results
    const filteredFindings = useMemo(() => {
        let res = findings;
        if (filters.target) {
            res = res.filter(f => (f.scan_info?.target || f.target || '') === filters.target);
        }
        if (filters.tool) {
            res = res.filter(f => f.tool === filters.tool);
        }
        if (filters.owasp) {
            res = res.filter(f => f.owasp_category === filters.owasp);
        }
        return res;
    }, [findings, filters.target, filters.tool, filters.owasp]);

    const handleSelectAll = useCallback(() => {
        setSelectedIds(prev =>
            prev.size === filteredFindings.length
                ? new Set()
                : new Set(filteredFindings.map(f => f.id))
        );
    }, [filteredFindings]);

    // Group findings
    const groupedFindings = useMemo(() => {
        if (viewMode === 'by-severity') {
            return SEV_ORDER
                .map(sev => ({
                    key:      sev,
                    label:    sev.charAt(0).toUpperCase() + sev.slice(1),
                    color:    SEV_COLOR[sev],
                    findings: filteredFindings.filter(f => f.severity?.toLowerCase() === sev),
                }))
                .filter(g => g.findings.length > 0);
        }
        if (viewMode === 'by-domain') {
            return DOMAINS
                .map(d => ({
                    key:      d.key,
                    label:    d.label,
                    color:    d.color,
                    findings: filteredFindings.filter(f => getDomainKey(f) === d.key),
                }))
                .filter(g => g.findings.length > 0);
        }
        if (viewMode === 'by-target') {
            const targets = Array.from(new Set(filteredFindings.map(f => f.scan_info?.target || f.target || '—')));
            return targets.map(t => ({
                key:      t,
                label:    t,
                color:    'var(--text-muted)',
                findings: filteredFindings.filter(f => (f.scan_info?.target || f.target || '—') === t),
            }));
        }
        // by-issue: group by title
        const titles = Array.from(new Set(filteredFindings.map(f => f.title)));
        return titles.map(title => ({
            key:      title,
            label:    title,
            color:    SEV_COLOR[filteredFindings.find(f => f.title === title)?.severity?.toLowerCase() ?? 'info'] ?? 'var(--sev-info)',
            findings: filteredFindings.filter(f => f.title === title),
        }));
    }, [filteredFindings, viewMode]);

    // "Fix These First" — open critical/high findings
    const fixFirst = useMemo(() =>
        filteredFindings
            .filter(f => (f.severity === 'critical' || f.severity === 'high') && f.status === 'open')
            .slice(0, 5),
        [filteredFindings]
    );

    // Critical alert banner
    const critCount = useMemo(() =>
        filteredFindings.filter(f => f.severity === 'critical' && f.status === 'open').length,
        [filteredFindings]
    );
    const highCount = useMemo(() =>
        filteredFindings.filter(f => f.severity === 'high' && f.status === 'open').length,
        [filteredFindings]
    );
    const hasCriticalOpen = (critCount + highCount) > 0;
    const bannerMessage = critCount > 0 && highCount > 0
        ? `${critCount} critical and ${highCount} high findings need immediate attention`
        : critCount > 0
        ? `${critCount} critical finding${critCount !== 1 ? 's' : ''} need immediate attention`
        : `${highCount} high severity finding${highCount !== 1 ? 's' : ''} need immediate attention`;

    const handleExport = () => {
        const rows = filteredFindings.map(f =>
            [f.id, f.severity, f.title, f.status, f.scan_info?.target ?? '', f.tool, f.created_at].join(',')
        );
        const csv     = ['id,severity,title,status,target,tool,created_at', ...rows].join('\n');
        const blob    = new Blob([csv], { type: 'text/csv' });
        const url     = URL.createObjectURL(blob);
        const a       = document.createElement('a');
        a.href        = url;
        a.download    = 'findings.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div style={{
            height:         'calc(100vh - 52px)',
            display:        'flex',
            flexDirection:  'column',
            overflow:       'hidden',
            backgroundColor: 'var(--bg-primary)',
        }}>
            {/* Stats bar + select mode toggle */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                    <FindingsStatsBar
                        findings={filteredFindings}
                        total={total}
                        onExport={handleExport}
                    />
                </div>
                <button
                    onClick={() => { setSelectMode(v => !v); setSelectedIds(new Set()); }}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        padding: '6px 12px', marginRight: 16, flexShrink: 0,
                        fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${selectMode ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                        color: selectMode ? 'var(--accent-primary)' : 'var(--text-muted)',
                        background: selectMode ? 'var(--accent-primary-muted)' : 'transparent',
                        cursor: 'pointer', transition: 'all 0.12s',
                    }}
                >
                    {selectMode ? <CheckSquare size={13} /> : <Square size={13} />}
                    {selectMode ? 'Cancel' : 'Select'}
                </button>
            </div>

            {/* Bulk action toolbar */}
            {selectMode && selectedIds.size > 0 && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 24px', flexShrink: 0,
                    backgroundColor: 'var(--bg-elevated)',
                    borderBottom: '1px solid var(--border-default)',
                }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', marginRight: 4 }}>
                        {selectedIds.size} selected
                    </span>
                    <button onClick={handleSelectAll} style={{ fontSize: 12, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', padding: '4px 8px' }}>
                        {selectedIds.size === filteredFindings.length ? 'Deselect all' : 'Select all'}
                    </button>
                    <div style={{ width: 1, height: 16, backgroundColor: 'var(--border-default)', flexShrink: 0 }} />
                    {(['fixed', 'accepted_risk', 'false_positive', 'open'] as Finding['status'][]).map(s => (
                        <button
                            key={s}
                            disabled={bulkUpdating}
                            onClick={() => handleBulkUpdate(s)}
                            style={{
                                fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)',
                                padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-default)',
                                background: 'transparent', color: 'var(--text-secondary)',
                                cursor: bulkUpdating ? 'wait' : 'pointer', opacity: bulkUpdating ? 0.5 : 1,
                                transition: 'all 0.12s',
                            }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
                        >
                            Mark {s.replace('_', ' ')}
                        </button>
                    ))}
                    <button onClick={exitSelectMode} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* Critical alert banner */}
            {hasCriticalOpen && (
                <div style={{
                    display:         'flex',
                    alignItems:      'center',
                    justifyContent:  'space-between',
                    gap:             12,
                    padding:         '10px 24px',
                    backgroundColor: 'color-mix(in srgb, var(--sev-critical) 10%, transparent)',
                    borderBottom:    '1px solid var(--sev-critical)',
                    flexShrink:      0,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <AlertTriangle size={16} color="var(--sev-critical)" />
                        <span style={{ fontSize: 14, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                            {bannerMessage}
                        </span>
                    </div>
                    <button
                        onClick={() => handleFilterChange({ status: 'open' })}
                        style={{
                            height:          28,
                            padding:         '0 12px',
                            borderRadius:    'var(--radius-sm)',
                            backgroundColor: 'var(--sev-critical)',
                            color:           'var(--text-inverse)',
                            border:          'none',
                            fontSize:        12,
                            fontWeight:      500,
                            fontFamily:      'var(--font-sans)',
                            cursor:          'pointer',
                            flexShrink:      0,
                        }}
                    >
                        View High Priority →
                    </button>
                </div>
            )}

            {/* Filters bar */}
            <FindingsFiltersBar
                filters={filters}
                onFilterChange={handleFilterChange}
                viewMode={viewMode}
                onViewMode={setViewMode}
                allExpanded={allExpanded}
                onToggleExpand={handleToggleExpand}
                findings={filteredFindings}
                totalPages={totalPages}
                currentPage={page}
                onPageChange={goToPage}
            />

            {/* Main content */}
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

                {/* Findings list */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {/* Cross-target correlation analysis */}
                    <CorrelationPanel />

                    {error && (
                        <div style={{
                            padding:         '10px 14px',
                            backgroundColor: 'var(--danger-dim)',
                            border:          '1px solid var(--danger-border)',
                            color:           'var(--danger)',
                            borderRadius:    'var(--radius-sm)',
                            fontSize:        12,
                            fontFamily:      'var(--font-sans)',
                        }}>
                            {error}
                        </div>
                    )}

                    {/* Fix These First strip */}
                    {fixFirst.length > 0 && filters.status !== 'fixed' && (
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: fixFirstExpanded ? 10 : 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', fontFamily: 'var(--font-sans)' }}>
                                        ▲ FIX THESE FIRST
                                    </span>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                        — ranked by severity
                                    </span>
                                </div>
                                <button
                                    onClick={() => setFixFirstExpanded(v => !v)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: 0 }}
                                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}
                                >
                                    {fixFirstExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </button>
                            </div>
                            {fixFirstExpanded && <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
                                {fixFirst.map((f, i) => {
                                    const sev   = f.severity?.toLowerCase() ?? 'info';
                                    const color = SEV_COLOR[sev] ?? 'var(--sev-info)';
                                    return (
                                        <div key={f.id} style={{
                                            width:           240,
                                            flexShrink:      0,
                                            backgroundColor: 'var(--bg-card)',
                                            border:          '1px solid var(--border-default)',
                                            borderTop:       `3px solid ${color}`,
                                            borderRadius:    'var(--radius-md)',
                                            padding:         '14px 16px',
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                                                <span style={{ fontSize: 10, fontWeight: 600, color, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>
                                                    #{i + 1} {f.severity.toUpperCase()}
                                                </span>
                                            </div>
                                            <p style={{
                                                fontSize:     14,
                                                fontWeight:   600,
                                                color:        'var(--text-primary)',
                                                fontFamily:   'var(--font-sans)',
                                                margin:       '0 0 4px',
                                                overflow:     'hidden',
                                                display:      '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                                lineHeight:   1.4,
                                            }}>
                                                {f.title}
                                            </p>
                                            <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: '0 0 8px' }}>
                                                {f.scan_info?.target || f.target || '—'}
                                            </p>
                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button
                                                    onClick={() => handleStatusChange(f.id, 'fixed')}
                                                    style={{
                                                        flex:            1,
                                                        height:          26,
                                                        borderRadius:    'var(--radius-sm)',
                                                        backgroundColor: 'var(--accent-primary)',
                                                        color:           'var(--text-inverse)',
                                                        border:          'none',
                                                        fontSize:        11,
                                                        fontWeight:      500,
                                                        fontFamily:      'var(--font-sans)',
                                                        cursor:          'pointer',
                                                    }}
                                                >
                                                    ✓ Fix
                                                </button>
                                                <button
                                                    onClick={() => setSelectedFinding(f)}
                                                    style={{
                                                        flex:         1,
                                                        height:       26,
                                                        borderRadius: 'var(--radius-sm)',
                                                        border:       '1px solid var(--border-default)',
                                                        background:   'transparent',
                                                        color:        'var(--text-secondary)',
                                                        fontSize:     11,
                                                        fontFamily:   'var(--font-sans)',
                                                        cursor:       'pointer',
                                                    }}
                                                >
                                                    Details →
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>}
                        </div>
                    )}

                    {/* Loading skeleton */}
                    {loading && filteredFindings.length === 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {[1, 2, 3, 4].map(i => (
                                <div key={i} className="skeleton" style={{ height: 80, borderRadius: 'var(--radius-md)' }} />
                            ))}
                        </div>
                    )}

                    {/* Empty state */}
                    {!loading && filteredFindings.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            <p style={{ fontSize: 14 }}>No findings match your filters.</p>
                            <button
                                onClick={() => handleFilterChange({ status: 'all', severity: 'all', tool: '', target: '', search: '', owasp: '' })}
                                style={{
                                    marginTop:    12,
                                    padding:      '6px 16px',
                                    borderRadius: 'var(--radius-sm)',
                                    border:       '1px solid var(--border-default)',
                                    background:   'transparent',
                                    color:        'var(--accent-primary)',
                                    fontSize:     13,
                                    fontFamily:   'var(--font-sans)',
                                    cursor:       'pointer',
                                }}
                            >
                                Clear all filters
                            </button>
                        </div>
                    )}

                    {/* Grouped findings */}
                    {groupedFindings.map(group => (
                        <div key={group.key}>
                            {/* Group header */}
                            <button
                                onClick={() => handleToggleGroup(group.key)}
                                style={{
                                    width:           '100%',
                                    display:         'flex',
                                    alignItems:      'center',
                                    gap:             10,
                                    backgroundColor: 'var(--bg-secondary)',
                                    borderRadius:    'var(--radius-sm)',
                                    padding:         '8px 14px',
                                    cursor:          'pointer',
                                    border:          'none',
                                    borderLeft:      viewMode === 'by-domain' ? `3px solid ${group.color}` : 'none',
                                    marginBottom:    expandedGroups.has(group.key) ? 8 : 0,
                                }}
                            >
                                {viewMode === 'by-severity' ? (
                                    <FindingSeverityBadge severity={group.key} size="sm" />
                                ) : (
                                    <span style={{
                                        fontSize:      11,
                                        fontWeight:    600,
                                        color:         group.color,
                                        fontFamily:    'var(--font-sans)',
                                        letterSpacing: '0.05em',
                                        textTransform: 'uppercase',
                                    }}>
                                        {group.label.length > 40 ? group.label.slice(0, 40) + '…' : group.label}
                                    </span>
                                )}
                                <span style={{
                                    width:           18,
                                    height:          18,
                                    borderRadius:    '50%',
                                    backgroundColor: 'var(--bg-hover)',
                                    fontSize:        11,
                                    fontWeight:      600,
                                    color:           'var(--text-primary)',
                                    display:         'flex',
                                    alignItems:      'center',
                                    justifyContent:  'center',
                                    fontFamily:      'var(--font-sans)',
                                }}>
                                    {group.findings.length}
                                </span>
                                {/* Severity mini-pills for domain view */}
                                {viewMode === 'by-domain' && (
                                    <div style={{ display: 'flex', gap: 4 }}>
                                        {(['critical','high','medium','low'] as const).map(s => {
                                            const cnt = group.findings.filter(f => f.severity?.toLowerCase() === s).length;
                                            if (!cnt) return null;
                                            return (
                                                <span key={s} style={{
                                                    fontSize: 10, fontWeight: 600, padding: '1px 6px',
                                                    borderRadius: 3, fontFamily: 'var(--font-sans)',
                                                    color: SEV_COLOR[s], border: `1px solid ${SEV_COLOR[s]}`,
                                                    opacity: 0.8,
                                                }}>
                                                    {cnt} {s}
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                                <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
                                    {expandedGroups.has(group.key) ? '▲' : '▼'}
                                </span>
                            </button>

                            {/* Cards */}
                            {expandedGroups.has(group.key) && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {group.findings.map(f => (
                                        <FindingCard
                                            key={f.id}
                                            finding={f}
                                            selected={selectMode ? selectedIds.has(f.id) : selectedFinding?.id === f.id}
                                            onSelect={() => handleCardClick(f)}
                                            onFix={() => handleStatusChange(f.id, 'fixed')}
                                            onAccept={() => handleStatusChange(f.id, 'accepted_risk')}
                                            onDetails={() => { if (!selectMode) setSelectedFinding(f); }}
                                            onExclusionChange={handleExclusionChange}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Detail panel */}
                {selectedFinding && (
                    <FindingDetailPanel
                        finding={selectedFinding}
                        onClose={() => setSelectedFinding(null)}
                        onStatusChange={handleStatusChange}
                    />
                )}
            </div>
        </div>
    );
}
