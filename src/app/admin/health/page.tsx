// Path: src/app/admin/health/page.tsx
// Authoritative Pentoolkit V2 System Infrastructure Health & Operational Telemetry (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  MemoryStick,
  HardDrive,
  Clock3,
  Database,
  Zap,
  ServerCog,
  Layers3,
  Radar,
  TriangleAlert,
  AlertOctagon,
  Check,
  RefreshCw,
  Radio,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { usePlatformHealth } from '@/features/platform-admin/hooks/use-platform-admin';
import type { OperationalAlert } from '@/features/platform-admin/types';

function StatusIndicator({
  status,
  size = 'md',
}: {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'unknown' | string;
  size?: 'sm' | 'md';
}) {
  const s = status.toLowerCase();

  if (s === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-500">
        <span className="size-2 rounded-full bg-emerald-500" />
        Healthy
      </span>
    );
  }

  if (s === 'warning' || s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-400">
        <span className="size-2 rounded-full bg-amber-400" />
        Warning
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-400">
        <span className="size-2 rounded-full bg-rose-400 animate-pulse" />
        Critical
      </span>
    );
  }

  if (s === 'offline' || s === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
        <span className="size-2 rounded-full bg-[var(--text-muted)]" />
        Offline
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      Unknown
    </span>
  );
}

export default function AdminHealthPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showTechDetails, setShowTechDetails] = useState(false);

  const { data: health, isLoading, isFetching, refetch, dataUpdatedAt } = usePlatformHealth({
    refetchInterval: autoRefresh ? 15_000 : false,
  });

  const overallStatus = (health?.status ?? 'healthy').toLowerCase();
  const host = health?.host;
  const subsystems = health?.subsystems;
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
  const runningScans = fleet?.running_scans ?? 0;
  const queuedScans = fleet?.queued_scans ?? 0;
  const scheduledScans = fleet?.active_scheduled_scans ?? 0;
  const rawWorkerStatus = fleet?.worker_status;
  const workerStatus = rawWorkerStatus
    ? rawWorkerStatus.charAt(0).toUpperCase() + rawWorkerStatus.slice(1)
    : runningScans > 0 || queuedScans > 0
    ? 'Active'
    : 'Idle';

  const alerts: OperationalAlert[] = health?.alerts ?? [];

  const cpuPct = host?.cpu?.percent ?? 0;
  const memPct = host?.memory?.percent ?? 0;
  const diskPct = host?.disk?.percent ?? 0;
  const uptimeStr = host?.uptime_formatted ?? health?.application?.uptime_formatted ?? 'N/A';

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Header Bar ─────────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-2xs">
              <Activity size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--text-primary)] m-0">
              System Infrastructure Health
            </h1>

            {/* Standardized header status */}
            <div className="flex items-center pl-1">
              <StatusIndicator status={overallStatus === 'healthy' ? 'healthy' : overallStatus === 'degraded' ? 'warning' : 'critical'} />
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2">
            <span>{health?.application?.environment ?? health?.environment ?? 'Production'}</span>
            <span>·</span>
            <span>v{health?.application?.version ?? health?.version ?? '2.0.0'}</span>
            <span>·</span>
            <span>Uptime {uptimeStr}</span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              id="admin-health-autopoll"
              name="autopoll"
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-[var(--accent-primary)] focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={12} className={autoRefresh ? 'text-emerald-500' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={13}
              strokeWidth={2.2}
              className={isFetching || isLoading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}
            />
            <span>Poll Now</span>
          </button>
        </div>
      </div>

      {/* ── 2. Operational Alerts Section ─────────────────────────────── */}
      {alerts.length > 0 ? (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            return (
              <div
                key={alert.id}
                className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-xs shadow-xs ${
                  isCritical
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {isCritical ? (
                    <AlertOctagon size={18} className="text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <TriangleAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-2">
                      <span>{alert.title}</span>
                      <span
                        className={`text-[10px] font-mono font-medium uppercase px-2 py-0.5 rounded border ${
                          isCritical
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {alert.severity}
                      </span>
                    </div>
                    <p className="mt-1 m-0 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {alert.message}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <div className="size-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0 mt-0.5">
              <Check size={13} strokeWidth={2.5} />
            </div>
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                No active infrastructure alerts
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                All monitored services are operating within expected thresholds.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-emerald-500 font-medium shrink-0 hidden sm:inline">
            ● Nominal
          </span>
        </div>
      )}

      {/* ── 3. Host Compute Telemetry (4 Compact Cards) ───────────────── */}
      <section aria-labelledby="host-resources-title" className="space-y-3">
        <h2 id="host-resources-title" className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Host Machine Resources &amp; Compute Telemetry
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* CPU Usage Card */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Cpu size={15} strokeWidth={2} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">CPU Load</span>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)] font-medium">
                {host?.cpu?.cores !== undefined ? `${host.cpu.cores} Cores` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] mb-2">
                {cpuPct}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    cpuPct > 85 ? 'bg-rose-500' : cpuPct > 70 ? 'bg-amber-500' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, cpuPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2.5 border-t border-[var(--border-subtle)]">
              <span>Load 1m: {host?.cpu?.load_1m !== undefined ? host.cpu.load_1m.toFixed(2) : '0.00'}</span>
              <span>5m: {host?.cpu?.load_5m !== undefined ? host.cpu.load_5m.toFixed(2) : '0.00'}</span>
            </div>
          </div>

          {/* RAM Memory Usage Card */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shadow-2xs">
                  <MemoryStick size={15} strokeWidth={2} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">System Memory</span>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)] font-medium">
                {host?.memory?.total_mb !== undefined ? `${Math.round(host.memory.total_mb / 1024)} GB` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] mb-2">
                {memPct}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    memPct > 88 ? 'bg-rose-500' : memPct > 75 ? 'bg-amber-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, memPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2.5 border-t border-[var(--border-subtle)]">
              <span>Used: {host?.memory?.used_mb !== undefined ? `${Math.round(host.memory.used_mb)} MB` : 'N/A'}</span>
              <span>Free: {host?.memory?.available_mb !== undefined ? `${Math.round(host.memory.available_mb)} MB` : 'N/A'}</span>
            </div>
          </div>

          {/* Disk Storage Card */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-2xs">
                  <HardDrive size={15} strokeWidth={2} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">Storage Disk</span>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)] font-medium">
                {host?.disk?.total_gb !== undefined ? `${host.disk.total_gb} GB` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] mb-2">
                {diskPct}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    diskPct > 90 ? 'bg-rose-500' : diskPct > 75 ? 'bg-amber-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, diskPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2.5 border-t border-[var(--border-subtle)]">
              <span>Used: {host?.disk?.used_gb !== undefined ? `${host.disk.used_gb} GB` : 'N/A'}</span>
              <span>Free: {host?.disk?.free_gb !== undefined ? `${host.disk.free_gb} GB` : 'N/A'}</span>
            </div>
          </div>

          {/* Process & Server Uptime Card */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center shadow-2xs">
                  <Clock3 size={15} strokeWidth={2} />
                </div>
                <span className="text-sm font-semibold text-[var(--text-primary)]">System Uptime</span>
              </div>
              <span className="text-[11px] font-mono text-emerald-500 font-medium">
                ● Live
              </span>
            </div>

            <div>
              <div className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] mb-2">
                {uptimeStr}
              </div>
              <div className="h-1.5 w-full rounded-full bg-emerald-500/20 overflow-hidden border border-emerald-500/30">
                <div className="h-full bg-emerald-500 w-full" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2.5 border-t border-[var(--border-subtle)]">
              <span>Process Heartbeat</span>
              <span>{host?.uptime_seconds !== undefined ? `${host.uptime_seconds.toLocaleString()}s` : 'Active'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Core Infrastructure Services (4 Compact Cards) ─────────── */}
      <section aria-labelledby="core-services-title" className="space-y-3">
        <h2 id="core-services-title" className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Core Services &amp; Latency Probes
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* PostgreSQL DB */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Database size={15} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">PostgreSQL DB</h3>
                  <span className="text-xs text-[var(--text-muted)]">Relational Store</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.database?.status ?? 'healthy'} />
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-[11px] text-[var(--text-muted)]">Query Latency</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {subsystems?.database?.latency_ms !== undefined ? `${subsystems.database.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Redis Cache */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-2xs">
                  <Zap size={15} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">Redis Store</h3>
                  <span className="text-xs text-[var(--text-muted)]">Cache &amp; Tokens</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.redis?.status ?? 'healthy'} />
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-[11px] text-[var(--text-muted)]">Ping Latency</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {subsystems?.redis?.latency_ms !== undefined ? `${subsystems.redis.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>

          {/* API Gateway */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shadow-2xs">
                  <ServerCog size={15} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">API Gateway</h3>
                  <span className="text-xs text-[var(--text-muted)]">FastAPI v2 Engine</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.api?.status ?? 'healthy'} />
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-[11px] text-[var(--text-muted)]">Gateway Latency</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {subsystems?.api?.latency_ms !== undefined ? `${subsystems.api.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Celery Async Workers */}
          <div className="p-4.5 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Layers3 size={15} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">Celery Workers</h3>
                  <span className="text-xs text-[var(--text-muted)]">Task Dispatchers</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.celery_workers?.status ?? 'healthy'} />
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-[11px] text-[var(--text-muted)]">Dispatch Latency</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {subsystems?.celery_workers?.latency_ms !== undefined ? `${subsystems.celery_workers.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Scanner Fleet Execution & Broker Queue Health ─────────── */}
      <section aria-labelledby="queues-fleet-title" className="space-y-3">
        <h2 id="queues-fleet-title" className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Scanner Execution Fleet &amp; Queue Telemetry
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Fleet Execution KPIs (5 Cols Desktop) */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Radar size={15} strokeWidth={2} />
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">Fleet Execution</h3>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Status: <strong className="text-[var(--text-secondary)]">{workerStatus}</strong>
              </span>
            </div>

            {/* 4 Compact KPIs */}
            <div className="grid grid-cols-2 gap-3">
              {/* Running Scans */}
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                  <span>Running</span>
                  <span className={`size-1.5 rounded-full ${runningScans > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-[var(--text-muted)]'}`} />
                </div>
                <div className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {runningScans}
                </div>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Active scanner nodes</span>
              </div>

              {/* Queued Scans */}
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
                  <span>Queued</span>
                  <span className={`size-1.5 rounded-full ${queuedScans > 0 ? 'bg-amber-400 animate-pulse' : 'bg-[var(--text-muted)]'}`} />
                </div>
                <div className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {queuedScans}
                </div>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Awaiting worker thread</span>
              </div>

              {/* Scheduled Jobs */}
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-1">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">Scheduled</div>
                <div className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {scheduledScans}
                </div>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Active cron triggers</span>
              </div>

              {/* Total Backlog */}
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] space-y-1">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">Backlog</div>
                <div className="font-mono text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                  {totalQueueDepth}
                </div>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Pending broker tasks</span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] flex items-center justify-between text-xs">
              <span className="text-[11px] text-[var(--text-muted)]">Worker Concurrency</span>
              <span className="text-xs font-semibold text-[var(--text-secondary)]">Queue backend operational</span>
            </div>
          </div>

          {/* Right: Broker Queue Health (7 Cols Desktop) */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4.5 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Layers3 size={15} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)] m-0">Broker Queue Health</h3>
                  <span className="text-xs text-[var(--text-muted)] font-mono">
                    Total queued jobs: {totalQueueDepth}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {totalQueueDepth === 0 ? '● Nominal' : `${totalQueueDepth} pending`}
              </span>
            </div>

            {/* Queue rows */}
            <div className="space-y-2">
              {[
                {
                  id: 'scans.fast',
                  name: 'scans.fast',
                  title: 'Fast port & header scans',
                  desc: 'Nmap, SSLScan, Nikto',
                  depth: scansFast,
                },
                {
                  id: 'scans.slow',
                  name: 'scans.slow',
                  title: 'Deep vulnerability scans',
                  desc: 'Nuclei comprehensive scans',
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
                  className="p-2.5 sm:px-3 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-elevated)]/70 transition-colors"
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
                    <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">
                      {q.depth} pending
                    </span>
                    <span
                      className={`size-2 rounded-full ${
                        q.depth > 50 ? 'bg-rose-500 animate-pulse' : q.depth > 10 ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      title={q.depth > 0 ? `${q.depth} queued tasks` : 'Queue empty (nominal)'}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Task message broker</span>
              <span className="text-emerald-500 font-medium">● Connected</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Collapsible Technical Details (Developer / Low-Level Info) ─ */}
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechDetails(!showTechDetails)}
          className="w-full px-5 py-3 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <span>Technical Details &amp; Low-Level Infrastructure</span>
          </span>
          {showTechDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showTechDetails && (
          <div className="px-5 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block">Broker Storage</span>
              <span className="text-[var(--text-primary)] font-medium">Redis DB 1 (Queues)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block">Result Backend</span>
              <span className="text-[var(--text-primary)] font-medium">Redis DB 4 (Results)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block">Database Engine</span>
              <span className="text-[var(--text-primary)] font-medium">PostgreSQL 16 (Primary)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block">Result Expiration</span>
              <span className="text-[var(--text-primary)] font-medium">Auto-Purge 24h</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


