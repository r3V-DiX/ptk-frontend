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
  Wifi,
  Send,
  RotateCcw,
  Users,
  MessageSquare,
} from 'lucide-react';
import {
  usePlatformHealth,
  useWebSocketStats,
  useTestBroadcast,
  useRestartWebSocketListener,
} from '@/features/platform-admin/hooks/use-platform-admin';
import { useAdminLiveHealth } from '@/features/platform-admin/hooks/use-admin-live-stream';
import { useWebSocket } from '@/contexts/websocket-context';
import { useToast } from '@/contexts/toast-context';
import type { OperationalAlert } from '@/features/platform-admin/types';
import { extractApiError } from '@/lib/utils/api-error';

function StatusIndicator({
  status,
}: {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'unknown' | string;
}) {
  const s = status.toLowerCase();

  if (s === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
        Healthy
      </span>
    );
  }

  if (s === 'warning' || s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
        Warning
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Critical
      </span>
    );
  }

  if (s === 'offline' || s === 'unavailable') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
        <span className="size-2 rounded-full bg-[var(--text-muted)]" />
        Offline
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      Unknown
    </span>
  );
}

export default function AdminHealthPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showTechDetails, setShowTechDetails] = useState(false);

  const { isConnected: isWsLive } = useWebSocket();
  // Mount live WebSocket health stream to reconcile health cache in real-time
  useAdminLiveHealth();

  const toast = useToast();
  const { data: health, isLoading, isFetching, refetch, dataUpdatedAt } = usePlatformHealth({
    refetchInterval: autoRefresh ? (isWsLive ? false : 15_000) : false,
  });

  const { data: wsStats } = useWebSocketStats({
    refetchInterval: autoRefresh ? (isWsLive ? 60_000 : 15_000) : false,
  });

  const testBroadcastMutation = useTestBroadcast();
  const restartListenerMutation = useRestartWebSocketListener();

  const handleTestBroadcast = async () => {
    try {
      const res = await testBroadcastMutation.mutateAsync({
        message: 'Platform admin real-time latency ping test',
      });
      toast.success(`Test broadcast delivered to ${res.active_recipients ?? 0} client(s) (${res.latency_ms ?? 0}ms latency).`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to dispatch test broadcast.';
      toast.error(message);
    }
  };

  const handleRestartListener = async () => {
    try {
      const res = await restartListenerMutation.mutateAsync();
      toast.success(`WebSocket listener loop restarted (${res.status ?? 'ok'}).`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to restart WebSocket listener.'));
    }
  };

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
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Health Summary & Action Header ───────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Activity size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              System Infrastructure Health
            </h1>

            {/* Standardized header status badge */}
            <div className="flex items-center pl-1">
              <StatusIndicator status={overallStatus === 'healthy' ? 'healthy' : overallStatus === 'degraded' ? 'warning' : 'critical'} />
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>{health?.application?.environment ?? health?.environment ?? 'Production'}</span>
            <span>·</span>
            <span>v{health?.application?.version ?? health?.version ?? '2.0.0'}</span>
            <span>·</span>
            <span>Uptime: <strong className="text-[var(--text-primary)] font-semibold">{uptimeStr}</strong></span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              id="admin-health-autopoll"
              name="autopoll"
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

      {/* ── 2. Operational Alerts Area ─────────────────────────────────── */}
      {alerts.length > 0 ? (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            return (
              <div
                key={alert.id}
                className={`p-4 sm:p-5 rounded-2xl border flex items-start justify-between gap-4 text-xs shadow-xs ${
                  isCritical
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  {isCritical ? (
                    <AlertOctagon size={20} className="text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <TriangleAlert size={20} className="text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
                      <span>{alert.title}</span>
                      <span
                        className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${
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
                <span className="font-mono text-xs text-[var(--text-muted)] shrink-0 pt-0.5">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-3 shadow-2xs">
          <div className="size-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Check size={16} strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              No active infrastructure alerts
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
              All monitored services are operating within expected thresholds.
            </p>
          </div>
        </div>
      )}

      {/* ── 3. Host Compute Telemetry (4 Distinct Bold Cards) ─────────── */}
      <section aria-labelledby="host-resources-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="host-resources-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-indigo-500" />
            Host Machine Resources &amp; Compute Telemetry
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Node Hardware Telemetry</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* CPU Usage Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Cpu size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">CPU Load</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Multi-core processor</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                {host?.cpu?.cores !== undefined ? `${host.cpu.cores} Cores` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {cpuPct}%
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Load 1m: <strong className="text-[var(--text-secondary)]">{host?.cpu?.load_1m !== undefined ? host.cpu.load_1m.toFixed(2) : '0.00'}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    cpuPct > 85
                      ? 'bg-rose-500'
                      : cpuPct > 70
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, cpuPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>5m: <strong className="text-[var(--text-secondary)]">{host?.cpu?.load_5m !== undefined ? host.cpu.load_5m.toFixed(2) : '0.00'}</strong></span>
              <span>15m: <strong className="text-[var(--text-secondary)]">{host?.cpu?.load_15m !== undefined ? host.cpu.load_15m.toFixed(2) : '0.00'}</strong></span>
            </div>
          </div>

          {/* RAM Memory Usage Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <MemoryStick size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">RAM Memory</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Physical system memory</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                {host?.memory?.total_mb !== undefined ? `${Math.round(host.memory.total_mb / 1024)} GB` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {memPct}%
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Used: <strong className="text-[var(--text-secondary)]">{host?.memory?.used_mb !== undefined ? `${Math.round(host.memory.used_mb)} MB` : 'N/A'}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    memPct > 88
                      ? 'bg-rose-500'
                      : memPct > 75
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, memPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Free: <strong className="text-[var(--text-secondary)]">{host?.memory?.available_mb !== undefined ? `${Math.round(host.memory.available_mb)} MB` : 'N/A'}</strong></span>
              <span className="text-emerald-500 font-bold">● Available</span>
            </div>
          </div>

          {/* Disk Storage Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <HardDrive size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Disk Storage</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Primary volume space</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
                {host?.disk?.total_gb !== undefined ? `${host.disk.total_gb} GB` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {diskPct}%
                </div>
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  Used: <strong className="text-[var(--text-secondary)]">{host?.disk?.used_gb !== undefined ? `${host.disk.used_gb} GB` : 'N/A'}</strong>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    diskPct > 90
                      ? 'bg-rose-500'
                      : diskPct > 75
                      ? 'bg-amber-500'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(3, diskPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Free: <strong className="text-[var(--text-secondary)]">{host?.disk?.free_gb !== undefined ? `${host.disk.free_gb} GB` : 'N/A'}</strong></span>
              <span className="text-emerald-500 font-bold">● Healthy</span>
            </div>
          </div>

          {/* Process & Server Uptime Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <Clock3 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Server Uptime</span>
                  <span className="text-[11px] text-[var(--text-muted)]">Process health monitor</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                ONLINE
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] mb-2">
                {uptimeStr}
              </div>
              <div className="h-2 w-full rounded-full bg-emerald-500/20 overflow-hidden border border-emerald-500/30">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 w-full" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Heartbeat Interval</span>
              <span><strong className="text-emerald-500 font-bold">15s Live Stream</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Core Infrastructure Services (4 Bold Vibrant Cards) ────── */}
      <section aria-labelledby="core-services-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="core-services-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            Core Services &amp; Latency Probes
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Backend Subsystems</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* PostgreSQL DB */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Database size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">PostgreSQL DB</h3>
                  <span className="text-xs text-[var(--text-muted)]">Relational Store</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.database?.status ?? 'healthy'} />
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-xs text-[var(--text-muted)] font-medium">Query Latency</span>
              <span className="font-bold text-sm text-[var(--text-primary)]">
                {subsystems?.database?.latency_ms !== undefined ? `${subsystems.database.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Redis Cache */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-red-500 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                  <Zap size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Redis Store</h3>
                  <span className="text-xs text-[var(--text-muted)]">Cache &amp; Tokens</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.redis?.status ?? 'healthy'} />
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-xs text-[var(--text-muted)] font-medium">Ping Latency</span>
              <span className="font-bold text-sm text-[var(--text-primary)]">
                {subsystems?.redis?.latency_ms !== undefined ? `${subsystems.redis.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>

          {/* API Gateway */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                  <ServerCog size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">API Gateway</h3>
                  <span className="text-xs text-[var(--text-muted)]">FastAPI v2 Engine</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.api?.status ?? 'healthy'} />
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-xs text-[var(--text-muted)] font-medium">Gateway Latency</span>
              <span className="font-bold text-sm text-[var(--text-primary)]">
                {subsystems?.api?.latency_ms !== undefined ? `${subsystems.api.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Celery Async Workers */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition-all">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-fuchsia-600 to-purple-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                  <Layers3 size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Celery Workers</h3>
                  <span className="text-xs text-[var(--text-muted)]">Task Dispatchers</span>
                </div>
              </div>
              <StatusIndicator status={subsystems?.celery_workers?.status ?? 'healthy'} />
            </div>

            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono">
              <span className="text-xs text-[var(--text-muted)] font-medium">Dispatch Latency</span>
              <span className="font-bold text-sm text-[var(--text-primary)]">
                {subsystems?.celery_workers?.latency_ms !== undefined ? `${subsystems.celery_workers.latency_ms} ms` : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Real-Time WebSocket Engine & Live Dispatcher ─────────── */}
      <section aria-labelledby="websocket-engine-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="websocket-engine-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-cyan-500" />
            Real-Time WebSocket Engine &amp; Live Pub/Sub Dispatcher
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Async Multiplexing</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: WebSocket Live Engine & Self-Healing Controls (6 Cols) */}
          <div className="lg:col-span-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/25 flex items-center justify-center">
                  <Wifi size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Multiplex Engine</h3>
                  <span className="text-xs text-[var(--text-muted)]">Redis Async Pub/Sub</span>
                </div>
              </div>
              <StatusIndicator status={wsStats?.diagnostics?.status ?? subsystems?.websocket?.status ?? 'healthy'} />
            </div>

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Active Conns</div>
                <div className="text-2xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {wsStats?.diagnostics?.active_connections ?? subsystems?.websocket?.active_connections ?? 0}
                </div>
                <span className="text-[10px] text-emerald-500 font-medium">● Connected clients</span>
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Channels</div>
                <div className="text-2xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {wsStats?.diagnostics?.active_channels ?? subsystems?.websocket?.active_channels ?? 0}
                </div>
                <span className="text-[10px] text-indigo-400 font-medium">Multiplexed topics</span>
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1 sm:col-span-1 col-span-2">
                <div className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Relayed</div>
                <div className="text-2xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {wsStats?.diagnostics?.stats?.messages_dispatched ?? wsStats?.diagnostics?.stats?.messages_received ?? 0}
                </div>
                <span className="text-[10px] text-[var(--text-muted)] font-medium">Live frames sent</span>
              </div>
            </div>

            {/* Engine Subsystem Status Badges */}
            <div className="space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Redis Pub/Sub Listener</span>
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <span className={`size-2 rounded-full ${(wsStats?.diagnostics?.listener_alive ?? subsystems?.websocket?.listener_alive ?? true) ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                  <span className={(wsStats?.diagnostics?.listener_alive ?? subsystems?.websocket?.listener_alive ?? true) ? 'text-emerald-400' : 'text-rose-400'}>
                    {(wsStats?.diagnostics?.listener_alive ?? subsystems?.websocket?.listener_alive ?? true) ? 'RUNNING' : 'STOPPED'}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Redis Backend Connection</span>
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <span className={`size-2 rounded-full ${(wsStats?.diagnostics?.status !== 'critical' && (wsStats?.diagnostics?.listener_alive ?? true)) ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <span className={(wsStats?.diagnostics?.status !== 'critical' && (wsStats?.diagnostics?.listener_alive ?? true)) ? 'text-emerald-400' : 'text-rose-400'}>
                    {(wsStats?.diagnostics?.status !== 'critical' && (wsStats?.diagnostics?.listener_alive ?? true)) ? 'ONLINE' : 'DISCONNECTED'}
                  </span>
                </span>
              </div>
            </div>

            {/* Action Buttons: Diagnostic Test & Self-Healing Recovery */}
            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleTestBroadcast}
                disabled={testBroadcastMutation.isPending}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <Send size={13} className={testBroadcastMutation.isPending ? 'animate-bounce' : ''} />
                <span>{testBroadcastMutation.isPending ? 'Broadcasting...' : 'Send Test Broadcast'}</span>
              </button>

              <button
                type="button"
                onClick={handleRestartListener}
                disabled={restartListenerMutation.isPending}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 transition-all shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <RotateCcw size={13} className={restartListenerMutation.isPending ? 'animate-spin' : ''} />
                <span>{restartListenerMutation.isPending ? 'Restarting...' : 'Restart Listener (Self-Heal)'}</span>
              </button>
            </div>
          </div>

          {/* Right: Active Channels & Connected Clients Stream (6 Cols) */}
          <div className="lg:col-span-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                  <Users size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Live Active Clients</h3>
                  <span className="text-xs text-[var(--text-muted)] font-mono">
                    {wsStats?.total_clients ?? wsStats?.clients_summary?.length ?? 0} connected sockets
                  </span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-cyan-400">
                {(wsStats?.diagnostics?.active_channels ?? subsystems?.websocket?.active_channels ?? 0)} topics
              </span>
            </div>

            {/* Client List or Empty state */}
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {(wsStats?.clients_summary && wsStats.clients_summary.length > 0) ? (
                wsStats.clients_summary.map((client, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="font-mono text-xs text-[var(--text-primary)] truncate">
                          {client.user_id ? `User ${client.user_id.slice(0, 8)}...` : `Client #${idx + 1}`}
                        </strong>
                        {client.org_id && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                            Org {client.org_id.slice(0, 6)}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] font-mono m-0 truncate">
                        Channels ({client.subscribed_channels_count}): {client.channels?.join(', ') || 'none'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-[11px] font-semibold text-emerald-400 block">
                        ● Active
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] font-mono">
                        {client.connected_at ? new Date(client.connected_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'connected'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 rounded-xl bg-[var(--bg-elevated)]/30 border border-dashed border-[var(--border-subtle)] text-center space-y-1">
                  <p className="text-xs font-medium text-[var(--text-secondary)] m-0">
                    No active WebSocket client connections
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] m-0">
                    Client connections will appear here in real-time as users navigate the dashboard.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>CSWSH &amp; Token Authenticated</span>
              <span className="text-cyan-400 font-mono text-[11px]">
                {wsStats?.diagnostics?.stats?.errors ?? 0} errors · {wsStats?.diagnostics?.stats?.reconnects ?? 0} reconnects
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. Scanner Fleet Execution & Broker Queue Health ─────────── */}
      <section aria-labelledby="queues-fleet-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="queues-fleet-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500" />
            Scanner Execution Fleet &amp; Queue Telemetry
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Async Pipeline</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Fleet Execution KPIs (5 Cols Desktop) */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                  <Radar size={18} strokeWidth={2.2} />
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

            {/* 4 Clean Aligned KPIs */}
            <div className="grid grid-cols-2 gap-3">
              {/* Running Scans */}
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

              {/* Queued Scans */}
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

              {/* Scheduled Jobs */}
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
                <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Scheduled</div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {scheduledScans}
                </div>
                <span className="text-[11px] text-[var(--text-muted)] block truncate">Active cron triggers</span>
              </div>

              {/* Total Backlog */}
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

          {/* Right: Broker Queue Health (7 Cols Desktop) */}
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

            {/* Queue rows */}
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
      </section>

      {/* ── 6. Collapsible Technical Details (Developer / Low-Level Info) ─ */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-2xs">
        <button
          type="button"
          onClick={() => setShowTechDetails(!showTechDetails)}
          className="w-full px-6 py-3 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <span>Technical Details &amp; Low-Level Infrastructure</span>
          </span>
          {showTechDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>

        {showTechDetails && (
          <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Broker Storage</span>
              <span className="text-[var(--text-primary)] font-semibold">Redis DB 1 (Queues)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Result Backend</span>
              <span className="text-[var(--text-primary)] font-semibold">Redis DB 4 (Results)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Database Engine</span>
              <span className="text-[var(--text-primary)] font-semibold">PostgreSQL 16 (Primary)</span>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">Result Expiration</span>
              <span className="text-[var(--text-primary)] font-semibold">Auto-Purge 24h</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


