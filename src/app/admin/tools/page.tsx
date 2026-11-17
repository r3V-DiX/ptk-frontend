// Path: src/app/admin/tools/page.tsx
// Authoritative Pentoolkit V2 Platform Tools & Fleet Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Wrench,
  Search,
  RefreshCw,
  Radio,
  Layers,
  Terminal,
  Play,
} from 'lucide-react';
import {
  usePlatformTools,
  useUpdatePlatformTool,
} from '@/features/platform-admin/hooks/use-platform-admin';
import { useAdminLiveRunners } from '@/features/platform-admin/hooks/use-admin-live-stream';
import type { PlatformToolConfig } from '@/features/platform-admin/types';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { getToolDisplayName } from '@/lib/config/tools';
import { ToolsQuickRunModal } from '@/components/tools/ToolsQuickRunModal';
import { ToolsCategorySection } from '@/app/dashboard/tools/tools-category-section';
import type { ToolEntry } from '@/app/dashboard/tools/tools-components';
import { ToolKpiCards } from './_components/ToolKpiCards';
import { ToolLimitsModal } from './_components/ToolLimitsModal';
import { ToolFleetTable } from './_components/ToolFleetTable';

interface GroupedToolsData {
  categories: Record<string, ToolEntry[]>;
  total: number;
}

const ARSENAL_CATEGORY_ORDER = ['Web Scanner', 'Network', 'Recon', 'Email Security', 'CMS', 'Injection & Fuzzing', 'Cloud & DevSecOps', 'Intel API'];

export default function AdminToolsPage() {
  const router = useRouter();
  const { success, error: showError, info: showInfo } = useToast();
  const [activeTab, setActiveTab] = useState<'fleet' | 'arsenal'>('fleet');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'maintenance'>('all');

  // Solo diagnostic scan states
  const [quickRunTool, setQuickRunTool] = useState<ToolEntry | null>(null);
  const [targetInput, setTargetInput] = useState('');
  const [soloLaunching, setSoloLaunching] = useState(false);

  // Arsenal tab data
  const [arsenalData, setArsenalData] = useState<GroupedToolsData | null>(null);
  const [arsenalLoading, setArsenalLoading] = useState(false);

  // Live WebSocket Docker Runner Telemetry stream
  const { isLive: isWsLive, lastEventAt } = useAdminLiveRunners();

  const { data: tools, isLoading, error, refetch, isFetching, dataUpdatedAt } = usePlatformTools();
  const updateToolMutation = useUpdatePlatformTool();

  // Edit limits modal
  const [editingTool, setEditingTool] = useState<PlatformToolConfig | null>(null);
  const [maxConcurrent, setMaxConcurrent] = useState<number>(5);
  const [timeoutSeconds, setTimeoutSeconds] = useState<number>(300);

  // Status mutation confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    tool?: PlatformToolConfig;
    action?: 'enable' | 'disable' | 'maintenance';
  }>({ open: false });

  const handleExecuteAction = async () => {
    if (!confirmDialog.tool || !confirmDialog.action) return;
    const tool = confirmDialog.tool;
    const toolId = tool.tool_id || (tool as any).name;

    try {
      if (confirmDialog.action === 'enable') {
        await updateToolMutation.mutateAsync({
          toolId,
          payload: { is_enabled: true, is_maintenance: false, reason: 'Tool fleet online enablement' },
        });
        success(`Scanner tool "${tool.display_name || toolId}" is now ENABLED`);
      } else if (confirmDialog.action === 'disable') {
        await updateToolMutation.mutateAsync({
          toolId,
          payload: { is_enabled: false, is_maintenance: false, reason: 'Tool fleet offline deactivation' },
        });
        showInfo(`Scanner tool "${tool.display_name || toolId}" has been DISABLED`);
      } else if (confirmDialog.action === 'maintenance') {
        await updateToolMutation.mutateAsync({
          toolId,
          payload: { is_enabled: true, is_maintenance: true, reason: 'Tool scheduled maintenance window' },
        });
        showInfo(`Scanner tool "${tool.display_name || toolId}" set to MAINTENANCE`);
      }
      setConfirmDialog({ open: false });
    } catch (err: unknown) {
      showError('Action Failed', extractApiError(err, 'Tool status update failed.'));
    }
  };

  const handleSaveLimits = async () => {
    if (!editingTool) return;
    const toolId = editingTool.tool_id || (editingTool as any).name;
    try {
      await updateToolMutation.mutateAsync({
        toolId,
        payload: {
          custom_config: {
            max_concurrent: maxConcurrent,
            timeout_seconds: timeoutSeconds,
          },
          reason: 'Custom runtime execution limits updated via Platform Admin Console',
        },
      });
      success(`Updated runtime limits for ${editingTool.display_name || toolId}`);
      setEditingTool(null);
    } catch (err: unknown) {
      showError('Update Failed', extractApiError(err, 'Failed to update limits.'));
    }
  };

  // Fetch Arsenal catalog when switching to arsenal tab
  const fetchArsenal = useCallback(async () => {
    setArsenalLoading(true);
    try {
      const grouped = await ptkClient.get<GroupedToolsData>(API.TOOLS.GROUPED);
      const transformedData: GroupedToolsData = {
        ...grouped.data,
        categories: Object.fromEntries(
          Object.entries(grouped.data.categories || {}).map(([cat, catTools]) => [
            cat,
            catTools.map((t) => ({
              ...t,
              label: getToolDisplayName(t.id) || t.label,
            })),
          ])
        ),
      };
      setArsenalData(transformedData);
    } catch {
      // silently handle fallback
    } finally {
      setArsenalLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'arsenal' && !arsenalData) {
      fetchArsenal();
    }
  }, [activeTab, arsenalData, fetchArsenal]);

  const handleQuickRunTool = (tool: PlatformToolConfig) => {
    const toolId = tool.tool_id || (tool as any).name;
    const entry: ToolEntry = {
      id: toolId,
      label: tool.display_name || toolId,
      description: tool.description || '',
      category: tool.category || 'Scanner Engine',
      has_options: true,
      enabled: tool.is_enabled && !tool.is_maintenance,
    };
    setQuickRunTool(entry);
    setTargetInput('');
  };

  const executeSoloScan = async (target: string, toolOptions?: Record<string, any>) => {
    if (!quickRunTool || !target.trim()) return;
    setSoloLaunching(true);
    try {
      const payload: any = {
        target: target.trim(),
        preset: 'custom',
        tools: [quickRunTool.id],
      };
      if (toolOptions && Object.keys(toolOptions).length > 0) {
        payload.options = { [quickRunTool.id]: toolOptions };
      }
      const res = await ptkClient.post('/api/v2/scans', payload);
      const resData = res.data?.data ?? res.data;
      const scanId = resData?.id ?? resData?.scan_id ?? res.data?.scan_id ?? res.data?.id;
      success(`Diagnostic scan queued with ${quickRunTool.label}!`);
      setQuickRunTool(null);
      if (scanId) router.push(`/dashboard/scans/${scanId}`);
    } catch (err) {
      showError('Launch Failed', extractApiError(err, 'Failed to launch diagnostic scan'));
    } finally {
      setSoloLaunching(false);
    }
  };

  const toolList = Array.isArray(tools) ? tools : [];

  const handleQuickRunEntry = (toolId: string) => {
    const allTools = arsenalData ? Object.values(arsenalData.categories).flat() : [];
    const found = allTools.find((t) => t.id === toolId);
    if (found) {
      setQuickRunTool(found);
      setTargetInput('');
    } else {
      const foundInFleet = toolList.find((t) => (t.tool_id || (t as any).name) === toolId);
      if (foundInFleet) {
        handleQuickRunTool(foundInFleet);
      }
    }
  };

  const orderedArsenalCategories = useMemo(() => {
    const result: [string, ToolEntry[]][] = [];
    if (!arsenalData) return result;

    for (const cat of ARSENAL_CATEGORY_ORDER) {
      if (arsenalData.categories[cat]) result.push([cat, arsenalData.categories[cat]]);
    }
    for (const cat of Object.keys(arsenalData.categories)) {
      if (!ARSENAL_CATEGORY_ORDER.includes(cat)) result.push([cat, arsenalData.categories[cat]]);
    }
    return result;
  }, [arsenalData]);

  const visibleArsenalCategories = useMemo(() => {
    const s = search.toLowerCase().trim();
    const result: [string, ToolEntry[], boolean][] = [];

    for (const [catName, catTools] of orderedArsenalCategories) {
      if (categoryFilter !== 'all' && catName.toLowerCase() !== categoryFilter.toLowerCase()) {
        continue;
      }
      const filtered = catTools.filter((t) => {
        if (!s) return true;
        return (
          t.label.toLowerCase().includes(s) ||
          t.id.toLowerCase().includes(s) ||
          t.description.toLowerCase().includes(s)
        );
      });
      if (filtered.length > 0) {
        result.push([catName, filtered, false]);
      }
    }
    return result;
  }, [orderedArsenalCategories, search, categoryFilter]);

  // Dynamic unique categories extracted from live tool list
  const categories = Array.from(new Set(toolList.map((t) => t.category).filter(Boolean))).sort();

  // Category counts
  const categoryCounts = toolList.reduce<Record<string, number>>((acc, t) => {
    const cat = t.category || 'General';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {});

  const totalCount = toolList.length;
  const enabledCount = toolList.filter((t) => t.is_enabled && !t.is_maintenance).length;
  const maintenanceCount = toolList.filter((t) => t.is_maintenance).length;
  const disabledCount = toolList.filter((t) => !t.is_enabled).length;

  const filteredTools = toolList.filter((t) => {
    const toolId = t.tool_id || (t as any).name || '';
    const displayName = t.display_name || '';
    const category = t.category || '';
    const desc = t.description || '';

    // Search filter
    const matchesSearch =
      !search ||
      toolId.toLowerCase().includes(search.toLowerCase()) ||
      displayName.toLowerCase().includes(search.toLowerCase()) ||
      category.toLowerCase().includes(search.toLowerCase()) ||
      desc.toLowerCase().includes(search.toLowerCase());

    // Status filter
    let matchesStatus = true;
    if (statusFilter === 'active') {
      matchesStatus = Boolean(t.is_enabled && !t.is_maintenance);
    } else if (statusFilter === 'inactive') {
      matchesStatus = !t.is_enabled;
    } else if (statusFilter === 'maintenance') {
      matchesStatus = Boolean(t.is_maintenance);
    }

    // Category filter
    const matchesCat =
      categoryFilter === 'all' ||
      category.toLowerCase() === categoryFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesCat;
  });

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'all' || categoryFilter !== 'all';
  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
  };

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header ───────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Wrench size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Scanner Fleet &amp; Runtime Governance
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
              <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
              {enabledCount}/{totalCount} Active
            </span>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Production Environment</span>
            <span>·</span>
            <span>{totalCount} Registered Engines</span>
            <span>·</span>
            <span>Execution Realm</span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Refresh Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          {/* Live WebSocket Stream Badge */}
          {isWsLive ? (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 text-indigo-400 text-xs font-semibold shadow-2xs cursor-default"
              title={lastEventAt ? `Live WebSocket Connected (Last Event: ${lastEventAt.toLocaleTimeString()})` : 'Live WebSocket Connected'}
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
              <span>Live Stream</span>
            </div>
          ) : (
            <div
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)] text-xs font-semibold shadow-2xs cursor-default"
              title="WebSocket disconnected, polling fallback active"
            >
              <span className="size-2 rounded-full bg-[var(--text-muted)]" />
              <span>Stream Offline</span>
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll ({isWsLive ? '60s' : '15s'})</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── Sub-navigation Tabs: Fleet Governance vs Tools Arsenal ── */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('fleet')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'fleet'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Layers size={14} />
          <span>Scanner Fleet Governance</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('arsenal')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'arsenal'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
          }`}
        >
          <Terminal size={14} />
          <span>Tools Arsenal &amp; Solo Runner</span>
        </button>
      </div>

      {activeTab === 'fleet' && (
        <>
          {/* ── 2. Telemetry KPI Cards (Click to filter) ─────────────────────── */}
          <ToolKpiCards
            totalCount={totalCount}
            enabledCount={enabledCount}
            maintenanceCount={maintenanceCount}
            disabledCount={disabledCount}
            statusFilter={statusFilter}
            onSelectStatusFilter={setStatusFilter}
          />

          {/* ── 3. Filters & Search Section ─────────────────────────────────── */}
          <section aria-labelledby="fleet-table-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 id="fleet-table-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
              <span className="size-2 rounded-full bg-blue-500" />
              Scanner Engine Fleet &amp; Runtime Configurations
            </h2>
            {hasActiveFilters && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Filtered: {statusFilter !== 'all' ? statusFilter.toUpperCase() : ''}{' '}
                {categoryFilter !== 'all' ? `· ${categoryFilter}` : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              Showing <strong className="text-[var(--text-primary)]">{filteredTools.length}</strong> of{' '}
              <strong className="text-[var(--text-primary)]">{totalCount}</strong> engines
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold underline underline-offset-2 cursor-pointer transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls Stack */}
        <div className="flex flex-col gap-3">
          {/* Top Row: Search + Status Segmented Controls */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Box */}
            <div className="relative flex-1 max-w-lg">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                placeholder="Search scanners by name, category, or engine ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Status Filter Segmented Controls (Active / Inactive / Maintenance / All) */}
            <div className="flex items-center gap-1 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs shrink-0 overflow-x-auto">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  statusFilter === 'all'
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <span>All Status</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${statusFilter === 'all' ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
                  {totalCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  statusFilter === 'active'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-emerald-400 hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <span className="size-1.5 rounded-full bg-emerald-400" />
                <span>Active Tools</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${statusFilter === 'active' ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-emerald-400'}`}>
                  {enabledCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('inactive')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  statusFilter === 'inactive'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-rose-400 hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <span className="size-1.5 rounded-full bg-rose-400" />
                <span>Inactive Tools</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${statusFilter === 'inactive' ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-rose-400'}`}>
                  {disabledCount}
                </span>
              </button>

              {maintenanceCount > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('maintenance')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    statusFilter === 'maintenance'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-amber-400 hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span className="size-1.5 rounded-full bg-amber-400" />
                  <span>Maintenance</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${statusFilter === 'maintenance' ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-amber-400'}`}>
                    {maintenanceCount}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Bottom Row: Dynamic Category Pills */}
          <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1.5 rounded-xl shadow-2xs overflow-x-auto">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-2 shrink-0 font-mono">
              Category:
            </span>

            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                categoryFilter === 'all'
                  ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <span>ALL</span>
              <span className="text-[10px] opacity-75 font-mono">({totalCount})</span>
            </button>

            {categories.map((cat) => {
              const count = categoryCounts[cat] || 0;
              const isSelected = categoryFilter.toLowerCase() === cat.toLowerCase();

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span>{cat.toUpperCase()}</span>
                  <span className={`text-[10px] font-mono px-1 rounded-sm ${isSelected ? 'bg-white/20 text-white' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 4. Scanner Fleet Table ────────────────────────────────────── */}
        <ToolFleetTable
          tools={filteredTools}
          isLoading={isLoading}
          error={error}
          onConfigureLimits={(tool) => {
            setEditingTool(tool);
            setMaxConcurrent(tool.custom_config?.max_concurrent ?? 5);
            setTimeoutSeconds(tool.custom_config?.timeout_seconds ?? 300);
          }}
          onRequestAction={(tool, action) => setConfirmDialog({ open: true, tool, action })}
          onQuickRun={handleQuickRunTool}
        />
      </section>
      </>
      )}

      {/* ── Arsenal Tab: Visual Catalog & Diagnostic Solo Execution ── */}
      {activeTab === 'arsenal' && (
        <section aria-labelledby="arsenal-catalog-title" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
            <div>
              <h2 id="arsenal-catalog-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
                <span className="size-2 rounded-full bg-emerald-500" />
                Security Tools Arsenal &amp; Diagnostic Runner
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Browse engine options and execute single-tool scans with tailored flags. Restricted to platform administrators.
              </p>
            </div>
            <div className="relative min-w-[260px]">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
              <input
                type="text"
                placeholder="Search tools by capability or engine ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
              />
            </div>
          </div>

          {arsenalLoading ? (
            <div className="flex items-center justify-center min-h-[250px] border border-[var(--border-default)] rounded-2xl bg-[var(--bg-card)]">
              <RefreshCw size={24} className="animate-spin text-indigo-500 mr-2" />
              <span className="text-xs text-[var(--text-muted)]">Loading Tools Arsenal catalog...</span>
            </div>
          ) : visibleArsenalCategories.length === 0 ? (
            <div className="text-center py-16 border border-[var(--border-default)] rounded-2xl bg-[var(--bg-card)]">
              <Wrench size={32} className="mx-auto text-[var(--text-muted)]/50 mb-2" />
              <p className="text-sm font-bold text-[var(--text-primary)]">No tools match your query</p>
              <p className="text-xs text-[var(--text-muted)]">Try adjusting your search terms or category filters.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {visibleArsenalCategories.map(([catName, catTools, isAdminDisabled]) => (
                <ToolsCategorySection
                  key={catName}
                  name={catName}
                  tools={catTools}
                  isAdminDisabled={isAdminDisabled}
                  onQuickRun={handleQuickRunEntry}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── 5. Edit Tool Limits Modal ───────────────────────────────────── */}
      {editingTool && (
        <ToolLimitsModal
          tool={editingTool}
          maxConcurrent={maxConcurrent}
          timeoutSeconds={timeoutSeconds}
          loading={updateToolMutation.isPending}
          onMaxConcurrentChange={setMaxConcurrent}
          onTimeoutSecondsChange={setTimeoutSeconds}
          onSave={handleSaveLimits}
          onClose={() => setEditingTool(null)}
        />
      )}

      {/* ── 6. Confirmation Modal ────────────────────────────────────────── */}
      <ActionConfirmModal
        open={confirmDialog.open}
        intent={
          confirmDialog.action === 'enable'
            ? 'success'
            : confirmDialog.action === 'disable'
            ? 'warning'
            : 'warning'
        }
        animation={confirmDialog.action === 'enable' ? undefined : 'toggle-off'}
        title={
          confirmDialog.action === 'enable'
            ? 'Enable Scanner Tool'
            : confirmDialog.action === 'disable'
            ? 'Disable Scanner Tool'
            : 'Set Tool to Maintenance'
        }
        description={
          confirmDialog.action === 'enable'
            ? `Re-enable scanner tool "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}". Tenants will immediately be able to launch scans with this tool.`
            : confirmDialog.action === 'disable'
            ? `Disable scanner tool "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}". All future scans requiring this tool will be prevented.`
            : `Set scanner tool "${confirmDialog.tool?.display_name || confirmDialog.tool?.tool_id}" to maintenance mode. New executions will be queued or paused.`
        }
        consequences={
          confirmDialog.action === 'enable'
            ? [
                { icon: 'gain' as const, text: 'Scanner tool will be enabled and available' },
                { icon: 'gain' as const, text: 'Tenants can immediately launch scans with this tool' },
                { icon: 'neutral' as const, text: 'Execution concurrency parameters are preserved' },
                { icon: 'neutral' as const, text: 'Tool status can be changed anytime' },
              ]
            : confirmDialog.action === 'disable'
            ? [
                { icon: 'lose' as const, text: 'Scanner tool will be immediately disabled' },
                { icon: 'lose' as const, text: 'Existing running containers will terminate' },
                { icon: 'lose' as const, text: 'Queued scans will be halted' },
                { icon: 'lose' as const, text: 'All future scans requiring this tool will be prevented' },
                { icon: 'neutral' as const, text: 'Tool can be re-enabled at any time' },
              ]
            : [
                { icon: 'lose' as const, text: 'New scan executions will be queued or paused' },
                { icon: 'neutral' as const, text: 'Running containers will continue to completion' },
                { icon: 'neutral' as const, text: 'Execution concurrency parameters are preserved' },
                { icon: 'neutral' as const, text: 'Tool can exit maintenance mode anytime' },
              ]
        }
        confirmLabel={
          confirmDialog.action === 'enable'
            ? 'Enable Tool'
            : confirmDialog.action === 'disable'
            ? 'Disable Tool'
            : 'Set Maintenance'
        }
        cancelLabel="Cancel"
        loading={updateToolMutation.isPending}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
        onOpenChange={(open) => !open && setConfirmDialog({ open: false })}
      />

      {/* ── 7. Solo Quick Run Modal ────────────────────────────────────── */}
      {quickRunTool && (
        <ToolsQuickRunModal
          tool={quickRunTool}
          targetInput={targetInput}
          setTargetInput={setTargetInput}
          launching={soloLaunching}
          onClose={() => setQuickRunTool(null)}
          onExecute={executeSoloScan}
        />
      )}
    </div>
  );
}
