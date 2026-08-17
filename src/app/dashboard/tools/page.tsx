'use client';
// src/app/dashboard/tools/page.tsx
// Cyber Arsenal & Scanner Module Registry — Hallmark Enterprise UI

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowClockwise,
  WarningCircle,
  Wrench,
  MagnifyingGlass,
  SlidersHorizontal,
  Play,
  X,
  ShieldCheck,
  Cpu,
  CheckCircle,
  HardDrives,
  Globe,
  Sparkle,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import { ToolEntry, CategorySection } from './tools-components';
import { useToast } from '@/contexts/toast-context';

interface GroupedToolsData {
  categories: Record<string, ToolEntry[]>;
  total: number;
}

interface AdminTool {
  tool_id: string;
  is_enabled: boolean;
}

const CATEGORY_ORDER = ['Web Scanner', 'Network', 'Recon', 'Email Security', 'CMS'];

type FilterState = 'all' | 'active' | 'inactive' | 'configurable';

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
      const grouped = await ptkClient.get<GroupedToolsData>('/api/v1/tools/grouped');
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

  // Global search shortcut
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

  // Build disabled tool entries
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

  // Build ordered categories from enabled tools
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

  // Apply search & filters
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

  const executeQuickScan = async () => {
    if (!quickRunTool || !targetInput.trim()) return;
    setLaunching(true);
    try {
      const res = await ptkClient.post('/api/v2/scans', {
        target: targetInput.trim(),
        tools: [quickRunTool.id],
      });
      const resData = res.data?.data ?? res.data;
      const scanId = resData?.id ?? resData?.scan_id ?? res.data?.scan_id ?? res.data?.id;
      toast.success(`Scan launched with ${quickRunTool.label}!`);
      setQuickRunTool(null);
      if (scanId) router.push(`/dashboard/scans/${scanId}`);
    } catch {
      toast.error('Failed to launch scan');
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
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            padding: '14px 18px',
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
          }}
        >
          {[
            { label: 'Total Modules', value: totalTools, icon: <Cpu size={16} color="var(--text-muted)" />, color: 'var(--text-primary)' },
            { label: 'Active Engines', value: totalEnabled, icon: <ShieldCheck size={16} color="var(--status-success)" />, color: 'var(--status-success)' },
            { label: 'Configurable', value: totalConfigurable, icon: <SlidersHorizontal size={16} color="var(--accent-primary)" />, color: 'var(--accent-primary)' },
            { label: 'Categories', value: categoryCount, icon: <Globe size={16} color="var(--text-muted)" />, color: 'var(--text-primary)' },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '8px 12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {stat.icon}
              </div>
              <div>
                <p
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: 'var(--text-muted)',
                    margin: '0 0 2px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                  }}
                >
                  {stat.label}
                </p>
                <p style={{ fontSize: 16, fontWeight: 700, color: stat.color, margin: 0 }}>
                  {stat.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filter Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Search bar */}
          <div
            style={{
              position: 'relative',
              flex: '1 1 260px',
              maxWidth: 420,
            }}
          >
            <MagnifyingGlass
              size={14}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              id="tools-search-input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools by name, port, CVE, or capability (Press '/' to focus)..."
              style={{
                width: '100%',
                height: 36,
                padding: '0 32px 0 34px',
                fontSize: 12,
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                outline: 'none',
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Status filter pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'configurable', label: 'Configurable' },
              { id: 'inactive', label: 'Inactive' },
            ].map((f) => {
              const isActive = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id as FilterState)}
                  style={{
                    padding: '5px 12px',
                    fontSize: 11,
                    fontWeight: isActive ? 600 : 500,
                    borderRadius: 'var(--radius-pill)',
                    border: `1px solid ${isActive ? 'var(--accent-border)' : 'var(--border-default)'}`,
                    backgroundColor: isActive ? 'var(--accent-subtle)' : 'var(--bg-card)',
                    color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category quick filter chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            style={{
              padding: '4px 10px',
              fontSize: 11,
              fontWeight: categoryFilter === 'all' ? 700 : 500,
              borderRadius: 'var(--radius-sm)',
              border: `1px solid ${categoryFilter === 'all' ? 'var(--accent-primary)' : 'var(--border-default)'}`,
              backgroundColor: categoryFilter === 'all' ? 'var(--accent-primary)' : 'var(--bg-card)',
              color: categoryFilter === 'all' ? 'var(--text-inverse)' : 'var(--text-secondary)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            All Categories
          </button>

          {CATEGORY_ORDER.map((cat) => {
            const count = data?.categories[cat]?.length ?? 0;
            const isCatActive = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: isCatActive ? 600 : 500,
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${isCatActive ? 'var(--accent-border)' : 'var(--border-default)'}`,
                  backgroundColor: isCatActive ? 'var(--accent-subtle)' : 'var(--bg-card)',
                  color: isCatActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{cat}</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    color: isCatActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                  }}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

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
      {quickRunTool && (
        <div
          onClick={() => setQuickRunTool(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            backgroundColor: 'rgba(0,0,0,0.6)',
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
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-lg)',
              maxWidth: 440,
              width: '100%',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-modal)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Play size={14} weight="fill" color="var(--accent-primary)" />
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Launch {quickRunTool.label} Scan
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQuickRunTool(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 2 }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: 'var(--text-muted)',
                    marginBottom: 6,
                  }}
                >
                  Target Host / Domain / IP
                </label>
                <input
                  type="text"
                  autoFocus
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && targetInput.trim()) executeQuickScan();
                  }}
                  placeholder="e.g. example.com or 192.168.1.1"
                  style={{
                    width: '100%',
                    height: 40,
                    padding: '0 14px',
                    fontSize: 13,
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-primary)',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setQuickRunTool(null)}
                  style={{
                    padding: '7px 14px',
                    fontSize: 12,
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={launching || !targetInput.trim()}
                  onClick={executeQuickScan}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 18px',
                    fontSize: 12,
                    fontWeight: 600,
                    borderRadius: 'var(--radius-sm)',
                    border: 'none',
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--text-inverse)',
                    cursor: launching || !targetInput.trim() ? 'not-allowed' : 'pointer',
                    opacity: launching || !targetInput.trim() ? 0.6 : 1,
                  }}
                >
                  <Play size={12} weight="fill" />
                  {launching ? 'Launching…' : 'Start Scan'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
