// Path: src/app/admin/dashboard/page.tsx
// Authoritative Pentoolkit V2 Platform Admin Overview Dashboard (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users,
  Building,
  Wrench,
  ShieldCheck,
  ShieldAlert,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  RefreshCw,
  Clock,
  CreditCard,
  Cpu,
  Database,
  Server,
  Layers,
} from 'lucide-react';
import {
  usePlatformOverview,
  usePlatformHealth,
  usePlatformAuditLogs,
  usePlatformTools,
  usePlatformPlans,
} from '@/features/platform-admin/hooks/use-platform-admin';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

function HealthBadge({ status }: { status?: 'healthy' | 'degraded' | 'critical' | 'unknown' | string }) {
  const s = (status ?? 'unknown').toLowerCase();
  if (s === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <CheckCircle2 size={12} className="text-emerald-400" />
        Healthy
      </span>
    );
  }
  if (s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
        <AlertTriangle size={12} className="text-amber-400" />
        Degraded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
      <XCircle size={12} className="text-rose-400" />
      Critical
    </span>
  );
}

export default function AdminDashboardPage() {
  const { data: overview, isLoading: overviewLoading, error: overviewError, refetch: refetchOverview } = usePlatformOverview();
  const { data: health, isLoading: healthLoading } = usePlatformHealth({ refetchInterval: 20_000 });
  const { data: auditLogs, isLoading: logsLoading } = usePlatformAuditLogs({ limit: 6 });
  const { data: tools } = usePlatformTools();
  const { data: plans } = usePlatformPlans();

  const metrics = overview?.metrics;
  const healthSummary = overview?.health_summary ?? health;

  const totalTools = tools?.length ?? 0;
  const enabledTools = tools?.filter((t) => t.is_enabled && !t.is_maintenance).length ?? 0;
  const maintenanceTools = tools?.filter((t) => t.is_maintenance).length ?? 0;
  const disabledTools = tools?.filter((t) => !t.is_enabled).length ?? 0;

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Platform Control Plane
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Admin Realm
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Global governance, system infrastructure health, security fleet, and tenant metrics across Pentoolkit.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => refetchOverview()}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary"
            title="Refresh overview metrics"
          >
            <RefreshCw size={13} className={overviewLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {overviewError && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} />
            <span>Failed to load platform overview metrics. Please verify network connectivity and backend permissions.</span>
          </div>
          <button onClick={() => refetchOverview()} className="underline font-medium text-xs">
            Retry
          </button>
        </div>
      )}

      {/* ── 1. Top Metrics Grid ────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <Link
          href="/admin/users"
          className="group block p-4 rounded-lg border border-border bg-card shadow-sm hover:border-primary/50 transition"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium text-text-secondary">Platform Users</span>
            <Users size={16} className="text-text-muted group-hover:text-primary transition" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.total_users ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-text-muted">
              {metrics?.active_users ?? 0} active · {metrics?.suspended_users ?? 0} suspended
            </span>
          </div>
        </Link>

        {/* Organizations */}
        <Link
          href="/admin/organizations"
          className="group block p-4 rounded-lg border border-border bg-card shadow-sm hover:border-primary/50 transition"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium text-text-secondary">Organizations</span>
            <Building size={16} className="text-text-muted group-hover:text-primary transition" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.total_orgs ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-text-muted">
              {metrics?.active_orgs ?? 0} active · {metrics?.suspended_orgs ?? 0} suspended
            </span>
          </div>
        </Link>

        {/* Scanner Operations */}
        <Link
          href="/admin/tools"
          className="group block p-4 rounded-lg border border-border bg-card shadow-sm hover:border-primary/50 transition"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium text-text-secondary">Total Scans Executed</span>
            <Activity size={16} className="text-text-muted group-hover:text-primary transition" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.total_scans ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-text-muted">
              {metrics?.running_scans ?? 0} running · {metrics?.failed_scans ?? 0} failed
            </span>
          </div>
        </Link>

        {/* Platform Governance */}
        <Link
          href="/admin/users?is_platform_admin=true"
          className="group block p-4 rounded-lg border border-border bg-card shadow-sm hover:border-primary/50 transition"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-medium text-text-secondary">Platform Administrators</span>
            <ShieldCheck size={16} className="text-text-muted group-hover:text-primary transition" />
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.platform_admins ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-emerald-400">
              Highest privilege plane
            </span>
          </div>
        </Link>
      </div>

      {/* ── 2. Middle Row: Health & Tools Summary ───────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health */}
        <div className="p-5 rounded-lg border border-border bg-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server size={17} className="text-primary" />
              <h2 className="text-sm font-semibold text-text-primary">Infrastructure Health</h2>
            </div>
            <Link href="/admin/health" className="text-xs text-primary hover:underline flex items-center gap-1">
              Details <ArrowRight size={12} />
            </Link>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between text-xs p-2 rounded bg-surface-1 border border-border/50">
              <span className="flex items-center gap-2 text-text-secondary font-medium">
                <Database size={14} className="text-text-muted" /> Database (PostgreSQL)
              </span>
              <HealthBadge status={health?.subsystems?.database?.status ?? (overview?.health_summary as any)?.database} />
            </div>

            <div className="flex items-center justify-between text-xs p-2 rounded bg-surface-1 border border-border/50">
              <span className="flex items-center gap-2 text-text-secondary font-medium">
                <Cpu size={14} className="text-text-muted" /> Cache & Session Store (Redis)
              </span>
              <HealthBadge status={health?.subsystems?.redis?.status ?? (overview?.health_summary as any)?.redis} />
            </div>

            <div className="flex items-center justify-between text-xs p-2 rounded bg-surface-1 border border-border/50">
              <span className="flex items-center gap-2 text-text-secondary font-medium">
                <Layers size={14} className="text-text-muted" /> Async Scanner Workers (Celery)
              </span>
              <HealthBadge status={health?.subsystems?.celery_workers?.status ?? (overview?.health_summary as any)?.celery_workers} />
            </div>
          </div>
        </div>

        {/* Scanner Fleet Configuration */}
        <div className="p-5 rounded-lg border border-border bg-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench size={17} className="text-primary" />
              <h2 className="text-sm font-semibold text-text-primary">Scanner Fleet Status</h2>
            </div>
            <Link href="/admin/tools" className="text-xs text-primary hover:underline flex items-center gap-1">
              Manage Fleet <ArrowRight size={12} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded bg-surface-1 border border-border/50">
              <div className="text-[11px] text-text-muted">Total Tools</div>
              <div className="text-xl font-bold font-mono text-text-primary mt-1">{totalTools}</div>
            </div>
            <div className="p-3 rounded bg-surface-1 border border-border/50">
              <div className="text-[11px] text-emerald-400 font-medium">Online & Enabled</div>
              <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{enabledTools}</div>
            </div>
            <div className="p-3 rounded bg-surface-1 border border-border/50">
              <div className="text-[11px] text-amber-400 font-medium">Maintenance Mode</div>
              <div className="text-xl font-bold font-mono text-amber-400 mt-1">{maintenanceTools}</div>
            </div>
            <div className="p-3 rounded bg-surface-1 border border-border/50">
              <div className="text-[11px] text-rose-400 font-medium">Disabled / Offline</div>
              <div className="text-xl font-bold font-mono text-rose-400 mt-1">{disabledTools}</div>
            </div>
          </div>
        </div>

        {/* Subscription Distribution */}
        <div className="p-5 rounded-lg border border-border bg-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard size={17} className="text-primary" />
              <h2 className="text-sm font-semibold text-text-primary">Subscription Tiers</h2>
            </div>
            <Link href="/admin/plans" className="text-xs text-primary hover:underline flex items-center gap-1">
              Configure Plans <ArrowRight size={12} />
            </Link>
          </div>

          <div className="space-y-2.5 pt-1">
            {plans && plans.length > 0 ? (
              plans.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs p-2 rounded bg-surface-1 border border-border/50"
                >
                  <div>
                    <span className="font-semibold text-text-primary">{p.name}</span>
                    <span className="text-[10px] text-text-muted ml-2 uppercase">({p.tier})</span>
                  </div>
                  <span className="text-text-muted font-mono text-[11px]">
                    {p.max_seats} seats · {p.max_scans_per_month} scans/mo
                  </span>
                </div>
              ))
            ) : (
              <div className="text-xs text-text-muted py-3 text-center">Standard Free / Pro / Enterprise tiers</div>
            )}
          </div>
        </div>
      </div>

      {/* ── 3. Recent Administrative Audit Logs ────────────── */}
      <div className="p-5 rounded-lg border border-border bg-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert size={17} className="text-primary" />
            <h2 className="text-sm font-semibold text-text-primary">Recent Administrative & Security Events</h2>
          </div>
          <Link href="/admin/audit-logs" className="text-xs text-primary hover:underline flex items-center gap-1">
            View All Audit Logs <ArrowRight size={12} />
          </Link>
        </div>

        {logsLoading ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded bg-surface-2 animate-pulse" />
            ))}
          </div>
        ) : auditLogs?.items && auditLogs.items.length > 0 ? (
          <div className="divide-y divide-border/60">
            {auditLogs.items.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-xs gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[11px] text-text-muted shrink-0">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-surface-2 text-text-secondary shrink-0">
                    {log.action}
                  </span>
                  <span className="truncate text-text-primary font-medium">{log.message}</span>
                </div>

                <div className="flex items-center gap-3 text-text-muted text-[11px] shrink-0">
                  <span>{log.user_email ?? log.user_id ?? 'System'}</span>
                  <span className="text-[10px] text-text-muted">{new Date(log.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-text-muted">
            No recent administrative events recorded.
          </div>
        )}
      </div>
    </div>
  );
}
