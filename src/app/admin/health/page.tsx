// Path: src/app/admin/health/page.tsx
// Authoritative Pentoolkit V2 System Infrastructure Health & Telemetry (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import {
  Database,
  Cpu,
  Layers,
  Server,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { usePlatformHealth } from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformHealthSubsystem } from '@/features/platform-admin/types';

function SubsystemCard({
  title,
  icon: Icon,
  subsystem,
  description,
}: {
  title: string;
  icon: React.ComponentType<{ size: number; className?: string }>;
  subsystem?: PlatformHealthSubsystem;
  description: string;
}) {
  const status = (subsystem?.status ?? 'unknown').toLowerCase();

  return (
    <div className="p-5 rounded-lg border border-border bg-card shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-surface-1 border border-border text-primary">
            <Icon size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">{title}</h3>
            <p className="text-[11px] text-text-muted">{description}</p>
          </div>
        </div>

        {status === 'healthy' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wide">
            <CheckCircle2 size={12} /> Healthy
          </span>
        ) : status === 'degraded' ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wide">
            <AlertTriangle size={12} /> Degraded
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wide">
            <XCircle size={12} /> Critical
          </span>
        )}
      </div>

      <div className="space-y-2 pt-2 border-t border-border/50 text-xs text-text-secondary">
        <div className="flex justify-between">
          <span className="text-text-muted">Ping Latency:</span>
          <span className="font-mono font-semibold text-text-primary">
            {subsystem?.latency_ms !== undefined ? `${subsystem.latency_ms} ms` : 'Active'}
          </span>
        </div>

        {subsystem?.message && (
          <div className="p-2 rounded bg-surface-1 border border-border/50 text-[11px] text-text-muted font-mono">
            {subsystem.message}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminHealthPage() {
  const [autoRefresh, setAutoRefresh] = useState(true);
  const { data: health, isLoading, error, refetch } = usePlatformHealth({
    refetchInterval: autoRefresh ? 15_000 : false,
  });

  const overallStatus = (health?.status ?? 'unknown').toLowerCase();

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              System Infrastructure Telemetry
            </h1>
            <span
              className={`px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider rounded border ${
                overallStatus === 'healthy'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}
            >
              Status: {health?.status ?? 'Polling'}
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Realtime operational health, worker heartbeat, latency probes, and database cluster telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer bg-card px-3 py-1.5 border border-border rounded-md">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-border text-primary focus:ring-0"
            />
            <span>Auto-poll (15s)</span>
          </label>

          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            Probe Now
          </button>
        </div>
      </div>

      {/* ── Global Banner ─────────────────────────────────── */}
      <div className="p-6 rounded-lg border border-border bg-card flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div
            className={`size-12 rounded-full flex items-center justify-center font-bold text-lg ${
              overallStatus === 'healthy'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}
          >
            <Activity size={24} />
          </div>
          <div>
            <h2 className="text-base font-bold text-text-primary">
              {overallStatus === 'healthy' ? 'All Platform Systems Operational' : 'Degraded System Subsystems Detected'}
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Last probe timestamp: {health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : 'Connecting...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono text-text-muted">
          <span>Environment: {health?.environment || 'Production'}</span>
          <span>·</span>
          <span>Version: {health?.version || '2.0.0'}</span>
        </div>
      </div>

      {/* ── Subsystem Cards Grid ──────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <SubsystemCard
          title="Relational Database (PostgreSQL)"
          icon={Database}
          subsystem={health?.subsystems?.database}
          description="Primary transactional store for identities, orgs, and scans."
        />

        <SubsystemCard
          title="Redis Cache & Session Hub"
          icon={Cpu}
          subsystem={health?.subsystems?.redis}
          description="Bearer token revocation store, realtime notifications, rate limiter."
        />

        <SubsystemCard
          title="Async Worker Cluster (Celery)"
          icon={Layers}
          subsystem={health?.subsystems?.celery_workers}
          description="Background task processors, vulnerability correlators, report engines."
        />

        <SubsystemCard
          title="Scanner Execution Queues"
          icon={Server}
          subsystem={health?.subsystems?.scanner_queue}
          description="Security scanner sandbox dispatchers and result parsers."
        />
      </div>
    </div>
  );
}
