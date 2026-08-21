'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowClockwise,
  WarningCircle,
  Wrench,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import { ToolEntry, CategorySection } from './tools-components';
import { useToast } from '@/contexts/toast-context';
import { ToolsStatsHud } from '@/components/tools/ToolsStatsHud';
import { ToolsFilterControls, type FilterState } from '@/components/tools/ToolsFilterControls';
import { ToolsQuickRunModal } from '@/components/tools/ToolsQuickRunModal';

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

  const fetchTools = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const grouped = await ptkClient.get<GroupedToolsData>(API.TOOLS.GROUPED);
      setData(grouped.data);
    } catch {
      setError('Failed to load tool catalog');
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
  }, [toast]);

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
    } catch (err: any) {
      const msg = err?.error?.detail || err?.message || 'Failed to launch scan';
      toast.error(msg);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        padding: 'clamp(16px, 3vw, 24px)',
        minHeight: '100%',
        background: 'var(--bg-base)',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <h1
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: 'var(--text-primary)',
                margin: 0,
                letterSpacing: '-0.01em',
              }}
            >
              Security Tool Arsenal
            </h1>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                fontFamily: 'var(--font-mono)',
                color: 'var(--accent-primary)',
                backgroundColor: 'var(--accent-subtle)',
                border: '1px solid var(--accent-border)',
                borderRadius: 'var(--radius-pill)',
                padding: '2px 8px',
              }}
            >
              {totalEnabled} Engine{totalEnabled !== 1 ? 's' : ''} Online
            </span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            Unified execution framework for network reconnaissance, web vulnerability testing, and compliance scanners.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => fetchTools(true)}
            disabled={refreshing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              fontSize: 12,
              fontWeight: 500,
              transition: 'all var(--transition-fast)',
              opacity: refreshing ? 0.6 : 1,
            }}
          >
            <ArrowClockwise size={13} className={refreshing ? 'animate-spin' : ''} />
            Sync Registry
          </button>
        </div>
      </div>

      {/* Stats HUD */}
      {data && (
        <ToolsStatsHud
          totalTools={totalTools}
          totalEnabled={totalEnabled}
          totalConfigurable={totalConfigurable}
          categoryCount={categoryCount}
        />
      )}

      {/* Search & Filter Controls */}
      <ToolsFilterControls
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        categoryOrder={CATEGORY_ORDER}
        categories={data?.categories}
      />

      {/* Loading Skeletons */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {[4, 3, 2].map((count, gi) => (
            <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="ptk-skeleton" style={{ width: 120, height: 16, borderRadius: 4 }} />
              <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
                {[...Array(count)].map((_, i) => (
                  <div key={i} className="ptk-skeleton" style={{ height: 160, borderRadius: 'var(--radius-lg)' }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '16px 20px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--sev-critical-border)',
            backgroundColor: 'var(--sev-critical-bg)',
          }}
        >
          <WarningCircle size={18} color="var(--sev-critical)" />
          <span style={{ fontSize: 13, color: 'var(--sev-critical)', flex: 1 }}>{error}</span>
          <button
            type="button"
            onClick={() => fetchTools()}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Categories Grid */}
      {!loading && !error && visibleCategories.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {visibleCategories.map(([name, tools, isDisabled]) => (
            <CategorySection
              key={name}
              name={name}
              tools={tools}
              allDisabled={isDisabled}
              onQuickRun={handleQuickRun}
            />
          ))}
        </div>
      )}

      {/* Empty Search State */}
      {!loading && !error && visibleCategories.length === 0 && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '60px 20px',
            gap: 12,
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg)',
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <Wrench size={22} color="var(--text-muted)" />
          </div>
          <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
            No tools match your current filter criteria
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setCategoryFilter('all');
            }}
            style={{
              padding: '6px 16px',
              fontSize: 12,
              fontWeight: 600,
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--accent-primary)',
              cursor: 'pointer',
            }}
          >
            Reset all filters
          </button>
        </div>
      )}

      {/* Quick Run Target Preflight Modal */}
      <ToolsQuickRunModal
        tool={quickRunTool}
        targetInput={targetInput}
        setTargetInput={setTargetInput}
        launching={launching}
        onClose={() => setQuickRunTool(null)}
        onExecute={executeQuickScan}
      />
    </div>
  );
}
