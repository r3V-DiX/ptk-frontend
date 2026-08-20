// Path: src/app/admin/health/page.tsx
// Authoritative Pentoolkit V2 System Infrastructure Health & Operational Telemetry (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  Database,
  Cpu,
  Layers,
  Server,
  Activity,
  AlertTriangle,
  AlertOctagon,
  RefreshCw,
  Clock,
  Zap,
  Radio,
  HardDrive,
} from 'lucide-react';
import { usePlatformHealth } from '@/features/platform-admin/hooks/use-platform-admin';
import type { OperationalAlert } from '@/features/platform-admin/types';

export default function AdminHealthPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const { data: health, isLoading, isFetching, refetch } = usePlatformHealth({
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

  return (
    <div className="flex flex-col gap-5 w-full pb-16">
      {/* ── 1. Top Health Summary & Control Bar ────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <Activity size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              System Infrastructure Health
            </h1>

            {/* Overall status badge */}
            {overallStatus === 'healthy' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 shadow-2xs">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Cluster Healthy
              </span>
            ) : overallStatus === 'degraded' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/35 shadow-2xs">
                <AlertTriangle size={12} strokeWidth={2.5} />
                Degraded Subsystems
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/35 shadow-2xs animate-pulse">
                <AlertOctagon size={12} strokeWidth={2.5} />
                Critical Outage
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)] font-mono">
            <span>
              Env: <strong className="text-[var(--text-primary)]">{health?.application?.environment ?? health?.environment ?? 'production'}</strong>
            </span>
            <span>•</span>
            <span>
              Ver: <strong className="text-[var(--text-primary)]">{health?.application?.version ?? health?.version ?? '2.0.0'}</strong>
            </span>
            <span>•</span>
            <span>
              Uptime: <strong className="text-[var(--text-primary)]">{uptimeStr}</strong>
            </span>
            <span>•</span>
            <span>
              Last Probe: <strong className="text-[var(--text-secondary)]">{health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'N/A'}</strong>
            </span>
          </div>
        </div>

        {/* Polling Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0">
          <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2 border border-[var(--border-default)] rounded-xl shadow-2xs">
            <input
              id="admin-health-autopoll"
              name="autopoll"
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-[var(--accent-primary)] focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={12} className={autoRefresh ? 'text-emerald-400 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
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

      {/* ── 2. Operational Alerts Area ─────────────────────────────────── */}
      {alerts.length > 0 ? (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-xs shadow-xs ${
                alert.severity === 'critical'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {alert.severity === 'critical' ? (
                  <AlertOctagon size={18} className="text-rose-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-2">
                    <span>{alert.title}</span>
                    <span
                      className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-sm border ${
                        alert.severity === 'critical'
                          ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      }`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                  <p className="mt-1 m-0 text-xs text-[var(--text-secondary)]">{alert.message}</p>
                </div>
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                {new Date(alert.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between gap-3 text-xs shadow-2xs">
          <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
            <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="font-medium">
              <strong className="text-[var(--text-primary)]">No active infrastructure alerts:</strong> All subsystem probes, worker dispatchers, and queue metrics operating within nominal limits.
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-500 font-bold shrink-0 hidden sm:inline">
            NOMINAL
          </span>
        </div>
      )}

      {/* ── 3. Host Resource Telemetry (4 Cols Desktop → 2 Tablet → 1 Mobile) ── */}
      <section aria-labelledby="host-resources-title" className="space-y-3">
        <h2 id="host-resources-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Host Machine Resources &amp; Compute Telemetry
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* CPU Usage Card */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center shadow-2xs">
                  <Cpu size={14} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)]">CPU Load</span>
              </div>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  cpuPct > 85
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : cpuPct > 70
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {host?.cpu?.cores !== undefined ? `${host.cpu.cores} Cores` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="font-mono text-2xl font-black text-[var(--text-primary)]">{cpuPct}%</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Load: {host?.cpu?.load_1m !== undefined ? host.cpu.load_1m.toFixed(2) : '0.00'} (1m)
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    cpuPct > 85 ? 'bg-rose-500' : cpuPct > 70 ? 'bg-amber-500' : 'bg-[var(--accent-primary)]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, cpuPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>5m: {host?.cpu?.load_5m !== undefined ? host.cpu.load_5m.toFixed(2) : '0.00'}</span>
              <span>15m: {host?.cpu?.load_15m !== undefined ? host.cpu.load_15m.toFixed(2) : '0.00'}</span>
            </div>
          </div>

          {/* RAM Memory Usage Card */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Activity size={14} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)]">System Memory (RAM)</span>
              </div>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  memPct > 88
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : memPct > 75
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {host?.memory?.total_mb !== undefined ? `${Math.round(host.memory.total_mb / 1024)} GB Total` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="font-mono text-2xl font-black text-[var(--text-primary)]">{memPct}%</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {host?.memory?.used_mb !== undefined ? `${Math.round(host.memory.used_mb)} MB used` : 'N/A'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    memPct > 88 ? 'bg-rose-500' : memPct > 75 ? 'bg-amber-500' : 'bg-indigo-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, memPct))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Free: {host?.memory?.available_mb !== undefined ? `${Math.round(host.memory.available_mb)} MB` : 'N/A'}</span>
              <span className="text-emerald-500">Available</span>
            </div>
          </div>

          {/* Disk Storage Card */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-2xs">
                  <HardDrive size={14} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)]">Root Storage Disk</span>
              </div>
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                  diskPct > 90
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    : diskPct > 75
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {host?.disk?.total_gb !== undefined ? `${host.disk.total_gb} GB` : 'N/A'}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="font-mono text-2xl font-black text-[var(--text-primary)]">{diskPct}%</span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {host?.disk?.used_gb !== undefined ? `${host.disk.used_gb} GB used` : 'N/A'}
                </span>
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

            <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Free: {host?.disk?.free_gb !== undefined ? `${host.disk.free_gb} GB` : 'N/A'}</span>
              <span className="text-emerald-500">Healthy</span>
            </div>
          </div>

          {/* Server Uptime Card */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shadow-2xs">
                  <Clock size={14} strokeWidth={2.2} />
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)]">Process &amp; OS Uptime</span>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                ONLINE
              </span>
            </div>

            <div>
              <div className="font-mono text-2xl font-black text-[var(--text-primary)]">{uptimeStr}</div>
              <p className="text-[11px] text-[var(--text-muted)] mt-1 m-0">Continuous heartbeat stream</p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>{host?.uptime_seconds !== undefined ? `${host.uptime_seconds.toLocaleString()} seconds` : 'Active'}</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. Core Infrastructure Services (4 Cols Desktop) ─────────── */}
      <section aria-labelledby="core-services-title" className="space-y-3">
        <h2 id="core-services-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Core Services &amp; Latency Probes
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* PostgreSQL */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center shadow-2xs">
                  <Database size={16} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">PostgreSQL DB</h3>
                  <span className="text-[10px] text-[var(--text-muted)]">Relational Store</span>
                </div>
              </div>

              {subsystems?.database?.status === 'healthy' ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  OK
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  <AlertOctagon size={10} />
                  FAILED
                </span>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-muted)] text-[10px] uppercase font-bold">Query Latency</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {subsystems?.database?.latency_ms !== undefined ? `${subsystems.database.latency_ms} ms` : 'N/A'}
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-muted)] m-0 truncate">
                {subsystems?.database?.message ?? 'Transactional tables accessible'}
              </p>
            </div>
          </div>

          {/* Redis Cache */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shadow-2xs">
                  <Zap size={16} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Redis Store</h3>
                  <span className="text-[10px] text-[var(--text-muted)]">Cache &amp; Tokens</span>
                </div>
              </div>

              {subsystems?.redis?.status === 'healthy' ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  OK
                </span>
              ) : subsystems?.redis?.status === 'degraded' ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <AlertTriangle size={10} />
                  DEGRADED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  OFFLINE
                </span>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-muted)] text-[10px] uppercase font-bold">Ping Latency</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {subsystems?.redis?.latency_ms !== undefined ? `${subsystems.redis.latency_ms} ms` : 'N/A'}
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-muted)] m-0 truncate">
                {subsystems?.redis?.message ?? 'Cache & sessions operational'}
              </p>
            </div>
          </div>

          {/* Core REST API Gateway */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shadow-2xs">
                  <Server size={16} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">API Gateway</h3>
                  <span className="text-[10px] text-[var(--text-muted)]">FastAPI v2 Engine</span>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                OK
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-muted)] text-[10px] uppercase font-bold">Gateway Latency</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {subsystems?.api?.latency_ms !== undefined ? `${subsystems.api.latency_ms} ms` : 'N/A'}
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-muted)] m-0 truncate">
                {subsystems?.api?.message ?? 'FastAPI v2 server online'}
              </p>
            </div>
          </div>

          {/* Celery Async Workers */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Layers size={16} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Celery Workers</h3>
                  <span className="text-[10px] text-[var(--text-muted)]">Task Dispatchers</span>
                </div>
              </div>

              {subsystems?.celery_workers?.status === 'healthy' ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  OK
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  DEGRADED
                </span>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--text-muted)] text-[10px] uppercase font-bold">Worker Dispatch</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {subsystems?.celery_workers?.latency_ms !== undefined ? `${subsystems.celery_workers.latency_ms} ms` : 'N/A'}
                </span>
              </div>
              <p className="text-[10px] text-[var(--text-muted)] m-0 truncate">
                {subsystems?.celery_workers?.message ?? 'Broker queue polling active'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. Scanner Fleet & Broker Queue Health (High Visual Priority) ── */}
      <section aria-labelledby="queues-fleet-title" className="space-y-3">
        <h2 id="queues-fleet-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Scanner Execution Fleet &amp; Broker Queue Health
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Scanner Fleet Real-Time Metrics (5 Cols on Desktop) */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center shadow-2xs">
                  <Activity size={14} strokeWidth={2.2} />
                </div>
                <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Fleet Execution Metrics</h3>
              </div>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                Status: {workerStatus}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Running Scans */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Running Scans</span>
                  <span className={`size-1.5 rounded-full ${runningScans > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-[var(--text-muted)]'}`} />
                </div>
                <div className="font-mono text-2xl font-black text-[var(--text-primary)] mt-1.5">
                  {runningScans}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">Active scanner nodes</span>
              </div>

              {/* Queued Scans */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Queued Scans</span>
                  <span className={`size-1.5 rounded-full ${queuedScans > 0 ? 'bg-amber-400 animate-pulse' : 'bg-[var(--text-muted)]'}`} />
                </div>
                <div className="font-mono text-2xl font-black text-[var(--text-primary)] mt-1.5">
                  {queuedScans}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">Awaiting worker thread</span>
              </div>

              {/* Scheduled Scans */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Scheduled Jobs</span>
                <div className="font-mono text-2xl font-black text-[var(--text-primary)] mt-1.5">
                  {scheduledScans}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">Active cron triggers</span>
              </div>

              {/* Total Backlog */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider block">Total Backlog</span>
                <div className="font-mono text-2xl font-black text-[var(--text-primary)] mt-1.5">
                  {totalQueueDepth}
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">Pending broker tasks</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--accent-subtle)]/40 border border-[var(--accent-border)]/40 flex items-center justify-between text-xs">
              <span className="text-[11px] text-[var(--accent-primary-text)] font-semibold">Broker Concurrency</span>
              <span className="font-mono font-bold text-xs text-[var(--accent-primary-text)]">
                {totalQueueDepth === 0 ? 'Nominal (0 Queued)' : `${totalQueueDepth} Queued Tasks`}
              </span>
            </div>
          </div>

          {/* Right: Celery Broker Queues Breakdown (7 Cols on Desktop) */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
                  <Layers size={14} strokeWidth={2.2} />
                </div>
                <h3 className="text-xs font-bold text-[var(--text-primary)] m-0">Broker Queue Depths (Redis DB 1)</h3>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)] font-bold">
                Total Depth: <strong className="text-[var(--text-primary)]">{totalQueueDepth}</strong>
              </span>
            </div>

            <div className="space-y-2.5">
              {[
                { name: 'scans.fast', label: 'Fast Port & Header Scans', depth: scansFast, desc: 'Nmap fast probes, SSLScan, Nikto' },
                { name: 'scans.slow', label: 'Deep Vulnerability Scans', depth: scansSlow, desc: 'Full Nuclei engine, Nikto comprehensive' },
                { name: 'scans.bulk', label: 'Multi-Target Bulk Scans', depth: scansBulk, desc: 'Subdomain enumeration & subnet discovery' },
                { name: 'reports', label: 'Report Generation Pipeline', depth: reportsDepth, desc: 'Executive PDF, CSV & JSON compilations' },
                { name: 'scheduler', label: 'Cron Scheduler Heartbeat', depth: schedulerDepth, desc: 'Celery beat recurring interval triggers' },
              ].map((q) => (
                <div
                  key={q.name}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-xs hover:bg-[var(--bg-elevated)] transition-colors"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[var(--text-primary)]">{q.name}</span>
                      <span className="text-[11px] text-[var(--text-secondary)] font-medium hidden sm:inline">({q.label})</span>
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] m-0">{q.desc}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="font-mono text-sm font-black text-[var(--text-primary)]">{q.depth}</span>
                      <span className="text-[10px] text-[var(--text-muted)] block font-mono">pending</span>
                    </div>
                    <span
                      className={`size-2 rounded-full ${
                        q.depth > 50 ? 'bg-rose-500 animate-pulse' : q.depth > 10 ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      title={q.depth > 0 ? `${q.depth} tasks queued` : 'Queue empty (nominal)'}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Result Backend: Redis DB 4</span>
              <span className="text-emerald-500 font-bold">Auto-Purge Expired Results (24h)</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

