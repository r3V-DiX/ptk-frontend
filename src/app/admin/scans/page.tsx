// Path: src/app/admin/scans/page.tsx
// Authoritative Pentoolkit V2 Cluster Scans & Execution Queue Management (FE-V2-ADMIN-PARITY-1)

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Radio,
  Radar,
  Layers3,
  CheckCircle2,
  AlertTriangle,
  Clock3,
  Clock,
  Zap,
  ServerCog,
  Server,
  Cpu,
  Layers,
  Cast,
  Copy,
  Check,
  Filter,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { usePlatformScans, usePlatformHealth } from '@/features/platform-admin/hooks/use-platform-admin';
import { useAdminLiveScans } from '@/features/platform-admin/hooks/use-admin-live-stream';
import type { PlatformScanItem } from '@/features/platform-admin/types';
import CountUp from '@/components/ui/CountUp';
import { Wifi, WifiOff } from 'lucide-react';

function StatusIndicator({
  status,
}: {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'running' | 'completed' | 'failed' | 'queued' | string;
}) {
  const s = (status || '').toLowerCase();

  if (s === 'healthy' || s === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
        {s === 'completed' ? 'Completed' : 'Healthy'}
      </span>
    );
  }

  if (s === 'running' || s === 'warning' || s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
        {s === 'running' ? 'Running' : 'Warning'}
      </span>
    );
  }

  if (s === 'failed' || s === 'critical' || s === 'cancelled' || s === 'aborted') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        {s === 'failed' ? 'Failed' : s === 'cancelled' ? 'Cancelled' : 'Critical'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {status ? status.toUpperCase() : 'QUEUED'}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
        COMPLETED
      </span>
    );
  }
  if (s === 'RUNNING') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
        RUNNING
      </span>
    );
  }
  if (s === 'FAILED' || s === 'CANCELLED' || s === 'ABORTED') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-rose-400" />
        {s}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
      <span className="size-1.5 rounded-full bg-gray-400" />
      {s || 'QUEUED'}
    </span>
  );
}

export default function AdminScansPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQueueDetails, setShowQueueDetails] = useState(true);
  const limit = 20;

  // 0. Real-Time WebSocket live streaming
  const { isConnected: isWsLive, lastEventAt } = useAdminLiveScans();

  // 1. Scans query
  const {
    data: scansData,
    isLoading: isScansLoading,
    isError: isScansError,
    error: scansError,
    refetch: refetchScans,
    isFetching: isScansFetching,
    dataUpdatedAt: scansUpdatedAt,
  } = usePlatformScans(
    {
      search: search.trim() || undefined,
      status: statusFilter !== 'ALL' ? statusFilter.toLowerCase() : undefined,
      limit,
      offset: page * limit,
    },
    { refetchInterval: autoRefresh ? (isWsLive ? false : 10_000) : false }
  );

  // 2. Health & Queue telemetry query
  const {
    data: health,
    refetch: refetchHealth,
    isFetching: isHealthFetching,
  } = usePlatformHealth({
    refetchInterval: autoRefresh ? (isWsLive ? false : 15_000) : false,
  });

  const isFetching = isScansFetching || isHealthFetching;
  const isLoading = isScansLoading;

  const handleRefreshAll = () => {
    refetchScans();
    refetchHealth();
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const items = scansData?.items || [];
  const total = scansData?.total || 0;
  const totalPages = Math.ceil(total / limit);

  // Health / Queue metrics
  const rawQueues = health?.celery_queues?.depths ?? health?.queue_depths;
  const scansFast = rawQueues?.scans_fast ?? 0;
  const scansSlow = rawQueues?.scans_slow ?? 0;
  const scansBulk = rawQueues?.scans_bulk ?? 0;
  const reportsDepth = rawQueues?.reports ?? 0;
  const schedulerDepth = rawQueues?.scheduler ?? 0;
  const totalQueueDepth =
    health?.celery_queues?.total_depth ??
    (scansFast + scansSlow + scansBulk + reportsDepth + schedulerDepth);

  const fleet = health?.scanner_fleet;
  const runningScans = fleet?.running_scans ?? items.filter((s) => (s.status || '').toUpperCase() === 'RUNNING').length;
  const queuedScans = fleet?.queued_scans ?? totalQueueDepth;
  const scheduledScans = fleet?.active_scheduled_scans ?? 0;
  const rawWorkerStatus = fleet?.worker_status;
  const workerStatus = rawWorkerStatus
    ? rawWorkerStatus.charAt(0).toUpperCase() + rawWorkerStatus.slice(1)
    : runningScans > 0 || queuedScans > 0
    ? 'Active'
    : 'Idle';

  const completedCount = items.filter((s) => (s.status || '').toUpperCase() === 'COMPLETED').length;
  const failedCount = items.filter((s) => ['FAILED', 'CANCELLED', 'ABORTED'].includes((s.status || '').toUpperCase())).length;

  const secondsAgo = scansUpdatedAt ? Math.max(0, Math.floor((Date.now() - scansUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header (Matches Scheduler Fleet 2-Column Split Design) ── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Title, Status, and Telemetry Info Panel (6 cols on lg) */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-start gap-4">
                <div className="size-13 rounded-2xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-500 shadow-xs flex items-center justify-center shrink-0 mt-0.5">
                  <Radar size={28} strokeWidth={2.2} />
                </div>

                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0 leading-tight">
                      Cluster Scans &amp; Execution Queue
                    </h1>
                  </div>
                  <div>
                    <StatusIndicator status={runningScans > 0 ? 'running' : 'healthy'} />
                  </div>
                </div>
              </div>
            </div>

            {/* Telemetry Detail Grid Card */}
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 sm:p-4 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4">
                <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                    <Server size={14} className="text-indigo-500 shrink-0" />
                    <span>Environment:</span>
                  </span>
                  <span
                    className="font-bold text-slate-800 lowercase truncate max-w-[140px] text-right"
                    title={health?.application?.environment ?? 'production'}
                  >
                    {health?.application?.environment ?? 'production'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                    <Activity size={14} className="text-amber-500 shrink-0" />
                    <span>Dispatcher:</span>
                  </span>
                  <span className="font-bold text-slate-800 truncate text-right" title="Celery Queue Dispatcher">
                    Celery Dispatcher
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                    <Cpu size={14} className="text-emerald-500 shrink-0" />
                    <span>Worker:</span>
                  </span>
                  <span
                    className="font-bold text-slate-800 flex items-center gap-1.5 truncate max-w-[150px] justify-end"
                    title={workerStatus}
                  >
                    <span
                      className={`size-2 rounded-full shrink-0 inline-block ${
                        workerStatus === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    <span className="truncate">{workerStatus}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] min-w-0">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                    <Layers size={14} className="text-blue-500 shrink-0" />
                    <span>Queue Depth:</span>
                  </span>
                  <span className="font-bold text-slate-800 text-right">
                    {totalQueueDepth.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-[var(--text-muted)] sm:col-span-2 pt-1 border-t border-slate-200/80 min-w-0">
                  <span className="flex items-center gap-1.5 font-medium text-slate-600 shrink-0">
                    <Clock size={14} className="text-purple-500 shrink-0" />
                    <span>Updated:</span>
                  </span>
                  <span className="font-semibold text-slate-700 truncate text-right" title={updatedString}>
                    {updatedString}
                    {isWsLive && lastEventAt && ` · event ${lastEventAt.toLocaleTimeString()}`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Controls & Actions Panel (6 cols on lg) */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-between space-y-4 pt-2 lg:pt-0 lg:pl-4 lg:border-l lg:border-slate-200/80">
            <div>
              <h3 className="text-base font-bold text-slate-900 m-0">
                Controls &amp; Actions
              </h3>
              <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5 leading-relaxed">
                Monitor execution engines, inspect Celery queue depth, and stream live dispatch telemetry.
              </p>
            </div>

            {/* Action Buttons Matrix Grid - 2 cols on mobile, 3 on md, 2 on lg, 3 on xl */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
              {/* Workers Status Button */}
              <div
                className={`w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 rounded-xl border text-xs font-bold shadow-2xs text-center min-w-0 ${
                  workerStatus === 'Active'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-300 bg-slate-50 text-slate-800'
                }`}
                title={`Worker Status: ${workerStatus}`}
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  {workerStatus === 'Active' && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      workerStatus === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  ></span>
                </span>
                <span className="truncate">Workers: {workerStatus}</span>
              </div>

              {/* Queue Pipelines Button */}
              <button
                type="button"
                onClick={() => setShowQueueDetails((prev) => !prev)}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 text-xs font-bold rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 transition-all shadow-2xs cursor-pointer text-center min-w-0"
                title="Toggle Celery Broker Queue Pipelines view"
              >
                <Layers3 size={14} strokeWidth={2.2} className="text-indigo-700 shrink-0" />
                <span className="truncate">{showQueueDetails ? 'Hide Pipelines' : 'View Pipelines'}</span>
              </button>

              {/* Running Scans Indicator Button */}
              <div
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 text-xs font-bold rounded-xl border border-amber-300 bg-amber-50 text-amber-900 shadow-2xs text-center min-w-0"
                title={`${runningScans} scans currently executing across cluster nodes`}
              >
                <Zap size={14} strokeWidth={2.2} className="text-amber-600 shrink-0" />
                <span className="truncate">{runningScans} Running</span>
              </div>

              {/* Live WebSocket Stream Badge */}
              {isWsLive ? (
                <div
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold shadow-2xs cursor-default text-center min-w-0"
                  title={lastEventAt ? `Live WebSocket Connected (Last Event: ${lastEventAt.toLocaleTimeString()})` : 'Live WebSocket Connected'}
                >
                  <Cast size={14} className="text-emerald-600 shrink-0" />
                  <span className="truncate">Live Stream</span>
                </div>
              ) : (
                <div
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-default text-center min-w-0"
                  title="WebSocket disconnected, polling mode active"
                >
                  <Cast size={14} className="text-slate-500 shrink-0" />
                  <span className="truncate">Stream Offline</span>
                </div>
              )}

              {/* Auto-poll Toggle Box */}
              <label className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white px-2.5 sm:px-3 py-2.5 border border-slate-300 rounded-xl shadow-2xs hover:bg-slate-50 transition-colors text-center select-none min-w-0">
                <input
                  id="admin-scans-autopoll"
                  name="autopoll"
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer shrink-0"
                />
                <span className="flex items-center gap-1.5 truncate">
                  <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse shrink-0' : 'text-slate-400 shrink-0'} />
                  <span className="truncate">Auto-poll (10s)</span>
                </span>
              </label>

              {/* Poll Now Action Button */}
              <button
                type="button"
                onClick={handleRefreshAll}
                disabled={isFetching}
                className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/25 transition-all cursor-pointer disabled:opacity-50 text-center min-w-0"
              >
                <RefreshCw
                  size={14}
                  strokeWidth={2.4}
                  className={isFetching || isLoading ? 'animate-spin text-white shrink-0' : 'text-white shrink-0'}
                />
                <span className="truncate">{isFetching ? 'Polling…' : 'Poll Now'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Strip (4 System-Health Style Cards) ─────────── */}
      <section aria-labelledby="scans-telemetry-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="scans-telemetry-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-indigo-500" />
            Cluster Execution Telemetry &amp; Workload
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Real-Time Dispatch Metrics</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Total Tracked Scans */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Activity size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Tracked Scans</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Database total</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Cluster All
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
                <CountUp target={total} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 w-full" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Cluster Records</span>
              <span className="text-emerald-500 font-bold">● Indexed</span>
            </div>
          </div>

          {/* Card 2: Active / Running Scans */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <Zap size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Active in Queue</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Executing nodes</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
                ACTIVE
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums mb-2">
                <CountUp target={runningScans} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50 transition-all duration-300"
                  style={{ width: runningScans > 0 ? '100%' : '15%' }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Backlog: <strong className="text-[var(--text-secondary)]">{queuedScans}</strong></span>
              <span className="text-amber-400 font-bold">{workerStatus}</span>
            </div>
          </div>

          {/* Card 3: Completed on Page / Success Rate */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <CheckCircle2 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Page Completed</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Findings saved</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {items.length > 0 ? `${Math.round((completedCount / items.length) * 100)}% Page` : '100%'}
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums mb-2">
                <CountUp target={completedCount} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                  style={{
                    width: `${items.length > 0 ? Math.min(100, Math.max(10, Math.round((completedCount / items.length) * 100))) : 100}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Failed: <strong className="text-[var(--text-secondary)]">{failedCount}</strong></span>
              <span className="text-emerald-500 font-bold">● Nominal</span>
            </div>
          </div>

          {/* Card 4: Broker Queue Depth */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <Layers3 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Broker Queue</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Pending dispatch</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                {scheduledScans > 0 ? `${scheduledScans} Cron` : 'Online'}
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
                <CountUp target={totalQueueDepth} />
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    totalQueueDepth > 20
                      ? 'bg-rose-500'
                      : totalQueueDepth > 5
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(10, totalQueueDepth * 10 || 10))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Broker Channels</span>
              <span className="text-emerald-500 font-bold">● 5 Pipelines</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Celery Broker Queue Breakdown (Collapsible / Toggle) ──────── */}
      <section aria-labelledby="queues-pipeline-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="queues-pipeline-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500" />
            Scanner Execution Fleet &amp; Queue Pipelines
          </h2>
          <button
            type="button"
            onClick={() => setShowQueueDetails(!showQueueDetails)}
            className="text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{showQueueDetails ? 'Collapse Queues' : 'Expand Queues'}</span>
            {showQueueDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {showQueueDetails && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Execution Summary (5 Cols) */}
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                    <ServerCog size={18} strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Fleet Execution</h3>
                    <span className="text-xs text-[var(--text-muted)]">Scanner engines</span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  Status: <strong className="text-[var(--text-primary)]">{workerStatus}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    <span>Running</span>
                    <span className={`size-2 rounded-full ${runningScans > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-[var(--text-muted)]'}`} />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {runningScans}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Active scanner nodes</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                    <span>Queued</span>
                    <span className={`size-2 rounded-full ${queuedScans > 0 ? 'bg-amber-400 animate-pulse' : 'bg-[var(--text-muted)]'}`} />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {queuedScans}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Awaiting worker thread</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Scheduled</div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {scheduledScans}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Active cron triggers</span>
                </div>

                <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Backlog</div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                    {totalQueueDepth}
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Pending broker tasks</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between text-xs">
                <span className="text-xs text-indigo-400 font-semibold">Worker Concurrency</span>
                <span className="text-xs font-bold text-indigo-300">Queue backend operational</span>
              </div>
            </div>

            {/* Right: Broker Queues List (7 Cols) */}
            <div className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                    <Layers3 size={18} strokeWidth={2.2} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Broker Queue Health</h3>
                    <span className="text-xs text-[var(--text-muted)] font-mono">
                      Total queued jobs: <strong className="text-[var(--text-primary)]">{totalQueueDepth}</strong>
                    </span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-500">
                  {totalQueueDepth === 0 ? '● Nominal (0 Queued)' : `${totalQueueDepth} pending`}
                </span>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    id: 'scans.fast',
                    name: 'scans.fast',
                    title: 'Fast port & header scans',
                    desc: 'Port Scanner, SSL/TLS, Web Scanner',
                    depth: scansFast,
                  },
                  {
                    id: 'scans.slow',
                    name: 'scans.slow',
                    title: 'Deep vulnerability scans',
                    desc: 'Vulnerability Scanner comprehensive scans',
                    depth: scansSlow,
                  },
                  {
                    id: 'scans.bulk',
                    name: 'scans.bulk',
                    title: 'Multi-target bulk scans',
                    desc: 'Subdomain enumeration & subnet discovery',
                    depth: scansBulk,
                  },
                  {
                    id: 'reports',
                    name: 'reports',
                    title: 'Report generation pipeline',
                    desc: 'PDF, CSV & JSON generation',
                    depth: reportsDepth,
                  },
                  {
                    id: 'scheduler',
                    name: 'scheduler',
                    title: 'Scheduled task queue',
                    desc: 'Recurring scan and scheduler tasks',
                    depth: schedulerDepth,
                  },
                ].map((q) => (
                  <div
                    key={q.id}
                    className="p-3 sm:px-4 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="font-mono text-xs text-[var(--text-primary)]">{q.name}</strong>
                        <span className="text-xs text-[var(--text-secondary)] font-medium hidden sm:inline">
                          — {q.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] m-0 truncate">{q.desc}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                        {q.depth} pending
                      </span>
                      <span
                        className={`size-2.5 rounded-full ${
                          q.depth > 50 ? 'bg-rose-500 animate-pulse' : q.depth > 10 ? 'bg-amber-400' : 'bg-emerald-500'
                        }`}
                        title={q.depth > 0 ? `${q.depth} queued tasks` : 'Queue empty (nominal)'}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Task message broker</span>
                <span className="text-emerald-500 font-bold flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                  Connected
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ── 4. Scans Queue & Records Table Section ──────────────────────── */}
      <section aria-labelledby="scans-table-title" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <h2 id="scans-table-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            Cluster Scans Activity &amp; Queue History
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text-primary)]">{items.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{total}</strong> records
          </span>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search target, scan ID, or org ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-[var(--bg-card)] border border-[var(--border-default)] p-1 rounded-xl shadow-2xs overflow-x-auto">
            {['ALL', 'RUNNING', 'COMPLETED', 'FAILED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(0);
                }}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table Card */}
        <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <RefreshCw size={28} className="animate-spin text-indigo-500" />
              <span className="text-xs text-[var(--text-muted)] font-medium">Loading cluster scan queue...</span>
            </div>
          ) : isScansError ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-center px-4">
              <ShieldAlert size={32} className="text-rose-400" />
              <span className="text-sm font-bold text-[var(--text-primary)]">Failed to load cluster scans</span>
              <span className="text-xs text-[var(--text-muted)] max-w-sm">
                {scansError instanceof Error ? scansError.message : 'Server returned an error fetching scan telemetry.'}
              </span>
            </div>
          ) : items.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center gap-2 text-center px-4">
              <Activity size={36} className="text-[var(--text-muted)]/40" />
              <span className="text-sm font-bold text-[var(--text-primary)]">No scans found</span>
              <span className="text-xs text-[var(--text-muted)]">No scan executions match the active search or filter criteria.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="py-3.5 px-4 sm:px-6">Scan Target</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Tools Dispatched</th>
                    <th className="py-3.5 px-4">Findings</th>
                    <th className="py-3.5 px-4">User / Org</th>
                    <th className="py-3.5 px-4">Timing</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-xs">
                  {items.map((scan: PlatformScanItem) => (
                    <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                      {/* Scan Target & ID */}
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="flex flex-col space-y-0.5">
                          <span className="font-mono font-bold text-sm text-[var(--text-primary)] max-w-[220px] truncate" title={scan.target}>
                            {scan.target}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-[var(--text-muted)] truncate max-w-[180px]">
                              {scan.id}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(scan.id, scan.id)}
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-0.5 cursor-pointer"
                              title="Copy scan ID"
                            >
                              {copiedId === scan.id ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <StatusBadge status={scan.status} />
                      </td>

                      {/* Tools Dispatched */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {(scan.tools || []).map((tool: string) => (
                            <span
                              key={tool}
                              className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shadow-2xs"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Findings */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-mono text-sm font-black ${scan.findings_count > 0 ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}>
                            {scan.findings_count}
                          </span>
                        </div>
                      </td>

                      {/* User / Org */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col space-y-0.5 font-mono text-[11px]">
                          <span className="text-[var(--text-secondary)]">
                            User: {scan.user_id ? `${scan.user_id.slice(0, 10)}...` : 'System'}
                          </span>
                          {scan.org_id && (
                            <span className="text-[10px] text-[var(--text-muted)]">
                              Org: {scan.org_id.slice(0, 16)}...
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Timing */}
                      <td className="py-3.5 px-4 text-[11px] text-[var(--text-muted)]">
                        <div>Created: <strong className="text-[var(--text-secondary)] font-mono">{scan.created_at ? new Date(scan.created_at).toLocaleTimeString() : '—'}</strong></div>
                        {scan.duration_seconds !== null && scan.duration_seconds !== undefined && (
                          <div className="font-mono text-[10px] text-[var(--text-muted)]">Duration: {scan.duration_seconds}s</div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 sm:px-6 text-right">
                        <Link
                          href={`/dashboard/scans/${scan.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs no-underline"
                        >
                          <span>Inspect</span>
                          <ExternalLink size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── Pagination Footer ────────────────────────────── */}
          {totalPages > 1 && (
            <div className="p-4 sm:px-6 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
              <span className="text-xs text-[var(--text-muted)]">
                Showing <span className="font-bold text-[var(--text-primary)]">{page * limit + 1}</span> to{' '}
                <span className="font-bold text-[var(--text-primary)]">{Math.min((page + 1) * limit, total)}</span> of{' '}
                <span className="font-bold text-[var(--text-primary)]">{total}</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  aria-label="Previous Page"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-2 text-xs font-mono font-bold text-[var(--text-primary)]">
                  {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] disabled:opacity-40 disabled:cursor-not-allowed text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  aria-label="Next Page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
