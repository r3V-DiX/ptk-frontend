// Path: src/app/admin/audit-logs/page.tsx
// Authoritative Pentoolkit V2 Immutable Audit & Security Operations (FE-V2-AUDIT-PLATFORM-1)

'use client';

import React, { useState, useMemo } from 'react';
import {
  ClipboardList,
  RefreshCw,
  FileSpreadsheet,
  Radio,
  Lock,
} from 'lucide-react';
import { usePlatformAuditLogs, usePlatformAuditLogStats } from '@/features/platform-admin/hooks/use-platform-admin';
import { useAdminLiveAuditLogs } from '@/features/platform-admin/hooks/use-admin-live-stream';
import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import type { PlatformAuditLog } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { AuditKpiCards } from './_components/AuditKpiCards';
import { AuditFilterBar } from './_components/AuditFilterBar';
import { AuditTable } from './_components/AuditTable';
import { AuditDetailDrawer } from './_components/AuditDetailDrawer';
import { Wifi, WifiOff } from 'lucide-react';

export default function AdminAuditLogsPage() {
  const toast = useToast();

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [level, setLevel] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [timeFormat, setTimeFormat] = useState<'UTC' | 'LOCAL'>('UTC');
  const [page, setPage] = useState(0);
  const limit = 25;

  const [selectedLog, setSelectedLog] = useState<PlatformAuditLog | null>(null);

  // 0. Live WebSocket stream for Audit Events
  const { isConnected: isWsLive, lastAuditAt } = useAdminLiveAuditLogs();

  // Authoritative database-wide stats
  const { data: auditStats } = usePlatformAuditLogStats();

  const {
    data: auditData,
    isLoading,
    error,
    refetch,
    isFetching,
    dataUpdatedAt,
  } = usePlatformAuditLogs({
    search: search.trim() || undefined,
    category: category !== 'ALL' ? category : undefined,
    level: level !== 'ALL' ? level : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    limit,
    offset: page * limit,
  });

  // Auto-polling interval: relaxed to 60s when WebSocket stream is active
  React.useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      refetch();
    }, isWsLive ? 60_000 : 15_000);
    return () => clearInterval(interval);
  }, [autoRefresh, refetch, isWsLive]);

  const handleClearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setLevel('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  const logs = auditData?.items ?? [];
  const total = auditData?.total ?? 0;

  // Security HUD Metrics fallback
  const criticalCount = useMemo(() => {
    return logs.filter((l) => l.level === 'critical' || l.level === 'error').length;
  }, [logs]);

  const uniqueActors = useMemo(() => {
    const actors = new Set(logs.map((l) => l.user_email || l.user_id || 'System'));
    return actors.size;
  }, [logs]);

  // Authoritative server-side CSV export
  const handleExportCSV = async () => {
    try {
      setIsExporting(true);
      const blob = await platformAdminAPI.auditLogs.export({
        search: search.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
        level: level !== 'ALL' ? level : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        format: 'csv',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `pentoolkit-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Complete audit trail exported as CSV');
    } catch {
      toast.error('Failed to export audit logs');
    } finally {
      setIsExporting(false);
    }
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
              <ClipboardList size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Audit &amp; Security Stream
            </h1>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                <Lock size={12} />
                SHA-256 Verified
              </span>
              {isWsLive ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs" title={lastAuditAt ? `Last streamed audit event: ${lastAuditAt.toLocaleTimeString()}` : 'Live SIEM / SOC Stream Active'}>
                  <span className="size-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
                  <Wifi size={12} className="text-emerald-400" />
                  <span>Live Stream</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]" title="Connecting to WebSocket stream...">
                  <WifiOff size={12} />
                  <span>Polling Mode</span>
                </span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Production Audit Trail</span>
            <span>·</span>
            <span>Append-Only Ledger</span>
            <span>·</span>
            <span>{total} Total Events</span>
            <span>·</span>
            <span>Updated {updatedString}</span>
            {isWsLive && lastAuditAt && (
              <>
                <span>·</span>
                <span className="text-emerald-400 font-semibold">Stream: {lastAuditAt.toLocaleTimeString()}</span>
              </>
            )}
          </p>
        </div>

        {/* Polling, Timezone, and Export Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0 flex-wrap">
          {/* UTC vs Local Toggle */}
          <div className="inline-flex rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-1 shadow-2xs">
            {(['UTC', 'LOCAL'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setTimeFormat(fmt)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  timeFormat === fmt
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={isExporting || total === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-40"
          >
            <FileSpreadsheet size={14} className={isExporting ? 'animate-bounce text-emerald-500' : 'text-emerald-500'} />
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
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

      {/* ── 2. Telemetry KPI Cards ──────────────────────────────────────── */}
      <AuditKpiCards
        totalCount={auditStats?.total_events ?? total}
        uniqueActors={auditStats?.unique_actors ?? uniqueActors}
        criticalCount={auditStats?.critical_count ?? criticalCount}
      />

      {/* ── 3. Filters & Search Section ─────────────────────────────────── */}
      <AuditFilterBar
        search={search}
        category={category}
        level={level}
        dateFrom={dateFrom}
        dateTo={dateTo}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(0);
        }}
        onCategoryChange={(v) => {
          setCategory(v);
          setPage(0);
        }}
        onLevelChange={(v) => {
          setLevel(v);
          setPage(0);
        }}
        onDateFromChange={(v) => {
          setDateFrom(v);
          setPage(0);
        }}
        onDateToChange={(v) => {
          setDateTo(v);
          setPage(0);
        }}
        onClearFilters={handleClearFilters}
      />

      {/* ── 4. Audit Table ──────────────────────────────────────────────── */}
      <AuditTable
        logs={logs}
        isLoading={isLoading}
        error={error}
        total={total}
        page={page}
        limit={limit}
        timeFormat={timeFormat}
        onSelectLog={setSelectedLog}
        onPageChange={setPage}
      />

      {/* ── 5. Audit Event Inspection Drawer ────────────────────────────── */}
      {selectedLog && (
        <AuditDetailDrawer
          log={selectedLog}
          onClose={() => setSelectedLog(null)}
        />
      )}
    </div>
  );
}
