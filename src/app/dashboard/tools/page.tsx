'use client';
// src/app/dashboard/tools/page.tsx
// Authoritative Pentoolkit V2 Security Tools Arsenal Page

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import type { ToolEntry } from './tools-components';
import { getToolDisplayName } from '@/lib/config/tools';
import { useToast } from '@/contexts/toast-context';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { extractApiError } from '@/lib/utils/api-error';
import { ToolsQuickRunModal } from '@/components/tools/ToolsQuickRunModal';

import { ToolsHeader } from './tools-header';
import { ToolsMetrics } from './tools-metrics';
import { ToolsFilterBar, type FilterState } from './tools-filter-bar';
import { ToolsCategorySection } from './tools-category-section';

import { useAuth } from '@/contexts/auth-context';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

interface GroupedToolsData {
  categories: Record<string, ToolEntry[]>;
  total: number;
}

interface AdminTool {
  tool_id: string;
  is_enabled: boolean;
}

const CATEGORY_ORDER = ['Web Scanner', 'Network', 'Recon', 'Email Security', 'CMS'];

export default function ToolsPage() {
  const router = useRouter();
  const toast = useToast();
  const { isPlatformAdmin, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading) return;
    if (isPlatformAdmin) {
      router.replace('/admin/tools');
    } else {
      toast.info('Individual tool execution is restricted to platform administrators. Please use scan profiles.');
      router.replace('/dashboard/scans');
    }
  }, [isPlatformAdmin, authLoading, router, toast]);

  const [data, setData] = useState<GroupedToolsData | null>(null);
  const [disabledTools, setDisabledTools] = useState<AdminTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterState>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Quick Run Target modal state
  const [quickRunTool, setQuickRunTool] = useState<ToolEntry | null>(null);
  const [targetInput, setTargetInput] = useState('');
  const [launching, setLaunching] = useState(false);

  const fetchTools = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const grouped = await ptkClient.get<GroupedToolsData>(API.TOOLS.GROUPED);
        const transformedData: GroupedToolsData = {
          ...grouped.data,
          categories: Object.fromEntries(
            Object.entries(grouped.data.categories || {}).map(([cat, tools]) => [
              cat,
              tools.map((t) => ({
                ...t,
                label: getToolDisplayName(t.id) || t.label,
              })),
            ])
          ),
        };
        setData(transformedData);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load tool catalog from backend registry'));
        if (isRefresh) setRefreshing(false);
        else setLoading(false);
        return;
      }

      try {
        const list = await platformAdminAPI.tools.list();
        setDisabledTools(list.filter((t) => !t.is_enabled));
      } catch {
        setDisabledTools([]);
      }

      if (isRefresh) {
        setRefreshing(false);
        toast.success('Tool registry synchronized');
      } else {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    fetchTools();
  }, [fetchTools]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        document.getElementById('tools-search-input')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const allEnabledTools = useMemo(() => (data ? Object.values(data.categories).flat() : []), [data]);
  const totalEnabled = allEnabledTools.filter((t) => t.enabled).length;

  const enabledIds = useMemo(() => new Set(allEnabledTools.map((t) => t.id)), [allEnabledTools]);
  const disabledEntries: ToolEntry[] = useMemo(() => {
    return disabledTools
      .filter((dt) => !enabledIds.has(dt.tool_id))
      .map((dt) => ({
        id: dt.tool_id,
        label: dt.tool_id,
        description: 'This security engine is currently deactivated by platform administrators.',
        category: 'Disabled',
        has_options: false,
        enabled: false,
      }));
  }, [disabledTools, enabledIds]);

  const totalTools = allEnabledTools.length + disabledEntries.length;
  const categoryCount = data ? Object.keys(data.categories).length : 0;
  const totalConfigurable = allEnabledTools.filter((t) => t.has_options).length;

  const orderedCategories = useMemo(() => {
    const result: [string, ToolEntry[]][] = [];
    if (!data) return result;

    for (const cat of CATEGORY_ORDER) {
      if (data.categories[cat]) result.push([cat, data.categories[cat]]);
    }
    for (const cat of Object.keys(data.categories)) {
      if (!CATEGORY_ORDER.includes(cat)) result.push([cat, data.categories[cat]]);
    }
    return result;
  }, [data]);

  const visibleCategories = useMemo(() => {
    const s = search.toLowerCase().trim();
    const result: [string, ToolEntry[], boolean][] = [];

    const matchesSearch = (tool: ToolEntry) => {
      if (!s) return true;
      return (
        tool.label.toLowerCase().includes(s) ||
        tool.id.toLowerCase().includes(s) ||
        tool.description.toLowerCase().includes(s) ||
        tool.category.toLowerCase().includes(s)
      );
    };

    const matchesStatus = (tool: ToolEntry, isDisabled: boolean) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'active') return tool.enabled && !isDisabled;
      if (statusFilter === 'inactive') return !tool.enabled || isDisabled;
      if (statusFilter === 'configurable') return tool.has_options;
      return true;
    };

    if (statusFilter !== 'inactive') {
      for (const [name, tools] of orderedCategories) {
        if (categoryFilter !== 'all' && categoryFilter !== name) continue;
        const filtered = tools.filter((t) => matchesSearch(t) && matchesStatus(t, false));
        if (filtered.length > 0) {
          result.push([name, filtered, false]);
        }
      }
    }

    if (statusFilter !== 'active' && disabledEntries.length > 0) {
      if (categoryFilter === 'all' || categoryFilter === 'Disabled') {
        const filtered = disabledEntries.filter((t) => matchesSearch(t) && matchesStatus(t, true));
        if (filtered.length > 0) {
          result.push(['Disabled', filtered, true]);
        }
      }
    }

    return result;
  }, [orderedCategories, disabledEntries, search, statusFilter, categoryFilter]);

  const totalFilteredTools = useMemo(
    () => visibleCategories.reduce((acc, [, tools]) => acc + tools.length, 0),
    [visibleCategories]
  );

  const handleQuickRun = (toolId: string) => {
    const found = allEnabledTools.find((t) => t.id === toolId);
    if (found) {
      setQuickRunTool(found);
      setTargetInput('');
    }
  };

  const executeQuickScan = async (target: string, toolOptions?: Record<string, any>) => {
    if (!quickRunTool || !target.trim()) return;
    setLaunching(true);
    try {
      const payload: any = {
        target: target.trim(),
        tools: [quickRunTool.id],
      };
      if (toolOptions && Object.keys(toolOptions).length > 0) {
        payload.options = { [quickRunTool.id]: toolOptions };
      }
      const res = await ptkClient.post('/api/v2/scans', payload);
      const resData = res.data?.data ?? res.data;
      const scanId = resData?.id ?? resData?.scan_id ?? res.data?.scan_id ?? res.data?.id;
      toast.success(`Scan launched with ${quickRunTool.label}!`);
      setQuickRunTool(null);
      if (scanId) router.push(`/dashboard/scans/${scanId}`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to launch scan'));
    } finally {
      setLaunching(false);
    }
  };

  if (!isPlatformAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <span className="text-xs text-[var(--text-muted)] animate-pulse">Redirecting to Scans...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* 1. Header with Controls */}
      <ToolsHeader
        totalEnabled={totalEnabled}
        refreshing={refreshing}
        onRefresh={() => fetchTools(true)}
      />

      {/* 2. 4 Bold Telemetry Cards */}
      <ToolsMetrics
        totalTools={totalTools}
        totalEnabled={totalEnabled}
        totalConfigurable={totalConfigurable}
        categoryCount={categoryCount}
      />

      {/* Error banner */}
      {error && <ErrorRetryBanner error={error} title="Failed to load tools" onRetry={() => fetchTools()} />}

      {/* 3. Search & Filter Bar */}
      <ToolsFilterBar
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        categoryOrder={CATEGORY_ORDER}
        categories={data?.categories}
        totalFilteredTools={totalFilteredTools}
      />

      {/* Loading Skeletons */}
      {loading && (
        <SkeletonContainer label="Loading security tools" className="space-y-6">
          <div className="flex items-center gap-3">
            <Skeleton width={160} height={18} />
            <Skeleton width={48} height={20} radius={999} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-4.5 shadow-2xs flex flex-col justify-between gap-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <Skeleton width={32} height={32} radius={8} />
                      <div className="space-y-1.5">
                        <Skeleton width={110} height={14} />
                        <Skeleton width={76} height={10} />
                      </div>
                    </div>
                    <Skeleton width={64} height={22} radius={999} />
                  </div>
                  <div className="space-y-1.5 mb-3">
                    <Skeleton width="95%" height={11} />
                    <Skeleton width="72%" height={11} />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[68, 84, 72].map((w, j) => (
                      <Skeleton key={j} width={w} height={20} radius={6} />
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)]">
                  <Skeleton width={74} height={14} />
                  <Skeleton width={88} height={32} radius={8} />
                </div>
              </div>
            ))}
          </div>
        </SkeletonContainer>
      )}

      {/* Empty State */}
      {!loading && !error && visibleCategories.length === 0 && (
        <div className="p-12 sm:p-16 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col items-center justify-center text-center gap-3">
          <p className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
            No security engines match your search criteria
          </p>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0">
            Try adjusting your search terms or selecting &ldquo;All Categories&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setCategoryFilter('all');
            }}
            className="mt-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 cursor-pointer transition-all shadow-md shadow-indigo-500/20"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* 4. Categorized Tool Cards */}
      {!loading && (
        <div className="flex flex-col gap-8">
          {visibleCategories.map(([categoryName, tools, isAdminDisabled]) => (
            <ToolsCategorySection
              key={categoryName}
              name={categoryName}
              tools={tools}
              isAdminDisabled={isAdminDisabled}
              onQuickRun={handleQuickRun}
            />
          ))}
        </div>
      )}

      {/* Quick Run Target Modal */}
      {quickRunTool && (
        <ToolsQuickRunModal
          tool={quickRunTool}
          targetInput={targetInput}
          setTargetInput={setTargetInput}
          launching={launching}
          onClose={() => setQuickRunTool(null)}
          onExecute={executeQuickScan}
        />
      )}
    </div>
  );
}
