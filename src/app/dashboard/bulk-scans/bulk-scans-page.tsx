'use client';
// src/app/dashboard/bulk-scans/bulk-scans-page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { BulkScanRow, BulkScanRowComponent } from './bulk-scan-row';
import { Layers, Zap, Sparkles, CheckCircle2, Lock, ArrowRight, ShieldCheck, Database, FileSpreadsheet, Play, RefreshCw, Search, X } from 'lucide-react';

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

const FILTER_TABS = [
  { key: 'all',       label: 'All'       },
  { key: 'running',   label: 'Running'   },
  { key: 'completed', label: 'Completed' },
  { key: 'failed',    label: 'Failed'    },
];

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

  const hasFilters = statusFilter !== 'all' || search.trim().length > 0;

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fadeUp">
      {/* ── Top Enterprise Header Card ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
              <Layers size={24} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                  Bulk Multi-Target Scans
                </h1>
                <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] font-mono text-xs font-bold text-[var(--accent-primary-text)] shadow-2xs">
                  {total} Active Batch{total !== 1 ? 'es' : ''}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                Execute distributed multi-target sweeps, paste batch CIDR ranges, and analyze unified severity posture.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start lg:self-auto flex-shrink-0">
            <button
              type="button"
              onClick={fetchBulkScans}
              className="inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            <Link
              href="/dashboard/scans/new?mode=bulk"
              className="inline-flex items-center justify-center gap-2 h-11 px-6 text-xs sm:text-sm font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer whitespace-nowrap shadow-md shadow-[var(--accent-primary)]/20 no-underline"
            >
              <Play size={14} className="fill-current" />
              <span>New Bulk Batch</span>
            </Link>
          </div>
        </div>

        {/* 4-Metric Capability Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-[var(--border-subtle)]">
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
              Total Batches
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-[var(--text-primary)] tracking-tight">
              {total}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
              Active Running
            </div>
            <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${activeCount > 0 ? 'text-[var(--status-warning)]' : 'text-[var(--text-primary)]'}`}>
              {activeCount}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
              Completed Sweeps
            </div>
            <div className="text-2xl sm:text-3xl font-black font-mono text-[var(--status-success)] tracking-tight">
              {completedCount}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
              Identified Findings
            </div>
            <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${totalFindings > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-primary)]'}`}>
              {totalFindings}
            </div>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Controls ────────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-lg w-full">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Search by parent target or batch ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 pl-11 pr-10 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-mono outline-none transition-all shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto overflow-x-auto max-w-full">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60'
                }`}
              >
                <span>{tab.label}</span>
                {tab.key !== 'all' && (
                  <span
                    className={`px-2 py-0.2 rounded-full text-xs font-mono font-bold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {tab.key === 'running'
                      ? activeCount
                      : tab.key === 'completed'
                      ? completedCount
                      : failedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Bulk Batches Table Container ────────────────────────────────────── */}
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
        {/* Fetch Error Banner */}
        {!loading && fetchError && (
          <div className="p-4 bg-[var(--status-error-bg)] border-b border-[var(--danger-border)] flex items-center justify-between gap-4">
            <span className="text-xs font-semibold text-[var(--danger)]">⚠️ {fetchError}</span>
            <button
              onClick={fetchBulkScans}
              className="text-xs font-bold text-[var(--danger)] hover:underline cursor-pointer bg-transparent border-none"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 animate-pulse py-2 border-b border-[var(--border-subtle)] last:border-none">
                <div className="h-5 w-48 bg-[var(--bg-elevated)] rounded-md" />
                <div className="h-5 w-24 bg-[var(--bg-elevated)] rounded-full" />
                <div className="h-5 flex-1 bg-[var(--bg-elevated)] rounded-md" />
                <div className="h-5 w-20 bg-[var(--bg-elevated)] rounded-md" />
              </div>
            ))}
          </div>
        )}

        {/* Zero State — Full Width Security Launchpad */}
        {!loading && !fetchError && bulkScans.length === 0 && (
          <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-5 shadow-xs">
              <Layers size={32} strokeWidth={2.2} />
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              No Bulk Scan Batches Executed Yet
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-lg mx-auto leading-relaxed">
              Launch orchestrated multi-target security sweeps across hundreds of endpoints, domains, or subnets simultaneously.
            </p>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl text-left">
              <Link
                href="/dashboard/scans/new?mode=bulk"
                className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
              >
                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary)] w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <FileSpreadsheet size={20} />
                </div>
                <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                  Upload Target List / CSV
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                  Paste up to 500 domain targets or upload structured CSV lists for parallel vulnerability auditing.
                </p>
                <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 mt-4">
                  <span>Import Targets</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>

              <Link
                href="/dashboard/scans/new?mode=bulk&preset=recon"
                className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
              >
                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-info)] w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Zap size={20} />
                </div>
                <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                  Fast Perimeter Recon
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                  Run distributed port discovery, tech stack fingerprinting, and TLS ciphers across multiple apex domains.
                </p>
                <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 mt-4">
                  <span>Start Recon Batch</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>

              <Link
                href="/dashboard/scans/new?mode=bulk&preset=full"
                className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
              >
                <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-success)] w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <ShieldCheck size={20} />
                </div>
                <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                  Enterprise Vulnerability Sweep
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                  Execute comprehensive CVE scanning and web application security auditing across all external assets.
                </p>
                <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 mt-4">
                  <span>Launch Deep Audit</span>
                  <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            </div>
          </div>
        )}

        {/* Filtered Empty State */}
        {!loading && bulkScans.length > 0 && filtered.length === 0 && (
          <div className="p-10 flex flex-col items-center justify-center text-center">
            <p className="text-sm font-bold text-[var(--text-primary)] m-0">No Batches Match Your Filter</p>
            <p className="text-xs text-[var(--text-muted)] mt-1 m-0">Try clearing search filters or selecting All Batches.</p>
          </div>
        )}

        {/* Table Render */}
        {!loading && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                  {['TARGETS / SCOPE', 'STATUS', 'FINDINGS', 'ACTIVE MODULES', 'CREATED', ''].map((h, i) => (
                    <th
                      key={i}
                      className="px-6 py-3.5 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.map((b, idx) => (
                  <BulkScanRowComponent
                    key={b.id}
                    scan={b}
                    isLast={idx === filtered.length - 1}
                    onRowClick={(id) => router.push(`/dashboard/scans/bulk/${encodeURIComponent(id)}`)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
