'use client';
// src/app/dashboard/bulk-scans/bulk-scans-page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { BulkScanRow, BulkScanRowComponent } from './bulk-scan-row';
import { Layers, Zap, Sparkles, CheckCircle2, Lock, ArrowRight, ShieldCheck, Database, FileSpreadsheet } from 'lucide-react';

export function BulkScansPage() {
  const { isEntitled, isLoading } = useEntitlement('bulk_scans');

  if (isLoading) {
    return (
      <div className="p-12 flex items-center justify-center">
        <div className="h-7 w-7 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isEntitled) {
    return <BulkScansLockedPreview />;
  }

  return <BulkScansContent />;
}

function BulkScansLockedPreview() {
  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fadeUp">
      {/* ── Top Enterprise Header Card ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
              <Layers size={20} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
                  Bulk &amp; Multi-Target Scans
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] font-bold text-[var(--text-secondary)] shadow-2xs">
                  ENTERPRISE / PRO CAPABILITY
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1 m-0 leading-normal">
                Execute distributed vulnerability assessments across entire IP subnets, CIDR ranges, and multi-domain perimeters.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/dashboard/org-settings?tab=billing"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs no-underline"
            >
              <Zap size={13} className="fill-current" />
              <span>Unlock Bulk Engine</span>
            </Link>
          </div>
        </div>

        {/* Capability Metrics Preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 mt-5 border-t border-[var(--border-subtle)]">
          {[
            { label: 'Parallel Nodes', value: 'Up to 50x', sub: 'Concurrent scanning worker threads', icon: Zap },
            { label: 'Target Scope', value: 'CIDR /24', sub: 'Subnets, host batches & text lists', icon: Database },
            { label: 'Export Engine', value: 'PDF & CSV', sub: 'Executive aggregated audit reports', icon: FileSpreadsheet },
            { label: 'Vulnerability Detection', value: 'Multi-Tool', sub: 'Nuclei, Nmap, SSL, Subfinder', icon: ShieldCheck },
          ].map((m, i) => {
            const Icon = m.icon;
            return (
              <div key={i} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
                <div className="flex items-center gap-2 text-[var(--accent-primary)] mb-1">
                  <Icon size={14} />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{m.label}</span>
                </div>
                <span className="text-base sm:text-lg font-black text-[var(--text-primary)] block font-mono">{m.value}</span>
                <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">{m.sub}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Main Upgrade Showcase Box ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-8 sm:p-12 shadow-sm text-center relative overflow-hidden flex flex-col items-center">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-48 bg-[var(--accent-primary)]/10 blur-3xl pointer-events-none rounded-full" />

        <div className="relative mb-5">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center shadow-xs">
            <Lock size={28} strokeWidth={2.2} />
          </div>
          <span className="absolute -bottom-1 -right-1 p-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary)] shadow-2xs">
            <Sparkles size={13} />
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] mb-3">
          <span>Pro Tier Subscription Required</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
          Scale Vulnerability Audits Across Your Entire Perimeter
        </h2>
        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-xl mx-auto leading-relaxed">
          Upgrade your organization subscription to launch distributed perimeter sweeps, scan hundreds of IP addresses and web applications simultaneously, and generate aggregated compliance reports.
        </p>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl mt-8 mb-8 text-left">
          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[var(--status-success)]/15 text-[var(--status-success)] flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={13} />
              </span>
              <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Batch Target Processing</h3>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed pl-7">
              Paste raw lists of up to 500 domains or upload discovery CSV/TXT files to launch unified scans with 1 click.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[var(--status-success)]/15 text-[var(--status-success)] flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={13} />
              </span>
              <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Orchestrated DAST Pipeline</h3>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed pl-7">
              Distributed worker instances execute parallel port audits, SSL posture checks, and CVE vulnerability scanners.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-5 h-5 rounded-full bg-[var(--status-success)]/15 text-[var(--status-success)] flex items-center justify-center flex-shrink-0">
                <CheckCircle2 size={13} />
              </span>
              <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Unified Batch Analytics</h3>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed pl-7">
              Get combined severity heatmaps, deduplicated finding tallies, and exportable executive compliance reports.
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
          <Link
            href="/dashboard/org-settings?tab=billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs font-bold transition-all shadow-xs no-underline"
          >
            <span>Upgrade to Pro Plan</span>
            <ArrowRight size={14} />
          </Link>
          <Link
            href="/dashboard/org-settings?tab=billing"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] text-xs font-bold transition-all no-underline shadow-2xs"
          >
            <span>Compare Organization Tiers</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
      <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
        {label}
      </div>
      <div className={`text-2xl font-black font-mono ${color ? '' : 'text-[var(--text-primary)]'}`} style={color ? { color } : undefined}>
        {value}
      </div>
    </div>
  );
}

const FILTER_TABS = [
  { key: 'all',       label: 'All'       },
  { key: 'running',   label: 'Running'   },
  { key: 'completed', label: 'Completed' },
  { key: 'failed',    label: 'Failed'    },
];

const card: React.CSSProperties = {
  backgroundColor: 'var(--bg-card)',
  border: '1px solid var(--border-default)',
  borderRadius: 'var(--radius-md)',
};

function BulkScansContent() {
  const router = useRouter();

  const [bulkScans,    setBulkScans]    = useState<BulkScanRow[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [fetchError,   setFetchError]   = useState('');
  const [total,        setTotal]        = useState(0);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search,       setSearch]       = useState('');

  const fetchBulkScans = useCallback(async () => {
    try {
      const res = await bulkScansAPI.list({ limit: 50, offset: 0 });
      setBulkScans(res.items);
      setFetchError('');
      setTotal(res.total);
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
