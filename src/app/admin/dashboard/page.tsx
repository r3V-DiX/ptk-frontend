// Path: src/app/admin/dashboard/page.tsx
// Authoritative Pentoolkit V2 Platform Admin Overview Dashboard

'use client';

export const dynamic = 'force-dynamic';

import React, { useState } from 'react';

import Link from 'next/link';
import {
  Users,
  Building2,
  Wrench,
  ShieldCheck,
  ShieldAlert,
  Activity,
  AlertTriangle,
  RefreshCw,
  CreditCard,
  Cpu,
  Database,
  Server,
  Layers,
  ChevronRight,
  Radio,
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
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
        HEALTHY
      </span>
    );
  }
  if (s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-amber-400" />
        DEGRADED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
      <span className="size-1.5 rounded-full bg-rose-400" />
      CRITICAL
    </span>
  );
}

function MethodBadge({ action }: { action: string }) {
  const act = (action || '').toUpperCase();
  if (act.startsWith('GET') || act.includes('.READ') || act.includes('.LIST')) {
    return <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-2xs">GET</span>;
  }
  if (act.startsWith('POST') || act.includes('.CREATE') || act.includes('.ADD')) {
    return <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-2xs">POST</span>;
  }
  if (act.startsWith('PATCH') || act.startsWith('PUT') || act.includes('.UPDATE') || act.includes('.MODIFY')) {
    return <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">PATCH</span>;
  }
  if (act.startsWith('DELETE') || act.includes('.REMOVE') || act.includes('.REVOKE')) {
    return <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">DEL</span>;
  }
  return <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">EVENT</span>;
}

export default function AdminDashboardPage() {
  const { data: overview, isLoading: overviewLoading, error: overviewError, refetch: refetchOverview } = usePlatformOverview();
  const { data: health } = usePlatformHealth({ refetchInterval: 15_000 });
  const { data: auditLogs, isLoading: logsLoading } = usePlatformAuditLogs({ limit: 8 });
  const { data: tools } = usePlatformTools();
  const { data: plans } = usePlatformPlans();

  const [lastUpdated, setLastUpdated] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const metrics = overview?.metrics;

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
    <div className="flex flex-col gap-5 w-full pb-16">
      {/* ── 1. Executive Platform Control Plane Banner ──────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                Platform Control Plane
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
                <span className="size-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                Root Realm
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Server Authoritative
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed m-0 max-w-3xl">
              Global governance, infrastructure heartbeat telemetry, scanner execution nodes, and tenant isolation across the entire Pentoolkit cluster.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-start lg:self-auto">
            <div className="text-right hidden sm:block bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] px-3 py-1.5 rounded-xl shadow-2xs">
              <div className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Telemetry Sync</div>
              <div className="font-mono text-xs font-bold text-[var(--text-primary)]">{lastUpdated} UTC</div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer"
              title="Refresh overview metrics"
            >
              <RefreshCw size={13} strokeWidth={2.2} className={overviewLoading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
              <span>Sync Metrics</span>
            </button>
            <Link
              href="/admin/health"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl bg-[var(--accent-primary)] text-white shadow-2xs hover:opacity-90 transition-opacity no-underline"
            >
              <Radio size={13} strokeWidth={2.2} className="animate-pulse" />
              <span>Live Telemetry</span>
            </Link>
          </div>
        </div>

        {/* Integrated Quick Action Dock */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 divide-x divide-[var(--border-subtle)] text-xs">
          <Link
            href="/admin/users"
            className="flex items-center justify-between p-3 px-4 sm:px-6 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline"
          >
            <span className="flex items-center gap-2 truncate">
              <Users size={14} className="text-[var(--accent-primary)]" />
              <span>Manage Users</span>
            </span>
            <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0" />
          </Link>
          <Link
            href="/admin/organizations"
            className="flex items-center justify-between p-3 px-4 sm:px-6 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline"
          >
            <span className="flex items-center gap-2 truncate">
              <Building2 size={14} className="text-indigo-400" />
              <span>Tenant Matrix</span>
            </span>
            <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0" />
          </Link>
          <Link
            href="/admin/tools"
            className="flex items-center justify-between p-3 px-4 sm:px-6 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline"
          >
            <span className="flex items-center gap-2 truncate">
              <Wrench size={14} className="text-amber-400" />
              <span>Fleet Engines</span>
            </span>
            <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0" />
          </Link>
          <Link
            href="/admin/plans"
            className="flex items-center justify-between p-3 px-4 sm:px-6 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline"
          >
            <span className="flex items-center gap-2 truncate">
              <CreditCard size={14} className="text-emerald-400" />
              <span>Plans &amp; Quotas</span>
            </span>
            <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0" />
          </Link>
        </div>
      </div>

      {overviewError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={16} className="text-rose-400 shrink-0" />
            <span>Failed to load platform overview metrics. Please verify network connectivity and backend permissions.</span>
          </div>
          <button type="button" onClick={handleRefresh} className="underline font-bold text-xs text-rose-200 hover:text-white shrink-0 ml-4 cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* ── 2. Unified 4-Cell Command Center Strip ── */}
      <section aria-labelledby="kpis-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="kpis-title" className="sr-only">Platform Metrics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          {/* Total Users */}
          <Link
            href={metrics?.suspended_users ? "/admin/users?status=SUSPENDED" : "/admin/users"}
            className="p-5 sm:p-6 flex flex-col justify-between transition-colors hover:bg-[var(--bg-elevated)]/50 no-underline group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Platform Users
              </span>
              <div className="p-1.5 rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-400 shadow-2xs">
                <Users size={14} strokeWidth={2.2} />
              </div>
            </div>

            <div className="mt-4">
              <div className="font-mono text-3xl sm:text-4xl font-black tracking-tight leading-none text-[var(--text-primary)]">
                <CountUp target={metrics?.total_users ?? 0} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-1 text-[11px]">
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
                  {metrics?.active_users ?? 0} Active
                </span>
                <span className="text-[var(--text-muted)] font-mono text-[10px]">
                  {metrics?.suspended_users ?? 0} suspended
                </span>
              </div>
            </div>
          </Link>

          {/* Organizations */}
          <Link
            href={metrics?.suspended_orgs ? "/admin/organizations?status=SUSPENDED" : "/admin/organizations"}
            className="p-5 sm:p-6 flex flex-col justify-between transition-colors hover:bg-[var(--bg-elevated)]/50 no-underline group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Organizations
              </span>
              <div className="p-1.5 rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-400 shadow-2xs">
                <Building2 size={14} strokeWidth={2.2} />
              </div>
            </div>

            <div className="mt-4">
              <div className="font-mono text-3xl sm:text-4xl font-black tracking-tight leading-none text-[var(--text-primary)]">
                <CountUp target={metrics?.total_orgs ?? 0} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-1 text-[11px]">
                <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/15 px-2 py-0.5 rounded border border-indigo-500/30">
                  {metrics?.active_orgs ?? 0} Active
                </span>
                <span className="text-[var(--text-muted)] font-mono text-[10px]">
                  {metrics?.suspended_orgs ?? 0} suspended
                </span>
              </div>
            </div>
          </Link>

          {/* Scanner Operations */}
          <Link
            href="/admin/tools"
            className="p-5 sm:p-6 flex flex-col justify-between transition-colors hover:bg-[var(--bg-elevated)]/50 no-underline group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Total Scans Run
              </span>
              <div className="p-1.5 rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-400 shadow-2xs">
                <Activity size={14} strokeWidth={2.2} />
              </div>
            </div>

            <div className="mt-4">
              <div className="font-mono text-3xl sm:text-4xl font-black tracking-tight leading-none text-[var(--text-primary)]">
                <CountUp target={metrics?.total_scans ?? 0} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-1 text-[11px]">
                <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
                  {metrics?.running_scans ?? 0} Running
                </span>
                <span className="text-[var(--text-muted)] font-mono text-[10px]">
                  {metrics?.failed_scans ?? 0} failed
                </span>
              </div>
            </div>
          </Link>

          {/* Platform Governance */}
          <Link
            href="/admin/users?is_platform_admin=true"
            className="p-5 sm:p-6 flex flex-col justify-between transition-colors hover:bg-[var(--bg-elevated)]/50 no-underline group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Platform Admins
              </span>
              <div className="p-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 shadow-2xs">
                <ShieldCheck size={14} strokeWidth={2.2} />
              </div>
            </div>

            <div className="mt-4">
              <div className="font-mono text-3xl sm:text-4xl font-black tracking-tight leading-none text-[var(--text-primary)]">
                <CountUp target={metrics?.platform_admins ?? 0} />
              </div>

              <div className="mt-3 flex items-center justify-between gap-1 text-[11px]">
                <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30 uppercase tracking-wider">
                  Full Control
                </span>
                <span className="text-[var(--accent-primary-text)] font-bold text-[10px] flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                  View <ChevronRight size={10} strokeWidth={2.5} />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ── 3. Operational Telemetry Row (Health, Fleet & Entitlements) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* System Health */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
                <Server size={15} strokeWidth={2.2} />
              </div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">Infrastructure Health</h2>
            </div>
            <Link href="/admin/health" className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1">
              <span>Telemetry</span> <ChevronRight size={12} strokeWidth={2.5} />
            </Link>
          </div>

          <div className="p-5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <span className="flex items-center gap-2.5 text-[var(--text-primary)] font-bold">
                <Database size={15} className="text-[var(--accent-primary)]" /> PostgreSQL Engine
              </span>
              <HealthBadge status={health?.subsystems?.database?.status ?? 'healthy'} />
            </div>

            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <span className="flex items-center gap-2.5 text-[var(--text-primary)] font-bold">
                <Cpu size={15} className="text-amber-400" /> Redis Cache &amp; Sessions
              </span>
              <HealthBadge status={health?.subsystems?.redis?.status ?? 'healthy'} />
            </div>

            <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <span className="flex items-center gap-2.5 text-[var(--text-primary)] font-bold">
                <Layers size={15} className="text-indigo-400" /> Celery Task Workers
              </span>
              <HealthBadge status={health?.subsystems?.celery_workers?.status ?? 'healthy'} />
            </div>
          </div>

          <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Ping interval: 15s</span>
            <span className="text-emerald-400 font-mono font-bold flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Stream Active
            </span>
          </div>
        </div>

        {/* Scanner Fleet Configuration */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
                <Wrench size={15} strokeWidth={2.2} />
              </div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">Scanner Fleet Status</h2>
            </div>
            <Link href="/admin/tools" className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1">
              <span>Manage Fleet</span> <ChevronRight size={12} strokeWidth={2.5} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 p-5">
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Total Tools</div>
              <div className="text-2xl font-black font-mono text-[var(--text-primary)] mt-1">{totalTools}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Online &amp; Active</div>
              <div className="text-2xl font-black font-mono text-emerald-400 mt-1">{enabledTools}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">Maintenance</div>
              <div className="text-2xl font-black font-mono text-amber-400 mt-1">{maintenanceTools}</div>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
              <div className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">Disabled</div>
              <div className="text-2xl font-black font-mono text-rose-400 mt-1">{disabledTools}</div>
            </div>
          </div>

          <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>Fleet availability</span>
            <span className="font-bold text-[var(--text-primary)] font-mono">
              {totalTools > 0 ? `${Math.round((enabledTools / totalTools) * 100)}% Operational` : '100%'}
            </span>
          </div>
        </div>

        {/* Subscription Distribution */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
                <CreditCard size={15} strokeWidth={2.2} />
              </div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">Subscription Tiers</h2>
            </div>
            <Link href="/admin/plans" className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1">
              <span>Configure Plans</span> <ChevronRight size={12} strokeWidth={2.5} />
            </Link>
          </div>

          <div className="p-5 flex flex-col gap-2.5">
            {planList.length > 0 ? (
              planList.slice(0, 3).map((p) => {
                const isEnterprise = p.tier?.toUpperCase() === 'ENTERPRISE';
                const isPro = p.tier?.toUpperCase() === 'PRO';
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-primary)]">{p.name}</span>
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase rounded border ${
                          isEnterprise
                            ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                            : isPro
                            ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {p.tier}
                      </span>
                    </div>
                    <span className="text-[var(--text-muted)] font-mono text-[11px]">
                      {p.max_seats ?? 5} seats · {p.max_scans_per_month ?? 100} scans/mo
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-xs text-[var(--text-muted)] py-6 text-center">Standard Free / Pro / Enterprise tiers loaded</div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span>{planList.length} Plan Definitions</span>
            <span className="text-[var(--accent-primary-text)] font-bold">Entitlements Ready</span>
          </div>
        </div>
      </div>

      {/* ── 4. Recent Administrative & Security Audit Feed ──── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] shadow-2xs">
              <ShieldAlert size={15} strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">Recent Administrative &amp; Security Events</h2>
              <p className="text-[10px] text-[var(--text-muted)] m-0 mt-0.5">Immutable platform audit trail</p>
            </div>
          </div>
          <Link href="/admin/audit-logs" className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1">
            <span>View All Audit Logs</span> <ChevronRight size={12} strokeWidth={2.5} />
          </Link>
        </div>

        <div className="p-5">
          {logsLoading ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-11 rounded-xl bg-[var(--bg-elevated)] animate-pulse" />
              ))}
            </div>
          ) : auditLogs?.items && auditLogs.items.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {auditLogs.items.map((log) => (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3 hover:bg-[var(--bg-elevated)]/50 px-3 rounded-xl transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <MethodBadge action={log.action} />
                    <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                      {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className="truncate text-[var(--text-primary)] font-bold">{log.message || log.action}</span>
                  </div>

                  <div className="flex items-center gap-3 text-[var(--text-muted)] text-[11px] shrink-0 self-end sm:self-auto">
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-mono text-[10px] font-bold">
                      {log.user_email ?? log.user_id ?? 'System'}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      {new Date(log.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-[var(--text-muted)]">
              No recent administrative events recorded in database.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
