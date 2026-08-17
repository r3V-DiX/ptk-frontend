'use client';
// src/components/findings/FindingsPage.tsx
// Investigation Workspace — 3-panel layout: List | Investigation | AI Analyst

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  CaretLeft as ChevronLeft,
  CaretRight as ChevRight,
  Shield,
  WarningCircle as AlertCircle,
  CheckCircle,
  SlidersHorizontal,
  DownloadSimple,
  Trash,
  Check,
  X,
  Keyboard,
} from '@phosphor-icons/react';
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

const LIST_COLS = '24px 1fr 120px 70px 90px 72px 58px';
const LIST_HEADERS: { label: string; cls?: string }[] = [
  { label: '' },
  { label: 'TITLE' },
  { label: 'TARGET', cls: 'ftbl-col-target' },
  { label: 'TOOL', cls: 'ftbl-col-tool' },
  { label: 'SEVERITY' },
  { label: 'STATUS', cls: 'ftbl-col-status' },
  { label: 'CVSS', cls: 'ftbl-col-cvss' },
];

export default function FindingsPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { isPersonal } = usePersonalContext();

  // ── URL → initial state ──────────────────────────────────────────────────
  const initTab = (searchParams.get('status') ?? 'open') as StatusTab;
  const initSev = (searchParams.get('severity') ?? 'all') as SeverityFilter;
  const initTool = searchParams.get('tool') ?? '';
  const initTarget = searchParams.get('target') ?? '';
  const initSearch = searchParams.get('search') ?? '';
  const initScanId = searchParams.get('scan_id') ?? '';

  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [activeTab, setActiveTab] = useState<StatusTab>(initTab);
  const [severity, setSeverity] = useState<SeverityFilter>(initSev);
  const [toolFilter, setToolFilter] = useState(initTool);
  const [targetFilter, setTargetFilter] = useState(initTarget);
  const [search, setSearch] = useState(initSearch);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [allTools, setAllTools] = useState<string[]>([]);
  const [allTargets, setAllTargets] = useState<string[]>([]);

  // ── Overengineered Triage: Multi-select & Keyboard Focus ──────────────────
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchLoading, setBatchLoading] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initFilters: Record<string, string> = {};
  if (initTab !== 'all') initFilters.status = initTab;
  if (initSev !== 'all') initFilters.severity = initSev;
  if (initTool) initFilters.tool = initTool;
  if (initTarget) initFilters.target = initTarget;
  if (initSearch) initFilters.search = initSearch;
  if (initScanId) initFilters.scan_id = initScanId;

  const {
    findings,
    loading,
    error: findingsError,
    total,
    totalPages,
    page,
    goToPage,
    updateFinding,
    patchLocalFinding,
    applyFilters,
    clearFilters,
    fetchFindings,
  } = useFindings(Object.keys(initFilters).length ? initFilters : { status: 'open' });

  useEffect(() => {
    ptkClient
      .get('/api/v2/findings/summary')
      .then((res) => {
        const d = res.data as any;
        if (d?.top_targets) setAllTargets(d.top_targets.map((t: any) => t.target));
      })
      .catch(() => {});
    ptkClient
      .get('/api/v2/findings/tools')
      .then((res) => {
        if (Array.isArray(res.data)) setAllTools(res.data as string[]);
      })
      .catch(() => {});
  }, []);

  // ── URL sync ─────────────────────────────────────────────────────────────
  const syncURL = useCallback(
    (tab: StatusTab, sev: SeverityFilter, s: string, tool: string, tgt: string) => {
      const p = new URLSearchParams();
      if (tab !== 'all') p.set('status', tab);
      if (sev !== 'all') p.set('severity', sev);
      if (s.trim()) p.set('search', s.trim());
      if (tool) p.set('tool', tool);
      if (tgt) p.set('target', tgt);
      const qs = p.toString();
      router.replace(`${pathname}${qs ? '?' + qs : ''}`, { scroll: false });
    },
    [router, pathname]
  );

  const pushFilters = useCallback(
    (tab: StatusTab, sev: SeverityFilter, s: string, tool: string, tgt: string) => {
      const f: Record<string, string> = {};
      if (tab !== 'all') f.status = tab;
      if (sev !== 'all') f.severity = sev;
      if (s.trim()) f.search = s.trim();
      if (tool) f.tool = tool;
      if (tgt) f.target = tgt;
      Object.keys(f).length ? applyFilters(f) : clearFilters();
      syncURL(tab, sev, s, tool, tgt);
    },
    [applyFilters, clearFilters, syncURL]
  );

  const handleTabChange = (tab: StatusTab) => {
    setActiveTab(tab);
    pushFilters(tab, severity, search, toolFilter, targetFilter);
  };
  const handleSeverityChange = (sev: SeverityFilter) => {
    setSeverity(sev);
    pushFilters(activeTab, sev, search, toolFilter, targetFilter);
  };
  const handleToolChange = (tool: string) => {
    setToolFilter(tool);
    pushFilters(activeTab, severity, search, tool, targetFilter);
  };
  const handleTargetChange = (tgt: string) => {
    setTargetFilter(tgt);
    pushFilters(activeTab, severity, search, toolFilter, tgt);
  };

  const handleSearch = useCallback(
    (val: string) => {
      setSearch(val);
      if (searchDebounce.current) clearTimeout(searchDebounce.current);
      searchDebounce.current = setTimeout(
        () => pushFilters(activeTab, severity, val, toolFilter, targetFilter),
        300
      );
    },
    [activeTab, severity, toolFilter, targetFilter, pushFilters]
  );

  const handleStatusChange = useCallback(
    async (id: string, status: Finding['status']) => {
      const result = await updateFinding(id, { status });
      if (!result.success) toast.error(result.error || 'Failed to update');
      else toast.success(`Status updated to ${status}`);
      if (result.success && selectedFinding?.id === id)
        setSelectedFinding((prev) => (prev ? { ...prev, status } : null));
      return result;
    },
    [updateFinding, selectedFinding, toast]
  );

  const handleFindingUpdate = useCallback(
    (updated: Finding) => {
      patchLocalFinding(updated.id, updated);
      setSelectedFinding((prev) => (prev?.id === updated.id ? updated : prev));
    },
    [patchLocalFinding]
  );

  const hasActiveFilters =
    severity !== 'all' || toolFilter !== '' || targetFilter !== '' || search.trim() !== '';

  const clearAll = () => {
    setSeverity('all');
    setToolFilter('');
    setTargetFilter('');
    setSearch('');
    setActiveTab('all');
    clearFilters();
    router.replace(pathname, { scroll: false });
  };

  const handleExport = () => {
    const exportItems =
      selectedIds.size > 0
        ? findings.filter((f) => selectedIds.has(f.id))
        : findings;
    const rows = exportItems.map((f) =>
      [
        f.id,
        f.severity,
        `"${(f.title || '').replace(/"/g, '""')}"`,
        f.status,
        f.scan_info?.target ?? '',
        f.tool,
        f.created_at,
      ].join(',')
    );
    const csv = ['id,severity,title,status,target,tool,created_at', ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `findings-${selectedIds.size > 0 ? 'selected' : 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${exportItems.length} findings to CSV`);
  };

  // ── Multi-select operations ──────────────────────────────────────────────
  const toggleSelectFinding = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === findings.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(findings.map((f) => f.id)));
    }
  };

  const handleBatchStatus = async (status: Finding['status']) => {
    if (selectedIds.size === 0) return;
    setBatchLoading(true);
    try {
      const ids = Array.from(selectedIds);
      await Promise.all(ids.map((id) => updateFinding(id, { status })));
      toast.success(`Updated ${ids.length} findings to ${status}`);
      setSelectedIds(new Set());
      fetchFindings();
    } catch {
      toast.error('Failed to update some findings');
    } finally {
      setBatchLoading(false);
    }
  };

  // ── Global Keyboard Shortcuts Engine ─────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (e.target as HTMLElement)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
        }
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        const searchInput = document.getElementById('findings-search-input');
        searchInput?.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (showShortcuts) {
          setShowShortcuts(false);
          return;
        }
        if (selectedFinding) {
          setSelectedFinding(null);
          return;
        }
        if (selectedIds.size > 0) {
          setSelectedIds(new Set());
          return;
        }
      }

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.min(findings.length - 1, prev + 1);
          return next;
        });
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => {
          const next = Math.max(0, prev - 1);
          return next;
        });
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (focusedIndex >= 0 && focusedIndex < findings.length) {
          e.preventDefault();
          const targetFinding = findings[focusedIndex];
          setSelectedFinding((prev) => (prev?.id === targetFinding.id ? null : targetFinding));
        }
      } else if (e.key === 'x') {
        if (focusedIndex >= 0 && focusedIndex < findings.length) {
          e.preventDefault();
          toggleSelectFinding(findings[focusedIndex].id);
        }
      } else if (e.key === 'f') {
        const active = selectedFinding ?? (focusedIndex >= 0 ? findings[focusedIndex] : null);
        if (active) {
          e.preventDefault();
          handleStatusChange(active.id, 'fixed');
        }
      } else if (e.key === 'o') {
        const active = selectedFinding ?? (focusedIndex >= 0 ? findings[focusedIndex] : null);
        if (active) {
          e.preventDefault();
          handleStatusChange(active.id, 'open');
        }
      } else if (e.key === 'a') {
        const active = selectedFinding ?? (focusedIndex >= 0 ? findings[focusedIndex] : null);
        if (active) {
          e.preventDefault();
          handleStatusChange(active.id, 'accepted_risk');
        }
      } else if (e.key === 'p') {
        const active = selectedFinding ?? (focusedIndex >= 0 ? findings[focusedIndex] : null);
        if (active) {
          e.preventDefault();
          handleStatusChange(active.id, 'false_positive');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [findings, focusedIndex, selectedFinding, selectedIds, showShortcuts, handleStatusChange]);

  const showInvestigation = selectedFinding !== null;

  return (
    <div
      style={{
        height: 'calc(100vh - var(--topnav-height, 64px))',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'var(--bg-base)',
        fontFamily: 'var(--font-sans)',
        margin: 'calc(-1 * var(--page-padding-x))',
      }}
    >
      <h1
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          padding: 0,
          margin: -1,
          overflow: 'hidden',
          clip: 'rect(0,0,0,0)',
          whiteSpace: 'nowrap',
          border: 0,
        }}
      >
        Findings Investigation Center
      </h1>

      <FindingsStatsBar
        findings={findings}
        total={total}
        search={search}
        filtersOpen={filtersOpen}
        onSearchChange={handleSearch}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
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
        <div
          className={
            showInvestigation
              ? 'findings-list-pane findings-list-pane--split'
              : 'findings-list-pane'
          }
          style={{
            flex: showInvestigation ? '0 0 440px' : '1 1 auto',
            minWidth: 0,
            overflowY: 'auto',
            background: 'var(--bg-base)',
            borderRight: showInvestigation ? '1px solid var(--border-default)' : 'none',
            transition: 'flex 0.18s ease',
          }}
        >
          {/* Column header */}
          <div
            className="findings-tbl-hdr"
            style={{
              display: 'grid',
              gridTemplateColumns: LIST_COLS,
              padding: '0 20px',
              height: 34,
              alignItems: 'center',
              background: 'var(--bg-elevated)',
              borderBottom: '1px solid var(--border-default)',
              position: 'sticky',
              top: 0,
              zIndex: 10,
              gap: 10,
            }}
          >
            {/* Master Select Box */}
            <div
              onClick={selectAll}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 20,
                height: 20,
                cursor: 'pointer',
              }}
              title={
                selectedIds.size === findings.length
                  ? 'Deselect all'
                  : 'Select all on this page'
              }
            >
              <input
                type="checkbox"
                checked={findings.length > 0 && selectedIds.size === findings.length}
                onChange={selectAll}
                style={{
                  cursor: 'pointer',
                  accentColor: 'var(--accent-primary)',
                  width: 14,
                  height: 14,
                }}
              />
            </div>
            {LIST_HEADERS.slice(1).map((col, i) => (
              <span
                key={i}
                className={col.cls}
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  textAlign: i === LIST_HEADERS.length - 2 ? 'right' : 'left',
                }}
              >
                {col.label}
              </span>
            ))}
          </div>

          {/* Loading skeletons */}
          {loading &&
            findings.length === 0 &&
            Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: LIST_COLS,
                  padding: '0 20px',
                  height: 44,
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border-subtle)',
                  gap: 10,
                }}
              >
                <div className="ptk-skeleton" style={{ width: 7, height: 7, borderRadius: '50%' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div className="ptk-skeleton" style={{ height: 11, width: '55%', borderRadius: 3 }} />
                  <div className="ptk-skeleton" style={{ height: 9, width: '25%', borderRadius: 3 }} />
                </div>
                {[100, 55, 55, 48, 35].map((w, j) => (
                  <div key={j} className="ptk-skeleton" style={{ height: 10, width: w, borderRadius: 3 }} />
                ))}
              </div>
            ))}

          {/* Error state */}
          {!loading && findingsError && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '64px 24px',
                gap: 10,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--sev-critical-border)',
                  backgroundColor: 'var(--sev-critical-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AlertCircle size={22} color="var(--sev-critical)" strokeWidth={1.5} />
              </div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                Findings couldn&apos;t be loaded
              </p>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                Check your connection or try again.
              </p>
              <button
                onClick={() => fetchFindings()}
                style={{
                  marginTop: 4,
                  padding: '7px 16px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  background: 'transparent',
                  color: 'var(--accent-primary)',
                  fontSize: 12,
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty states */}
          {!loading && !findingsError && findings.length === 0 && (
            !hasActiveFilters ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '64px 24px',
                  gap: 10,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                </div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                  No findings yet
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  Run a scan on a target to start discovering security issues.
                </p>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <a
                    href="/dashboard/targets"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 16px',
                      fontSize: 12,
                      fontWeight: 500,
                      color: 'var(--text-secondary)',
                      backgroundColor: 'transparent',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-sm)',
                      textDecoration: 'none',
                    }}
                  >
                    Manage targets
                  </a>
                  <a
                    href="/dashboard/scans/new"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '7px 16px',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-inverse)',
                      backgroundColor: 'var(--accent-primary)',
                      border: '1px solid var(--accent-primary)',
                      borderRadius: 'var(--radius-sm)',
                      textDecoration: 'none',
                    }}
                  >
                    Run a scan
                  </a>
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '48px 24px',
                  gap: 8,
                }}
              >
                <Shield size={22} color="var(--text-muted)" strokeWidth={1.5} />
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                  No findings match your filters
                </p>
                <button
                  onClick={clearAll}
                  style={{
                    marginTop: 4,
                    padding: '6px 16px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    background: 'transparent',
                    color: 'var(--accent-primary)',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Clear all filters
                </button>
              </div>
            )
          )}

          {/* Severity-grouped rows */}
          {SEV_ORDER.map((sev) => ({
            sev,
            items: findings.filter((f) => (f.severity ?? 'info').toLowerCase() === sev),
          }))
            .filter((g) => g.items.length > 0)
            .map(({ sev, items }) => (
              <div key={sev}>
                <FindingsGroupHeader
                  severity={sev as SevKey}
                  count={items.length}
                  totalCount={findings.length}
                />
                {items.map((f) => {
                  const globalIdx = findings.findIndex((item) => item.id === f.id);
                  const isFocused = globalIdx === focusedIndex;
                  const isChecked = selectedIds.has(f.id);

                  return (
                    <FindingsTableRow
                      key={f.id}
                      finding={f}
                      isSelected={selectedFinding?.id === f.id}
                      isFocused={isFocused}
                      isChecked={isChecked}
                      onToggleCheck={() => toggleSelectFinding(f.id)}
                      cols={LIST_COLS}
                      onClick={() => {
                        setFocusedIndex(globalIdx);
                        setSelectedFinding((prev) => (prev?.id === f.id ? null : f));
                      }}
                    />
                  );
                })}
              </div>
            ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '14px 16px',
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <button
                disabled={page === 0}
                onClick={() => goToPage(page - 1)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  background: 'transparent',
                  color: page === 0 ? 'var(--text-muted)' : 'var(--text-secondary)',
                  fontSize: 12,
                  cursor: page === 0 ? 'not-allowed' : 'pointer',
                  opacity: page === 0 ? 0.5 : 1,
                  fontFamily: 'var(--font-sans)',
                }}
              >
                <ChevronLeft size={12} /> Prev
              </button>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => goToPage(page + 1)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  background: 'transparent',
                  color: page >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
                  fontSize: 12,
                  cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
                  opacity: page >= totalPages - 1 ? 0.5 : 1,
                  fontFamily: 'var(--font-sans)',
                }}
              >
                Next <ChevRight size={12} />
              </button>
            </div>
          )}
        </div>

        {/* ── Center: Investigation panel ── */}
        {showInvestigation && (
          <div
            style={{
              flex: '1 1 0',
              minWidth: 0,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              background: 'var(--bg-base)',
            }}
          >
            <FindingInvestigation
              finding={selectedFinding!}
              onClose={() => setSelectedFinding(null)}
              onStatusChange={handleStatusChange}
              onFindingUpdate={handleFindingUpdate}
            />
          </div>
        )}
      </div>

      {/* ── Floating Batch Action Dock ── */}
      {selectedIds.size > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 50,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-pill)',
            padding: '8px 14px 8px 18px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            animation: 'ptk-fade-in 0.2s ease-out',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
            {selectedIds.size} finding{selectedIds.size !== 1 ? 's' : ''} selected
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              disabled={batchLoading}
              onClick={() => handleBatchStatus('fixed')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--status-success-bg)',
                border: '1px solid var(--status-success-border)',
                color: 'var(--status-success)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Check size={12} weight="bold" />
              Mark Fixed
            </button>
            <button
              type="button"
              disabled={batchLoading}
              onClick={() => handleBatchStatus('accepted_risk')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--sev-low-bg)',
                border: '1px solid var(--sev-low-border)',
                color: 'var(--sev-low-text)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Accept Risk
            </button>
            <button
              type="button"
              disabled={batchLoading}
              onClick={() => handleBatchStatus('false_positive')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-muted)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              False Positive
            </button>
            <button
              type="button"
              onClick={handleExport}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '5px 12px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-secondary)',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <DownloadSimple size={12} />
              Export
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: 4,
                marginLeft: 4,
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── Keyboard Shortcuts Modal ── */}
      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-lg)',
              maxWidth: 480,
              width: '100%',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-modal, 0 16px 40px rgba(0,0,0,0.4))',
            }}
          >
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border-subtle)',
                background: 'var(--bg-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Keyboard size={16} color="var(--accent-primary)" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  SOC Triage Keyboard Shortcuts
                </span>
              </div>
              <button
                onClick={() => setShowShortcuts(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[
                { key: 'J / ↓', desc: 'Navigate to next finding' },
                { key: 'K / ↑', desc: 'Navigate to previous finding' },
                { key: 'Enter / Space', desc: 'Toggle investigation workspace' },
                { key: 'X', desc: 'Toggle selection checkbox on focused row' },
                { key: 'F', desc: 'Mark finding as Fixed' },
                { key: 'O', desc: 'Mark finding as Open' },
                { key: 'A', desc: 'Mark finding as Accepted Risk' },
                { key: 'P', desc: 'Mark finding as False Positive' },
                { key: '/', desc: 'Focus global search input' },
                { key: 'Esc', desc: 'Close investigation / Clear selection' },
                { key: '?', desc: 'Toggle this cheat sheet' },
              ].map((s) => (
                <div
                  key={s.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{s.desc}</span>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      fontWeight: 700,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-default)',
                      padding: '2px 8px',
                      borderRadius: 'var(--radius-sm)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    {s.key}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <style>{`
        .findings-ghost-btn:hover { background: var(--bg-elevated) !important; color: var(--text-primary) !important; border-color: var(--border-strong) !important; }
        .findings-search-input:focus { border-color: var(--accent-primary) !important; }
        .findings-row:hover { background: var(--bg-elevated) !important; }
        .findings-row:hover .findings-row-accent { opacity: 1 !important; }
        .findings-row--active:hover { background: var(--accent-subtle) !important; }

        @media (max-width: 1199px) { .finv-right-panel { display: none !important; } }
        @media (max-width: 767px) {
          .findings-tbl-hdr { grid-template-columns: 24px 1fr 80px 72px 58px !important; padding: 0 12px !important; }
          .findings-tbl-row { grid-template-columns: 24px 1fr 80px 72px 58px !important; padding: 0 12px !important; }
          .ftbl-col-target { display: none !important; }
          .ftbl-col-tool { display: none !important; }
          .findings-list-pane--split { flex: 0 0 280px !important; }
        }
        @media (max-width: 479px) {
          .ftbl-col-cvss { display: none !important; }
          .findings-tab-bar { padding: 0 12px !important; }
        }
      `}</style>
    </div>
  );
}
