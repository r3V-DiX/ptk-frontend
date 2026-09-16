'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useToast } from '@/contexts/toast-context';
import { useFindings } from '@/features/findings/hooks/use-findings';
import { ptkClient } from '@/lib/api/client';
import { logger } from '@/lib/utils/logger';
import type { Finding } from '@/lib/types/index';
import type { StatusTab, SeverityFilter } from '../FindingsFiltersBar';

export function useFindingsPageState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();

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
      .catch((err) => {
        logger.warn('[FindingsPageState] Failed to fetch summary targets for filter dropdown', { err });
      });
    ptkClient
      .get('/api/v2/findings/tools')
      .then((res) => {
        if (Array.isArray(res.data)) setAllTools(res.data as string[]);
      })
      .catch((err) => {
        logger.warn('[FindingsPageState] Failed to fetch tools for filter dropdown', { err });
      });
  }, []);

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
      const results = await Promise.allSettled(ids.map((id) => updateFinding(id, { status })));
      const succeeded = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      if (failed === 0) {
        toast.success(`Updated ${succeeded} findings to ${status}`);
        setSelectedIds(new Set());
      } else if (succeeded > 0) {
        toast.warning(`Updated ${succeeded} findings, but ${failed} failed to update`);
      } else {
        toast.error('Failed to update findings');
      }
      fetchFindings();
    } catch {
      toast.error('Failed to update findings');
    } finally {
      setBatchLoading(false);
    }
  };

  // Keyboard Shortcuts Engine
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
        setFocusedIndex((prev) => Math.min(findings.length - 1, prev + 1));
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(0, prev - 1));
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

  return {
    selectedFinding,
    setSelectedFinding,
    activeTab,
    severity,
    toolFilter,
    targetFilter,
    search,
    filtersOpen,
    setFiltersOpen,
    allTools,
    allTargets,
    focusedIndex,
    setFocusedIndex,
    selectedIds,
    setSelectedIds,
    batchLoading,
    showShortcuts,
    setShowShortcuts,
    findings,
    loading,
    findingsError,
    total,
    totalPages,
    page,
    goToPage,
    fetchFindings,
    handleTabChange,
    handleSeverityChange,
    handleToolChange,
    handleTargetChange,
    handleSearch,
    handleStatusChange,
    handleFindingUpdate,
    hasActiveFilters,
    clearAll,
    handleExport,
    toggleSelectFinding,
    selectAll,
    handleBatchStatus,
  };
}
