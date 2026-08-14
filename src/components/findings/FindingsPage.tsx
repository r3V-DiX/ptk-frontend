'use client';
// src/components/findings/FindingsPage.tsx
// Investigation Workspace — 3-panel layout: List | Investigation | AI Analyst

import { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { CaretLeft as ChevronLeft, CaretRight as ChevRight, Shield, WarningCircle as AlertCircle } from '@phosphor-icons/react';
import { useToast } from '@/contexts/toast-context';
import { useFindings } from '@/features/findings/hooks/use-findings';
import { ptkClient } from '@/lib/api/client';
import type { Finding } from '@/lib/types/index';
import { SEV_ORDER } from './findings-shared';
import type { SevKey } from './findings-shared';
import FindingsStatsBar from './FindingsStatsBar';
import FindingsFiltersBar from './FindingsFiltersBar';
import type { StatusTab, SeverityFilter } from './FindingsFiltersBar';
import FindingsGroupHeader from './FindingsGroupHeader';
import FindingsTableRow from './FindingsTableRow';
import FindingInvestigation from './FindingInvestigation';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { PersonalEmptyState } from '@/components/shell/PersonalEmptyState';

const LIST_COLS     = '20px 1fr 120px 70px 90px 72px 58px';
const LIST_HEADERS: { label: string; cls?: string }[] = [
    { label: '' },
    { label: 'TITLE' },
    { label: 'TARGET',   cls: 'ftbl-col-target' },
    { label: 'TOOL',     cls: 'ftbl-col-tool'   },
    { label: 'SEVERITY' },
    { label: 'STATUS',   cls: 'ftbl-col-status' },
    { label: 'CVSS',     cls: 'ftbl-col-cvss'   },
];

export default function FindingsPage() {
    const router       = useRouter();
    const pathname     = usePathname();
    const searchParams = useSearchParams();
    const { error: toastError } = useToast();
    const { isPersonal } = usePersonalContext();

    // ── URL → initial state ──────────────────────────────────────────────────
    const initTab    = (searchParams.get('status')   ?? 'open') as StatusTab;
    const initSev    = (searchParams.get('severity') ?? 'all')  as SeverityFilter;
    const initTool   = searchParams.get('tool')    ?? '';
    const initTarget = searchParams.get('target')  ?? '';
    const initSearch = searchParams.get('search')  ?? '';
    const initScanId = searchParams.get('scan_id') ?? '';

    const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
    const [activeTab,       setActiveTab]       = useState<StatusTab>(initTab);
    const [severity,        setSeverity]        = useState<SeverityFilter>(initSev);
    const [toolFilter,      setToolFilter]      = useState(initTool);
    const [targetFilter,    setTargetFilter]    = useState(initTarget);
    const [search,          setSearch]          = useState(initSearch);
    const [filtersOpen,     setFiltersOpen]     = useState(false);
    const [allTools,        setAllTools]        = useState<string[]>([]);
    const [allTargets,      setAllTargets]      = useState<string[]>([]);

    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

    const initFilters: Record<string, string> = {};
    if (initTab !== 'all') initFilters.status   = initTab;
    if (initSev !== 'all') initFilters.severity = initSev;
    if (initTool)          initFilters.tool     = initTool;
    if (initTarget)        initFilters.target   = initTarget;
    if (initSearch)        initFilters.search   = initSearch;
    if (initScanId)        initFilters.scan_id  = initScanId;

    const { findings, loading, error: findingsError, total, totalPages, page, goToPage, updateFinding, patchLocalFinding, applyFilters, clearFilters, fetchFindings } =
        useFindings(Object.keys(initFilters).length ? initFilters : { status: 'open' });

    useEffect(() => {
        ptkClient.get('/api/v1/findings/summary').then(res => {
            const d = res.data as any;
            if (d?.top_targets) setAllTargets(d.top_targets.map((t: any) => t.target));
        }).catch(() => {});
        ptkClient.get('/api/v1/findings/tools').then(res => {
            if (Array.isArray(res.data)) setAllTools(res.data as string[]);
        }).catch(() => {});
    }, []);

    // ── URL sync ─────────────────────────────────────────────────────────────
    const syncURL = useCallback((tab: StatusTab, sev: SeverityFilter, s: string, tool: string, tgt: string) => {
        const p = new URLSearchParams();
        if (tab !== 'all') p.set('status',   tab);
        if (sev !== 'all') p.set('severity', sev);
        if (s.trim())      p.set('search',   s.trim());
        if (tool)          p.set('tool',     tool);
        if (tgt)           p.set('target',   tgt);
        const qs = p.toString();
        router.replace(`${pathname}${qs ? '?' + qs : ''}`, { scroll: false });
    }, [router, pathname]);

    const pushFilters = useCallback((tab: StatusTab, sev: SeverityFilter, s: string, tool: string, tgt: string) => {
        const f: Record<string, string> = {};
        if (tab !== 'all') f.status   = tab;
        if (sev !== 'all') f.severity = sev;
        if (s.trim())      f.search   = s.trim();
        if (tool)          f.tool     = tool;
        if (tgt)           f.target   = tgt;
        Object.keys(f).length ? applyFilters(f) : clearFilters();
        syncURL(tab, sev, s, tool, tgt);
    }, [applyFilters, clearFilters, syncURL]);

    const handleTabChange      = (tab: StatusTab)      => { setActiveTab(tab); pushFilters(tab, severity, search, toolFilter, targetFilter); };
    const handleSeverityChange = (sev: SeverityFilter) => { setSeverity(sev); pushFilters(activeTab, sev, search, toolFilter, targetFilter); };
    const handleToolChange     = (tool: string)        => { setToolFilter(tool); pushFilters(activeTab, severity, search, tool, targetFilter); };
    const handleTargetChange   = (tgt: string)         => { setTargetFilter(tgt); pushFilters(activeTab, severity, search, toolFilter, tgt); };

    const handleSearch = useCallback((val: string) => {
        setSearch(val);
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        searchDebounce.current = setTimeout(() => pushFilters(activeTab, severity, val, toolFilter, targetFilter), 300);
    }, [activeTab, severity, toolFilter, targetFilter, pushFilters]);

    const handleStatusChange = useCallback(async (id: string, status: Finding['status']) => {
        const result = await updateFinding(id, { status });
        if (!result.success) toastError(result.error || 'Failed to update');
        if (result.success && selectedFinding?.id === id)
            setSelectedFinding(prev => prev ? { ...prev, status } : null);
        return result;
    }, [updateFinding, selectedFinding, toastError]);

    const handleFindingUpdate = useCallback((updated: Finding) => {
        patchLocalFinding(updated.id, updated);
        setSelectedFinding(prev => prev?.id === updated.id ? updated : prev);
    }, [patchLocalFinding]);

    const hasActiveFilters = severity !== 'all' || toolFilter !== '' || targetFilter !== '' || search.trim() !== '';

    const clearAll = () => {
        setSeverity('all'); setToolFilter(''); setTargetFilter('');
        setSearch(''); setActiveTab('all'); clearFilters();
        router.replace(pathname, { scroll: false });
    };

    const handleExport = () => {
        const rows = findings.map(f =>
            [f.id, f.severity, f.title, f.status, f.scan_info?.target ?? '', f.tool, f.created_at].join(',')
        );
        const csv  = ['id,severity,title,status,target,tool,created_at', ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href = url; a.download = 'findings.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    const showInvestigation = selectedFinding !== null;

    return (
        <div style={{ height: 'calc(100vh - var(--topnav-height, 64px))', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg-primary)', fontFamily: 'var(--font-sans)', margin: 'calc(-1 * var(--page-padding-x))' }}>
            <h1 style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}>Findings</h1>

            <FindingsStatsBar
                findings={findings}
                total={total}
                search={search}
                filtersOpen={filtersOpen}
                onSearchChange={handleSearch}
                onToggleFilters={() => setFiltersOpen(v => !v)}
                onExport={handleExport}
            />

            <FindingsFiltersBar
                activeTab={activeTab}
                severity={severity}
                toolFilter={toolFilter}
                targetFilter={targetFilter}
                allTools={allTools}
                allTargets={allTargets}
                hasActiveFilters={hasActiveFilters}
                activeCount={total}
                filtersOpen={filtersOpen}
                onTabChange={handleTabChange}
                onSeverityChange={handleSeverityChange}
                onToolChange={handleToolChange}
                onTargetChange={handleTargetChange}
                onClearAll={clearAll}
            />

            {/* ── Workspace body ── */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

                {/* ── Left: Findings list ── */}
                <div className={showInvestigation ? 'findings-list-pane findings-list-pane--split' : 'findings-list-pane'} style={{ flex: showInvestigation ? '0 0 420px' : '1 1 auto', minWidth: 0, overflowY: 'auto', background: 'var(--bg-primary)', borderRight: showInvestigation ? '1px solid var(--border-default)' : 'none', transition: 'flex 0.18s ease' }}>

                    {/* Column header */}
                    <div className="findings-tbl-hdr" style={{ display: 'grid', gridTemplateColumns: LIST_COLS, padding: '0 16px', height: 34, alignItems: 'center', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)', position: 'sticky', top: 0, zIndex: 10, gap: 8 }}>
                        {LIST_HEADERS.map((col, i) => (
                            <span key={i} className={col.cls} style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: i === LIST_HEADERS.length - 1 ? 'right' : 'left' }}>
                                {col.label}
                            </span>
                        ))}
                    </div>

                    {/* Loading skeletons */}
                    {loading && findings.length === 0 && Array.from({ length: 12 }).map((_, i) => (
                        <div key={i} style={{ display: 'grid', gridTemplateColumns: LIST_COLS, padding: '0 16px', height: 42, alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', gap: 8 }}>
                            <div className="ptk-skeleton" style={{ width: 7, height: 7, borderRadius: '50%' }} />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                <div className="ptk-skeleton" style={{ height: 11, width: '55%', borderRadius: 3 }} />
                                <div className="ptk-skeleton" style={{ height: 9, width: '25%', borderRadius: 3 }} />
                            </div>
                            {[100, 55, 55, 48, 35].map((w, j) => <div key={j} className="ptk-skeleton" style={{ height: 10, width: w, borderRadius: 3 }} />)}
                        </div>
                    ))}

                    {/* Error state — distinct from empty state */}
                    {!loading && findingsError && (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: 10, textAlign: 'center' }}>
                            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--sev-critical-border)', backgroundColor: 'var(--sev-critical-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <AlertCircle size={22} color="var(--sev-critical)" strokeWidth={1.5} />
                            </div>
                            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>Findings couldn't be loaded</p>
                            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>Check your connection or try again.</p>
                            <button
                                onClick={() => fetchFindings()}
                                style={{ marginTop: 4, padding: '7px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--accent-primary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Empty states */}
                    {!loading && !findingsError && findings.length === 0 && (
                        !hasActiveFilters ? (
                            isPersonal ? (
                                <PersonalEmptyState
                                    title="No findings yet"
                                    description="You don't have an organization yet. Create one to run scans and discover security issues."
                                    ctaLabel="Create organization"
                                    onCreateOrg={(orgId) => {
                                        window.location.reload();
                                    }}
                                    secondaryCta="Learn more"
                                    secondaryHref="https://docs.rivedix.com/organizations"
                                    icon={
                                        <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                                        </div>
                                    }
                                />
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: 10, textAlign: 'center' }}>
                                    <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                                    </div>
                                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>No findings yet</p>
                                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>Run a scan on a target to start discovering security issues.</p>
                                    <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                                        <a href="/dashboard/targets" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', textDecoration: 'none' }}>Manage targets</a>
                                        <a href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', textDecoration: 'none' }}>Run a scan</a>
                                    </div>
                                </div>
                            )
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', gap: 8 }}>
                                <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>No findings match your filters</p>
                                <button onClick={clearAll} style={{ marginTop: 4, padding: '6px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--accent-primary)', fontSize: 12, cursor: 'pointer' }}>Clear all filters</button>
                            </div>
                        )
                    )}

                    {/* Severity-grouped rows */}
                    {SEV_ORDER
                        .map(sev => ({ sev, items: findings.filter(f => (f.severity ?? 'info').toLowerCase() === sev) }))
                        .filter(g => g.items.length > 0)
                        .map(({ sev, items }) => (
                            <div key={sev}>
                                <FindingsGroupHeader severity={sev as SevKey} count={items.length} totalCount={findings.length} />
                                {items.map(f => (
                                    <FindingsTableRow
                                        key={f.id}
                                        finding={f}
                                        isSelected={selectedFinding?.id === f.id}
                                        cols={LIST_COLS}
                                        onClick={() => setSelectedFinding(prev => prev?.id === f.id ? null : f)}
                                    />
                                ))}
                            </div>
                        ))
                    }

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px 16px', borderTop: '1px solid var(--border-subtle)' }}>
                            <button disabled={page === 0} onClick={() => goToPage(page - 1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: page === 0 ? 'var(--text-muted)' : 'var(--text-secondary)', fontSize: 12, cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}>
                                <ChevronLeft size={12} /> Prev
                            </button>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Page {page + 1} of {totalPages}</span>
                            <button disabled={page >= totalPages - 1} onClick={() => goToPage(page + 1)} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: page >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-secondary)', fontSize: 12, cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}>
                                Next <ChevRight size={12} />
                            </button>
                        </div>
                    )}
                </div>

                {/* ── Center: Investigation panel ── */}
                {showInvestigation && (
                    <div style={{ flex: '1 1 0', minWidth: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                        <FindingInvestigation
                            finding={selectedFinding!}
                            onClose={() => setSelectedFinding(null)}
                            onStatusChange={handleStatusChange}
                            onFindingUpdate={handleFindingUpdate}
                        />
                    </div>
                )}

            </div>

            <style>{`
                .findings-ghost-btn:hover   { background: var(--bg-elevated) !important; color: var(--text-primary) !important; border-color: var(--border-strong) !important; }
                .findings-search-input:focus { border-color: var(--accent-primary) !important; }
                .findings-row:hover         { background: var(--bg-elevated) !important; }
                .findings-row:hover .findings-row-accent { opacity: 1 !important; }
                .findings-row--active:hover { background: var(--accent-subtle) !important; }

                @media (max-width: 1199px) { .finv-right-panel { display: none !important; } }
                @media (max-width: 767px) {
                    .findings-tbl-hdr { grid-template-columns: 20px 1fr 80px 72px 58px !important; padding: 0 12px !important; }
                    .findings-tbl-row { grid-template-columns: 20px 1fr 80px 72px 58px !important; padding: 0 12px !important; }
                    .ftbl-col-target  { display: none !important; }
                    .ftbl-col-tool    { display: none !important; }
                    .findings-list-pane--split { flex: 0 0 260px !important; }
                }
                @media (max-width: 479px) {
                    .ftbl-col-cvss    { display: none !important; }
                    .findings-tab-bar { padding: 0 12px !important; }
                }
            `}</style>
        </div>
    );
}
