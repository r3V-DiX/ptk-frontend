'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, AlertTriangle, Wrench } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { ToolEntry, CategorySection } from './tools-components';

interface GroupedToolsData {
  categories: Record<string, ToolEntry[]>;
  total: number;
}

interface AdminTool {
  tool_id: string;
  is_enabled: boolean;
}

const CATEGORY_ORDER = ['Web Scanner', 'Network', 'Recon', 'Email Security', 'CMS'];

type FilterState = 'all' | 'active' | 'inactive';

export default function ToolsPage() {
  const [data, setData] = useState<GroupedToolsData | null>(null);
  const [disabledTools, setDisabledTools] = useState<AdminTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterState>('all');

  const fetchTools = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const grouped = await ptkClient.get<GroupedToolsData>('/api/v1/tools/grouped');
      setData(grouped.data);
    } catch {
      setError('Failed to load tools');
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
      return;
    }

    // Try admin endpoint for disabled tools — fails silently for non-admins
    try {
      const adminRes = await ptkClient.get<AdminTool[]>('/api/v1/admin/tools/');
      const adminData = adminRes.data;
      const list = Array.isArray(adminData) ? adminData : ((adminData as any)?.items ?? []);
      setDisabledTools(list.filter((t: AdminTool) => !t.is_enabled));
    } catch {
      setDisabledTools([]);
    }

    if (isRefresh) setRefreshing(false);
    else setLoading(false);
  }, []);

  useEffect(() => { fetchTools(); }, [fetchTools]);

  const allEnabledTools = data ? Object.values(data.categories).flat() : [];
  const totalEnabled = allEnabledTools.filter(t => t.enabled).length;

  // Build disabled tool entries for display
  const enabledIds = new Set(allEnabledTools.map(t => t.id));
  const disabledEntries: ToolEntry[] = disabledTools
    .filter(dt => !enabledIds.has(dt.tool_id))
    .map(dt => ({
      id: dt.tool_id,
      label: dt.tool_id,
      description: 'This tool is currently disabled by an administrator.',
      category: 'Disabled',
      report_color: '',
      report_icon: '',
      has_options: false,
      enabled: false,
    }));

  const totalTools = allEnabledTools.length + disabledEntries.length;
  const categoryCount = data ? Object.keys(data.categories).length : 0;
  const totalConfigurable = allEnabledTools.filter(t => t.has_options).length;

  // Build ordered categories from enabled tools
  const orderedCategories: [string, ToolEntry[]][] = [];
  if (data) {
    for (const cat of CATEGORY_ORDER) {
      if (data.categories[cat]) orderedCategories.push([cat, data.categories[cat]]);
    }
    for (const cat of Object.keys(data.categories)) {
      if (!CATEGORY_ORDER.includes(cat)) orderedCategories.push([cat, data.categories[cat]]);
    }
  }

  // Apply filter
  const visibleCategories: [string, ToolEntry[], boolean][] = [];
  if (filter !== 'inactive') {
    for (const [name, tools] of orderedCategories) {
      visibleCategories.push([name, tools, false]);
    }
  }
  if (filter !== 'active' && disabledEntries.length > 0) {
    visibleCategories.push(['Disabled', disabledEntries, true]);
  }

  const filterPill = (val: FilterState, label: string) => (
    <button
      key={val}
      onClick={() => setFilter(val)}
      style={{
        padding: '6px 14px', fontSize: 12, fontWeight: 500,
        borderRadius: 'var(--radius-pill)',
        cursor: 'pointer', transition: 'all var(--transition-fast)',
        border: `1px solid ${filter === val ? 'var(--accent-border)' : 'var(--border-default)'}`,
        color: filter === val ? 'var(--accent-primary)' : 'var(--text-muted)',
        backgroundColor: filter === val ? 'var(--accent-subtle)' : 'transparent',
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: 'clamp(16px, 3vw, 24px)', minHeight: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px 0' }}>
            Tools
          </h1>
          {data && (
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
              {totalTools} tools &middot; {totalEnabled} active
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => fetchTools(true)}
          disabled={refreshing}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '8px 12px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)',
            backgroundColor: 'transparent', cursor: 'pointer',
            color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', fontSize: 12,
            transition: 'all var(--transition-fast)', opacity: refreshing ? 0.5 : 1,
          }}
        >
          <RefreshCw size={13} style={refreshing ? { animation: 'spin 1s linear infinite' } : undefined} />
          Refresh
        </button>
      </div>

      {/* Stats strip */}
      {data && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, padding: '12px 20px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
          {[
            { label: 'Total Tools', value: totalTools, color: 'var(--text-primary)' },
            { label: 'Active', value: totalEnabled, color: 'var(--status-success)' },
            { label: 'Configurable', value: totalConfigurable, color: 'var(--accent-primary)' },
            { label: 'Categories', value: categoryCount, color: 'var(--text-muted)' },
          ].map((stat, i) => (
            <React.Fragment key={stat.label}>
              {i > 0 && <div style={{ width: 1, height: 28, backgroundColor: 'var(--border-default)', margin: '0 20px', flexShrink: 0 }} />}
              <div style={{ flex: 1, textAlign: 'center' }}>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', margin: '0 0 2px 0', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {stat.label}
                </p>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 18, fontWeight: 700, color: stat.color, margin: 0 }}>
                  {stat.value}
                </p>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Filter toggle */}
      {!loading && !error && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {filterPill('all', 'All')}
          {filterPill('active', 'Active')}
          {filterPill('inactive', 'Inactive')}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {[5, 3, 2].map((count, gi) => (
            <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="skeleton" style={{ width: 80, height: 14 }} />
                <div style={{ flex: 1, height: 1, backgroundColor: 'var(--border-default)' }} />
              </div>
              <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
                {[...Array(count)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 120, borderRadius: 'var(--radius-md)' }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--status-error-bg)' }}>
          <AlertTriangle size={16} color="var(--danger)" />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--danger)', flex: 1 }}>{error}</span>
          <button
            type="button"
            onClick={() => fetchTools()}
            style={{ padding: '6px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--danger-border)', backgroundColor: 'transparent', color: 'var(--danger)', fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Categories */}
      {!loading && !error && data && visibleCategories.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {visibleCategories.map(([name, tools, isDisabled]) => (
            <CategorySection key={name} name={name} tools={tools} allDisabled={isDisabled} />
          ))}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && data && visibleCategories.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '60px 20px', gap: 12 }}>
          <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
            <Wrench size={20} color="var(--text-muted)" />
          </div>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 500, color: 'var(--text-primary)', margin: 0 }}>No tools match this filter</p>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Try switching to &ldquo;All&rdquo; to see everything</p>
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
