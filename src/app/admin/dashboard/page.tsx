// Path: src/app/admin/dashboard/page.tsx
// Authoritative Pentoolkit V2 Platform Admin Overview Dashboard (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, useEffect } from 'react';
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
  Sparkles,
  ChevronRight,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  usePlatformOverview,
  usePlatformHealth,
  usePlatformAuditLogs,
  usePlatformTools,
  usePlatformPlans,
} from '@/features/platform-admin/hooks/use-platform-admin';
import CountUp from '@/components/ui/CountUp';

function HealthBadge({ status }: { status?: 'healthy' | 'degraded' | 'critical' | 'unknown' | string }) {
  const s = (status ?? 'unknown').toLowerCase();
  if (s === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
        Healthy
      </span>
    );
  }
  if (s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
        <span className="size-1.5 rounded-full bg-amber-400" />
        Degraded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
      <span className="size-1.5 rounded-full bg-rose-400" />
      Critical
    </span>
  );
}

function MethodBadge({ action }: { action: string }) {
  const act = (action || '').toUpperCase();
  if (act.startsWith('GET') || act.includes('.READ') || act.includes('.LIST')) {
    return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">GET</span>;
  }
  if (act.startsWith('POST') || act.includes('.CREATE') || act.includes('.ADD')) {
    return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">POST</span>;
  }
  if (act.startsWith('PATCH') || act.startsWith('PUT') || act.includes('.UPDATE') || act.includes('.MODIFY')) {
    return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">PATCH</span>;
  }
  if (act.startsWith('DELETE') || act.includes('.REMOVE') || act.includes('.REVOKE')) {
    return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">DEL</span>;
  }
  return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-surface-2 text-text-secondary border border-border">EVENT</span>;
}

export default function AdminDashboardPage() {
  const { data: overview, isLoading: overviewLoading, error: overviewError, refetch: refetchOverview } = usePlatformOverview();
  const { data: health, isLoading: healthLoading } = usePlatformHealth({ refetchInterval: 15_000 });
  const { data: auditLogs, isLoading: logsLoading } = usePlatformAuditLogs({ limit: 6 });
  const { data: tools } = usePlatformTools();
  const { data: plans } = usePlatformPlans();

  const [lastUpdated, setLastUpdated] = useState<string>('just now');

  useEffect(() => {
    setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, [overview, health]);

  const metrics = overview?.metrics;
  const healthSummary = overview?.health_summary ?? health;

  const toolList = Array.isArray(tools) ? tools : [];
  const totalTools = toolList.length;
  const enabledTools = toolList.filter((t) => t.is_enabled && !t.is_maintenance).length;
  const maintenanceTools = toolList.filter((t) => t.is_maintenance).length;
  const disabledTools = toolList.filter((t) => !t.is_enabled).length;

  const planList = Array.isArray(plans) ? plans : [];

  const handleRefresh = async () => {
    await Promise.all([refetchOverview()]);
    setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  };

  return (
    <div className="space-y-8 p-6 max-w-7xl mx-auto pb-16">
      {/* ── 1. Platform Control Center Header ──────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/80 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Platform Control Plane
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 shadow-sm">
              <span className="size-1.5 rounded-full bg-indigo-400 animate-pulse" />
              Platform Realm
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-text-muted">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Server Authoritative
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1.5">
            Global governance, system infrastructure health, security fleet operations, and tenant matrix across Pentoolkit.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="text-right hidden md:block">
            <div className="text-[11px] text-text-muted">Last Synced</div>
            <div className="font-mono text-xs text-text-secondary">{lastUpdated}</div>
          </div>
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-border bg-card hover:bg-surface-2 hover:border-border-strong transition-all text-text-primary shadow-sm active:scale-95"
            title="Refresh overview metrics"
          >
            <RefreshCw size={14} className={overviewLoading ? 'animate-spin text-primary' : 'text-text-muted'} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {overviewError && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="text-rose-400 shrink-0" />
            <span>Failed to load platform overview metrics. Please verify network connectivity and backend permissions.</span>
          </div>
          <button onClick={handleRefresh} className="underline font-semibold text-xs text-rose-200 hover:text-white shrink-0 ml-4">
            Retry
          </button>
        </div>
      )}

      {/* ── 2. Top Metrics Grid (4 Command Center KPI Cards) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <Link
          href={metrics?.suspended_users ? "/admin/users?status=SUSPENDED" : "/admin/users"}
          className="group relative block p-5 rounded-xl border border-border bg-card shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-semibold tracking-wide text-text-secondary uppercase">
              Platform Users
            </span>
            <div className="size-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <Users size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.total_users ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {metrics?.active_users ?? 0} Active
            </span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px] text-text-muted">
            <span>{metrics?.suspended_users ?? 0} suspended accounts</span>
            <span className="text-primary font-medium flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
              Manage <ChevronRight size={12} />
            </span>
          </div>
        </Link>

        {/* Organizations */}
        <Link
          href={metrics?.suspended_orgs ? "/admin/organizations?status=SUSPENDED" : "/admin/organizations"}
          className="group relative block p-5 rounded-xl border border-border bg-card shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-semibold tracking-wide text-text-secondary uppercase">
              Organizations
            </span>
            <div className="size-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
              <Building size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.total_orgs ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
              {metrics?.active_orgs ?? 0} Active
            </span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px] text-text-muted">
            <span>{metrics?.suspended_orgs ?? 0} suspended tenants</span>
            <span className="text-primary font-medium flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
              Manage <ChevronRight size={12} />
            </span>
          </div>
        </Link>

        {/* Scanner Operations */}
        <Link
          href="/admin/tools"
          className="group relative block p-5 rounded-xl border border-border bg-card shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-semibold tracking-wide text-text-secondary uppercase">
              Total Scans
            </span>
            <div className="size-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
              <Activity size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.total_scans ?? 0} />
            </span>
            <span className="text-[11px] font-medium text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              {metrics?.running_scans ?? 0} Running
            </span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px] text-text-muted">
            <span>{metrics?.failed_scans ?? 0} failed / aborted</span>
            <span className="text-primary font-medium flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
              Fleet <ChevronRight size={12} />
            </span>
          </div>
        </Link>

        {/* Platform Governance */}
        <Link
          href="/admin/users?is_platform_admin=true"
          className="group relative block p-5 rounded-xl border border-border bg-card shadow-sm hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
        >
          <div className="flex items-center justify-between text-text-muted">
            <span className="text-xs font-semibold tracking-wide text-text-secondary uppercase">
              Platform Admins
            </span>
            <div className="size-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
              <ShieldCheck size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono text-3xl font-bold tracking-tight text-text-primary">
              <CountUp target={metrics?.platform_admins ?? 0} />
            </span>
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-wider">
              Root Realm
            </span>
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-border/50 flex items-center justify-between text-[11px] text-text-muted">
            <span>Highest privilege authority</span>
            <span className="text-primary font-medium flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
              View <ChevronRight size={12} />
            </span>
          </div>
        </Link>
      </div>

      {/* ── 3. Middle Row: Health, Tools, Plans ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Health */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                  <Server size={16} />
                </div>
                <h2 className="text-sm font-bold text-text-primary">Infrastructure Health</h2>
              </div>
              <Link href="/admin/health" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
                Telemetry <ArrowRight size={12} />
              </Link>
            </div>

            <div className="space-y-2.5 pt-4">
              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-surface-1 border border-border/60 hover:bg-surface-2 transition">
                <span className="flex items-center gap-2 text-text-secondary font-medium">
                  <Database size={15} className="text-text-muted" /> PostgreSQL Engine
                </span>
                <HealthBadge status={health?.subsystems?.database?.status ?? (overview?.health_summary as any)?.database ?? 'healthy'} />
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-surface-1 border border-border/60 hover:bg-surface-2 transition">
                <span className="flex items-center gap-2 text-text-secondary font-medium">
                  <Cpu size={15} className="text-text-muted" /> Redis Cache & Sessions
                </span>
                <HealthBadge status={health?.subsystems?.redis?.status ?? (overview?.health_summary as any)?.redis ?? 'healthy'} />
              </div>

              <div className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-surface-1 border border-border/60 hover:bg-surface-2 transition">
                <span className="flex items-center gap-2 text-text-secondary font-medium">
                  <Layers size={15} className="text-text-muted" /> Celery Task Workers
                </span>
                <HealthBadge status={health?.subsystems?.celery_workers?.status ?? (overview?.health_summary as any)?.celery_workers ?? 'healthy'} />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted">
            <span>Ping telemetry interval: 15s</span>
            <span className="text-emerald-400 font-medium">Live Stream Active</span>
          </div>
        </div>

        {/* Scanner Fleet Configuration */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                  <Wrench size={16} />
                </div>
                <h2 className="text-sm font-bold text-text-primary">Scanner Fleet Status</h2>
              </div>
              <Link href="/admin/tools" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
                Manage Fleet <ArrowRight size={12} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-4">
              <div className="p-3 rounded-lg bg-surface-1 border border-border/60">
                <div className="text-[11px] font-medium text-text-muted uppercase tracking-wider">Total Tools</div>
                <div className="text-2xl font-bold font-mono text-text-primary mt-1">{totalTools}</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-1 border border-border/60">
                <div className="text-[11px] font-medium text-emerald-400 uppercase tracking-wider">Online & Active</div>
                <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">{enabledTools}</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-1 border border-border/60">
                <div className="text-[11px] font-medium text-amber-400 uppercase tracking-wider">Maintenance</div>
                <div className="text-2xl font-bold font-mono text-amber-400 mt-1">{maintenanceTools}</div>
              </div>
              <div className="p-3 rounded-lg bg-surface-1 border border-border/60">
                <div className="text-[11px] font-medium text-rose-400 uppercase tracking-wider">Disabled</div>
                <div className="text-2xl font-bold font-mono text-rose-400 mt-1">{disabledTools}</div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted">
            <span>Global scanner engine availability</span>
            <span className="font-semibold text-text-secondary font-mono">
              {totalTools > 0 ? `${Math.round((enabledTools / totalTools) * 100)}% Operational` : '100%'}
            </span>
          </div>
        </div>

        {/* Subscription Distribution */}
        <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-primary/10 text-primary">
                  <CreditCard size={16} />
                </div>
                <h2 className="text-sm font-bold text-text-primary">Subscription Tiers</h2>
              </div>
              <Link href="/admin/plans" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
                Configure Plans <ArrowRight size={12} />
              </Link>
            </div>

            <div className="space-y-2.5 pt-4">
              {planList.length > 0 ? (
                planList.slice(0, 3).map((p) => {
                  const isEnterprise = p.tier?.toUpperCase() === 'ENTERPRISE';
                  const isPro = p.tier?.toUpperCase() === 'PRO';
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-surface-1 border border-border/60 hover:bg-surface-2 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-text-primary">{p.name}</span>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-extrabold uppercase rounded border ${
                            isEnterprise
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                              : isPro
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                              : 'bg-surface-2 text-text-muted border-border'
                          }`}
                        >
                          {p.tier}
                        </span>
                      </div>
                      <span className="text-text-muted font-mono text-[11px]">
                        {p.max_seats ?? 5} seats · {p.max_scans_per_month ?? 100} scans/mo
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-text-muted py-6 text-center">Standard Free / Pro / Enterprise tiers loaded</div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted">
            <span>{planList.length} Active Plan Definitions</span>
            <span className="text-primary font-medium">Entitlements Ready</span>
          </div>
        </div>
      </div>

      {/* ── 4. Recent Administrative & Security Audit Feed ──── */}
      <div className="p-5 rounded-xl border border-border bg-card shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-md bg-primary/10 text-primary">
              <ShieldAlert size={16} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-text-primary">Recent Administrative & Security Events</h2>
              <p className="text-[11px] text-text-muted">Immutable platform audit trail</p>
            </div>
          </div>
          <Link href="/admin/audit-logs" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
            View All Audit Logs <ArrowRight size={12} />
          </Link>
        </div>

        {logsLoading ? (
          <div className="space-y-2 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 rounded-lg bg-surface-2 animate-pulse" />
            ))}
          </div>
        ) : auditLogs?.items && auditLogs.items.length > 0 ? (
          <div className="divide-y divide-border/50">
            {auditLogs.items.map((log) => (
              <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3 hover:bg-surface-1/40 px-2 rounded-lg transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <MethodBadge action={log.action} />
                  <span className="font-mono text-[11px] text-text-muted shrink-0">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="truncate text-text-primary font-medium">{log.message || log.action}</span>
                </div>

                <div className="flex items-center gap-3 text-text-muted text-[11px] shrink-0 self-end sm:self-auto">
                  <span className="px-2 py-0.5 rounded bg-surface-2 text-text-secondary font-mono text-[10px]">
                    {log.user_email ?? log.user_id ?? 'System'}
                  </span>
                  <span className="text-[10px] text-text-muted">
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-text-muted">
            No recent administrative events recorded in database.
          </div>
        )}
      </div>
    </div>
  );
}
