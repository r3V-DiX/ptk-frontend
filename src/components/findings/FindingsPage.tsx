'use client';
// src/components/findings/FindingsPage.tsx

import { useState, useCallback, useRef, useMemo } from 'react';
import { Search, X, ChevronDown, Shield, ChevronLeft, ChevronRight as ChevRight } from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import { useFindings } from '@/features/findings/hooks/use-findings';
import type { Finding } from '@/lib/types/index';
import { SEV_ORDER, SEV_CFG } from './findings-shared';
import type { SevKey } from './findings-shared';
import FindingsAttackHeader from './FindingsAttackHeader';
import FindingsGroupHeader from './FindingsGroupHeader';
import FindingsTableRow from './FindingsTableRow';
import FindingDrawer from './FindingDrawer';

type StatusTab      = 'all' | 'open' | 'fixed' | 'accepted_risk' | 'false_positive';
type SeverityFilter = 'all' | SevKey;

const STATUS_TABS: { key: StatusTab; label: string }[] = [
    { key: 'all',            label: 'All'            },
    { key: 'open',           label: 'Open'           },
    { key: 'fixed',          label: 'Fixed'          },
    { key: 'accepted_risk',  label: 'Accepted Risk'  },
    { key: 'false_positive', label: 'False Positive' },
];

const TABLE_COLS    = '20px 1fr 130px 80px 90px 80px 60px';
const TABLE_HEADERS = ['', 'TITLE', 'TARGET', 'TOOL', 'SEVERITY', 'STATUS', 'CVSS'];

export default function FindingsPage() {
    const { findings, loading, total, totalPages, page, goToPage, updateFinding, applyFilters, clearFilters } = useFindings({ status: 'open' });
    const { error: toastError } = useToast();

    const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
    const [activeTab,       setActiveTab]       = useState<StatusTab>('open');
    const [severity,        setSeverity]        = useState<SeverityFilter>('all');
    const [toolFilter,      setToolFilter]      = useState('');
    const [targetFilter,    setTargetFilter]    = useState('');
    const [search,          setSearch]          = useState('');
    const [filtersOpen,     setFiltersOpen]     = useState(false);
    // Critical and High start expanded; persist across navigation via sessionStorage
    const [expandedGroups,  setExpandedGroups]  = useState<Record<string, boolean>>(() => {
        try {
            const saved = sessionStorage.getItem('findings_expanded_groups');
            if (saved) return JSON.parse(saved);
        } catch { /* ignore */ }
        return { critical: true, high: true, medium: false, low: false, info: false };
    });

    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

    const tools   = useMemo(() => Array.from(new Set(findings.map(f => f.tool).filter(Boolean))), [findings]);
    const targets = useMemo(() => Array.from(new Set(findings.map(f => f.scan_info?.target || f.target || '').filter(Boolean))), [findings]);

    const pushFilters = useCallback((tab: StatusTab, sev: SeverityFilter, s: string) => {
        const f: Parameters<typeof applyFilters>[0] = {};
        if (tab !== 'all') f.status   = tab;
        if (sev !== 'all') f.severity = sev;
        if (s.trim())      f.search   = s.trim();
        Object.keys(f).length ? applyFilters(f) : clearFilters();
    }, [applyFilters, clearFilters]);

    const handleTabChange      = (tab: StatusTab)      => { setActiveTab(tab); pushFilters(tab, severity, search); };
    const handleSeverityChange = (sev: SeverityFilter) => { setSeverity(sev); pushFilters(activeTab, sev, search); };

    const handleSearch = useCallback((val: string) => {
        setSearch(val);
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        searchDebounce.current = setTimeout(() => pushFilters(activeTab, severity, val), 300);
    }, [activeTab, severity, pushFilters]);

    const handleStatusChange = useCallback(async (id: string, status: Finding['status']) => {
        const result = await updateFinding(id, { status });
        if (!result.success) toastError(result.error || 'Failed to update');
        if (result.success && selectedFinding?.id === id)
            setSelectedFinding(prev => prev ? { ...prev, status } : null);
        return result;
    }, [updateFinding, selectedFinding, toastError]);

    const displayFindings = useMemo(() => {
        let res = findings;
        if (toolFilter)   res = res.filter(f => f.tool === toolFilter);
        if (targetFilter) res = res.filter(f => (f.scan_info?.target || f.target || '') === targetFilter);
        return res;
    }, [findings, toolFilter, targetFilter]);

    // Group by severity in canonical order
    const grouped = useMemo(() => {
        return SEV_ORDER.map(sev => ({
            sev,
            items: displayFindings.filter(f => (f.severity ?? 'info').toLowerCase() === sev),
        })).filter(g => g.items.length > 0);
    }, [displayFindings]);

    const tabCounts = useMemo(() => {
        const c: Record<StatusTab, number> = { all: 0, open: 0, fixed: 0, accepted_risk: 0, false_positive: 0 };
        findings.forEach(f => { c.all++; const s = f.status as StatusTab; if (s in c) c[s]++; });
        return c;
    }, [findings]);

    const hasActiveFilters = severity !== 'all' || toolFilter !== '' || targetFilter !== '' || search.trim() !== '';

    const handleExport = () => {
        const rows = displayFindings.map(f =>
            [f.id, f.severity, f.title, f.status, f.scan_info?.target ?? '', f.tool, f.created_at].join(',')
        );
        const csv  = ['id,severity,title,status,target,tool,created_at', ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href = url; a.download = 'findings.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    const clearAll = () => { setSeverity('all'); setToolFilter(''); setTargetFilter(''); setSearch(''); clearFilters(); setActiveTab('all'); };

    const toggleGroup = (sev: string) => setExpandedGroups(prev => {
        const next = { ...prev, [sev]: !prev[sev] };
        try { sessionStorage.setItem('findings_expanded_groups', JSON.stringify(next)); } catch { /* ignore */ }
        return next;
    });

    const selectStyle = (active: boolean): React.CSSProperties => ({
        height:        28,
        padding:       '0 28px 0 10px',
        borderRadius:  'var(--radius-sm)',
        border:        active ? '1px solid var(--accent-primary)' : '1px solid var(--border-default)',
        background:    'var(--bg-elevated)',
        color:         active ? 'var(--accent-primary-text)' : 'var(--text-secondary)',
        fontSize:      12,
        fontFamily:    'var(--font-sans)',
        cursor:        'pointer',
        outline:       'none',
        appearance:    'none' as const,
    });

    return (
        <div style={{ height: 'calc(100vh - 52px)', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-primary)', fontFamily: 'var(--font-sans)', margin: 'calc(-1 * var(--page-padding-x))' }}>

            {/* ── SECTION A — Attack surface header ── */}
            <FindingsAttackHeader
                findings={displayFindings}
                total={total}
                filtersOpen={filtersOpen}
                onToggleFilters={() => setFiltersOpen(v => !v)}
                onExport={handleExport}
            />

            {/* ── SECTION B — Status tabs ── */}
            <div style={{ height: 40, display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)', flexShrink: 0, padding: '0 24px', gap: 4, overflowX: 'auto' }}>
                {STATUS_TABS.map(t => {
                    const isActive = activeTab === t.key;
                    const count    = tabCounts[t.key];
                    return (
                        <button key={t.key} onClick={() => handleTabChange(t.key)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 40, padding: '0 14px', fontSize: 12, fontWeight: 500, color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)', background: 'none', border: 'none', borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'color var(--transition-fast)', flexShrink: 0 }}>
                            {t.label}
                            {count > 0 && (
                                <span style={{ fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 'var(--radius-pill)', backgroundColor: isActive ? 'var(--accent-subtle)' : 'var(--bg-elevated)', color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                                    {count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* ── SECTION B2 — Collapsible filter bar ── */}
            {filtersOpen && (
                <div style={{ padding: '8px 24px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)', flexShrink: 0, overflowX: 'auto' }}>
                    {/* Severity */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                        <select value={severity} onChange={e => handleSeverityChange(e.target.value as SeverityFilter)} style={selectStyle(severity !== 'all')}>
                            <option value="all">All severities</option>
                            {SEV_ORDER.map(s => <option key={s} value={s}>{SEV_CFG[s].label}</option>)}
                        </select>
                        <ChevronDown size={11} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                    </div>
                    {/* Tool */}
                    {tools.length > 0 && (
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                            <select value={toolFilter} onChange={e => setToolFilter(e.target.value)} style={selectStyle(!!toolFilter)}>
                                <option value="">All tools</option>
                                {tools.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <ChevronDown size={11} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                        </div>
                    )}
                    {/* Target */}
                    {targets.length > 0 && (
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                            <select value={targetFilter} onChange={e => setTargetFilter(e.target.value)} style={{ ...selectStyle(!!targetFilter), maxWidth: 160 }}>
                                <option value="">All targets</option>
                                {targets.map(t => <option key={t} value={t}>{t.length > 28 ? t.slice(0, 28) + '…' : t}</option>)}
                            </select>
                            <ChevronDown size={11} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                        </div>
                    )}
                    {/* Search */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                        <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                        <input type="text" placeholder="Search findings..." value={search} onChange={e => handleSearch(e.target.value)} className="findings-search-input"
                            style={{ width: 220, height: 28, paddingLeft: 28, paddingRight: search ? 28 : 10, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: 12, fontFamily: 'var(--font-sans)', outline: 'none' }}
                        />
                        {search && <button onClick={() => handleSearch('')} style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 0 }}><X size={12} /></button>}
                    </div>
                    {hasActiveFilters && (
                        <button onClick={clearAll} style={{ height: 28, padding: '0 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--accent-primary)', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>
                            Clear
                        </button>
                    )}
                    <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)', flexShrink: 0, whiteSpace: 'nowrap' }}>
                        {displayFindings.length} findings
                    </span>
                </div>
            )}

            {/* ── SECTION C — Table ── */}
            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-primary)' }}>

                {/* Sticky column header */}
                <div style={{ display: 'grid', gridTemplateColumns: TABLE_COLS, padding: '0 24px', height: 36, alignItems: 'center', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)', position: 'sticky', top: 0, zIndex: 10, gap: 10 }}>
                    {TABLE_HEADERS.map((col, i) => (
                        <span key={i} style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: i === TABLE_HEADERS.length - 1 ? 'right' : 'left' }}>
                            {col}
                        </span>
                    ))}
                </div>

                {/* Loading skeletons */}
                {loading && displayFindings.length === 0 && Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} style={{ display: 'grid', gridTemplateColumns: TABLE_COLS, padding: '0 24px', height: 40, alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', gap: 10 }}>
                        <div className="ptk-skeleton" style={{ width: 7, height: 7, borderRadius: '50%' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div className="ptk-skeleton" style={{ height: 11, width: '60%', borderRadius: 3 }} />
                            <div className="ptk-skeleton" style={{ height: 9, width: '30%', borderRadius: 3 }} />
                        </div>
                        {[110, 65, 55, 55, 35].map((w, j) => <div key={j} className="ptk-skeleton" style={{ height: 10, width: w, borderRadius: 3 }} />)}
                    </div>
                ))}

                {/* Empty state */}
                {!loading && displayFindings.length === 0 && (
                    findings.length === 0 && !hasActiveFilters ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: 10, textAlign: 'center' }}>
                            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 300 }}>
                                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', letterSpacing: '-0.01em' }}>No findings yet</p>
                                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1.6 }}>
                                    Run a scan on a target to start discovering security issues.
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                                <a href="/dashboard/targets" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}>
                                    Manage targets
                                </a>
                                <a href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}>
                                    Run a scan
                                </a>
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', gap: 8 }}>
                            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                            </div>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>No findings match your filters</p>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-sans)' }}>Try adjusting your search or filters</p>
                            {hasActiveFilters && (
                                <button onClick={clearAll} style={{ marginTop: 6, padding: '6px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--accent-primary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                                    Clear all filters
                                </button>
                            )}
                        </div>
                    )
                )}

                {/* Severity groups */}
                {grouped.map(({ sev, items }) => (
                    <div key={sev}>
                        <FindingsGroupHeader
                            severity={sev as SevKey}
                            count={items.length}
                            totalCount={displayFindings.length}
                            expanded={!!expandedGroups[sev]}
                            onToggle={() => toggleGroup(sev)}
                        />
                        {expandedGroups[sev] && items.map(f => (
                            <FindingsTableRow
                                key={f.id}
                                finding={f}
                                isSelected={selectedFinding?.id === f.id}
                                cols={TABLE_COLS}
                                onClick={() => setSelectedFinding(f)}
                            />
                        ))}
                    </div>
                ))}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 24px', borderTop: '1px solid var(--border-subtle)' }}>
                        <button
                            disabled={page === 0}
                            onClick={() => goToPage(page - 1)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 30, padding: '0 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: page === 0 ? 'var(--text-muted)' : 'var(--text-secondary)', fontSize: 12, cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}
                        >
                            <ChevronLeft size={13} /> Prev
                        </button>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Page {page + 1} of {totalPages}
                        </span>
                        <button
                            disabled={page >= totalPages - 1}
                            onClick={() => goToPage(page + 1)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 30, padding: '0 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: page >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-secondary)', fontSize: 12, cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}
                        >
                            Next <ChevRight size={13} />
                        </button>
                    </div>
                )}
            </div>

            {/* ── Drawer ── */}
            {selectedFinding && (
                <FindingDrawer
                    finding={selectedFinding}
                    onClose={() => setSelectedFinding(null)}
                    onStatusChange={handleStatusChange}
                />
            )}

            <style>{`
                .findings-ghost-btn:hover { color: var(--text-primary) !important; border-color: var(--border-strong) !important; }
                .findings-search-input:focus { border-color: var(--accent-primary) !important; outline: none !important; }
                .findings-row:hover { background: var(--bg-elevated) !important; }
                .findings-row:hover .findings-row-accent { opacity: 1 !important; }
                .findings-row--active:hover { background: var(--accent-subtle) !important; }
            `}</style>
        </div>
    );
}
