// Path: src/app/admin/dashboard/_components/DashboardBrokerQueues.tsx
// Authoritative Pentoolkit V2 Platform Broker & Execution Queue Health (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React from 'react';
import Link from 'next/link';
import { Layers3, Radar, ChevronRight } from 'lucide-react';
import type { PlatformHealth } from '@/features/platform-admin/types';

interface DashboardBrokerQueuesProps {
  health?: PlatformHealth;
}

export function DashboardBrokerQueues({ health }: DashboardBrokerQueuesProps) {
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

  const queueItems = [
    {
      id: 'scans.fast',
      name: 'scans.fast',
      title: 'Fast port & header scans',
      desc: 'Port Scanner, SSL/TLS, Web Scanner execution',
      depth: scansFast,
    },
    {
      id: 'scans.slow',
      name: 'scans.slow',
      title: 'Deep vulnerability scans',
      desc: 'Vulnerability Scanner comprehensive security runs',
      depth: scansSlow,
    },
    {
      id: 'scans.bulk',
      name: 'scans.bulk',
      title: 'Multi-target bulk scans',
      desc: 'Subdomain discovery & subnet sweeps',
      depth: scansBulk,
    },
    {
      id: 'reports',
      name: 'reports',
      title: 'Report generation pipeline',
      desc: 'PDF, CSV & JSON report builders',
      depth: reportsDepth,
    },
    {
      id: 'scheduler',
      name: 'scheduler',
      title: 'Scheduled task queue',
      desc: 'Automated recurring scan timers',
      depth: schedulerDepth,
    },
  ];

  return (
    <section aria-labelledby="queues-telemetry-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="queues-telemetry-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-emerald-500" />
          Scanner Execution Fleet &amp; Broker Queue Backlog
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Async Task Pipeline
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* ── Left: Fleet Execution Engine Summary ────────────────── */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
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

          <div className="grid grid-cols-2 gap-3">
            {/* Running */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <span>Running</span>
                <span
                  className={`size-2 rounded-full ${
                    runningScans > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-[var(--text-muted)]'
                  }`}
                />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                {runningScans}
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">Active scanner nodes</span>
            </div>

            {/* Queued */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <span>Queued</span>
                <span
                  className={`size-2 rounded-full ${
                    queuedScans > 0 ? 'bg-amber-400 animate-pulse' : 'bg-[var(--text-muted)]'
                  }`}
                />
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                {queuedScans}
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">Awaiting worker</span>
            </div>

            {/* Scheduled */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Scheduled</div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                {scheduledScans}
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">Active cron triggers</span>
            </div>

            {/* Backlog */}
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-1">
              <div className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Backlog</div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                {totalQueueDepth}
              </div>
              <span className="text-[11px] text-[var(--text-muted)] block truncate">Pending broker tasks</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs">
            <span className="text-xs text-emerald-400 font-semibold">Worker Node Concurrency</span>
            <Link
              href="/admin/docker"
              className="text-xs font-bold text-emerald-300 hover:text-white flex items-center gap-1 no-underline"
            >
              <span>Docker Runners</span>
              <ChevronRight size={12} />
            </Link>
          </div>
        </div>

        {/* ── Right: Real-time Celery Queue Depths ──────────────────── */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/30 transition-all">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Layers3 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">Broker Queue Health</h3>
                <span className="text-xs text-[var(--text-muted)] font-mono">
                  Total pending jobs: <strong className="text-[var(--text-primary)]">{totalQueueDepth}</strong>
                </span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {totalQueueDepth === 0 ? 'Nominal (0 Backlog)' : `${totalQueueDepth} Pending`}
            </span>
          </div>

          {/* Queue Rows */}
          <div className="space-y-2.5">
            {queueItems.map((q) => (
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
                      q.depth > 50
                        ? 'bg-rose-500 animate-pulse'
                        : q.depth > 10
                        ? 'bg-amber-400'
                        : 'bg-emerald-500'
                    }`}
                    title={q.depth > 0 ? `${q.depth} queued tasks` : 'Queue empty (nominal)'}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Task message broker</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
              Connected (Redis DB 1)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
