'use client';
// src/app/dashboard/bulk-scans/bulk-scans-page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { BulkScanRow, BulkScanRowComponent, timeAgo } from './bulk-scan-row';

const card: React.CSSProperties = {
  backgroundColor: 'var(--bg-card)',
  border: '1px solid var(--border-default)',
  borderRadius: 2,
};

const FILTER_TABS = [
  { key: 'all',       label: 'All'       },
  { key: 'running',   label: 'Running'   },
  { key: 'completed', label: 'Completed' },
  { key: 'failed',    label: 'Failed'    },
];

function StatCard({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <div style={{ ...card, padding: '16px 20px' }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8, fontFamily: 'var(--font-sans)' }}>
        {label}
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, color: color ?? 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
        {value}
      </div>
    </div>
  );
}

export function BulkScansPage() {
  const router = useRouter();
  const { user, hasFeature } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [bulkScans,    setBulkScans]    = useState<BulkScanRow[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [fetchError,   setFetchError]   = useState('');
  const [total,        setTotal]        = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search,       setSearch]       = useState('');

  const fetchBulkScans = useCallback(async () => {
    try {
      const res  = await ptkClient.get('/api/v1/bulk-scans', { params: { limit: 50, offset: 0 } });
      const data = res.data;
      const list: BulkScanRow[] = Array.isArray(data)
        ? data
        : data?.items ?? data?.bulk_scans ?? [];
      setBulkScans(list);
      setFetchError('');
      setTotal(data?.total ?? list.length);
    } catch {
      setFetchError('Failed to load bulk scans.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchBulkScans(); }, [fetchBulkScans]);

  useEffect(() => {
    const hasActive = bulkScans.some(b => b.status === 'running' || b.status === 'queued');
    if (!hasActive) return;
    const t = setInterval(fetchBulkScans, 5000);
    return () => clearInterval(t);
  }, [bulkScans, fetchBulkScans]);

  const activeCount    = bulkScans.filter(b => b.status === 'running' || b.status === 'queued').length;
  const completedCount = bulkScans.filter(b => b.status === 'completed').length;
  const failedCount    = bulkScans.filter(b => b.status === 'failed').length;
  const totalFindings  = bulkScans.reduce((s, b) => s + (b.total_findings ?? 0), 0);

  const filtered = bulkScans.filter(b => {
    if (statusFilter !== 'all' && b.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!b.parent_target?.toLowerCase().includes(q) && !b.id.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  if (!isAdmin && !hasFeature('bulk_scans')) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Bulk Scans not available</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Contact your admin to enable this feature.</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', fontFamily: 'var(--font-sans)' }}>
      <style>{`
        @media (max-width: 599px) {
          .bsl-stats  { grid-template-columns: repeat(2, 1fr) !important; }
          .bsl-filter { flex-direction: column !important; align-items: stretch !important; }
          .bsl-search { margin-left: 0 !important; }
          .bsl-search input { width: 100% !important; min-width: 0 !important; }
          .bsl-col-tools { display: none !important; }
          .bsl-col-date  { display: none !important; }
        }
        @media (max-width: 400px) {
          .bsl-col-findings { display: none !important; }
        }
      `}</style>

      {/* Page header */}
      <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>
              Bulk Scans
            </h1>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
              {loading ? 'Loading...' : `${total} batch${total !== 1 ? 'es' : ''} · multi-target scan groups`}
            </p>
          </div>
          <Link
            href="/dashboard/scans/new?mode=bulk"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 12, fontWeight: 600, borderRadius: 2, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', textDecoration: 'none', fontFamily: 'var(--font-sans)', flexShrink: 0 }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.8')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
          >
            + New Bulk Scan
          </Link>
        </div>
      </div>

      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>

        {/* Stats strip */}
        {!loading && bulkScans.length > 0 && (
          <div className="bsl-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            <StatCard label="Total"     value={total}         />
            <StatCard label="Active"    value={activeCount}    color={activeCount > 0 ? 'var(--status-warning)' : undefined} />
            <StatCard label="Completed" value={completedCount} color={completedCount > 0 ? 'var(--accent-primary)' : undefined} />
            <StatCard label="Findings"  value={totalFindings}  color={totalFindings > 0 ? 'var(--sev-high-text)' : undefined} />
          </div>
        )}

        {/* Filter + search bar */}
        {!loading && bulkScans.length > 0 && (
          <div className="bsl-filter" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {FILTER_TABS.map(tab => {
              const active = statusFilter === tab.key;
              return (
                <button key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  style={{ padding: '5px 14px', fontSize: 12, fontWeight: active ? 600 : 400, borderRadius: 2, cursor: 'pointer', fontFamily: 'var(--font-sans)', color: active ? 'var(--accent-primary)' : 'var(--text-muted)', backgroundColor: active ? 'var(--accent-subtle)' : 'transparent', border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border-default)'}`, transition: 'all 0.1s' }}>
                  {tab.label}
                  {tab.key !== 'all' && (
                    <span style={{ marginLeft: 6, fontSize: 11, color: active ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                      {tab.key === 'running'   ? activeCount
                       : tab.key === 'completed' ? completedCount
                       : failedCount}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="bsl-search" style={{ marginLeft: 'auto' }}>
              <input
                type="text"
                placeholder="Search by target or ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ padding: '5px 12px', fontSize: 12, borderRadius: 2, fontFamily: 'var(--font-sans)', color: 'var(--text-primary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', outline: 'none', minWidth: 220, width: '100%', boxSizing: 'border-box' }}
              />
            </div>
          </div>
        )}

        {/* Table card */}
        <div style={card}>
          {/* Table bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: '1px solid var(--border-default)' }}>
            <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>
              {loading ? 'Loading...' : `${filtered.length}${filtered.length !== bulkScans.length ? ` of ${bulkScans.length}` : ''} batch${filtered.length !== 1 ? 'es' : ''}`}
            </span>
            <button
              onClick={fetchBulkScans}
              style={{ fontSize: 12, padding: '4px 12px', borderRadius: 2, cursor: 'pointer', fontFamily: 'var(--font-sans)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
            >
              ↻ Refresh
            </button>
          </div>

          {/* Loading skeleton */}
          {loading && (
            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[...Array(4)].map((_, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16 }} className="animate-pulse">
                  <div style={{ height: 12, width: 160, borderRadius: 2, backgroundColor: 'var(--border-default)' }} />
                  <div style={{ height: 20, width: 80, borderRadius: 2, backgroundColor: 'var(--border-default)' }} />
                  <div style={{ height: 12, flex: 1, borderRadius: 2, backgroundColor: 'var(--border-default)' }} />
                  <div style={{ height: 12, width: 60, borderRadius: 2, backgroundColor: 'var(--border-default)' }} />
                </div>
              ))}
            </div>
          )}

          {/* Fetch error */}
          {!loading && fetchError && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '16px 20px', backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)', borderRadius: 4, margin: '16px 24px' }}>
              <span style={{ fontSize: 12, color: 'var(--danger)', fontFamily: 'var(--font-sans)' }}>⚠ {fetchError}</span>
              <button onClick={fetchBulkScans} style={{ fontSize: 11, fontWeight: 600, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Retry →</button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !fetchError && bulkScans.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: 8 }}>
              <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', marginBottom: 4 }}>No bulk scans yet</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', marginBottom: 16 }}>
                Select Bulk mode in the new scan wizard to scan multiple targets at once.
              </p>
              <Link
                href="/dashboard/scans/new?mode=bulk"
                style={{ fontSize: 12, fontWeight: 600, padding: '8px 20px', borderRadius: 2, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}
              >
                Run your first bulk scan →
              </Link>
            </div>
          )}

          {/* No results (filter) */}
          {!loading && bulkScans.length > 0 && filtered.length === 0 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>No batches match the current filter</p>
            </div>
          )}

          {/* Table */}
          {!loading && filtered.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                    {[
                      { h: 'Targets',  cls: '' },
                      { h: 'Status',   cls: '' },
                      { h: 'Findings', cls: 'bsl-col-findings' },
                      { h: 'Tools',    cls: 'bsl-col-tools' },
                      { h: 'Date',     cls: 'bsl-col-date' },
                      { h: '',         cls: '' },
                    ].map(({ h, cls }, i) => (
                      <th key={i} className={cls} style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((b, idx) => (
                    <BulkScanRowComponent
                      key={b.id}
                      scan={b}
                      isLast={idx === filtered.length - 1}
                      onRowClick={id => router.push(`/dashboard/scans/bulk/${encodeURIComponent(id)}`)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
