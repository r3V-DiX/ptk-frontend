// Path: src/app/admin/dashboard/_components/DashboardKpiCards.tsx
// Authoritative Pentoolkit V2 Platform Overview KPI & Telemetry Cards (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users,
  Building2,
  Activity,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import type { PlatformOverviewMetrics } from '@/features/platform-admin/types';

interface DashboardKpiCardsProps {
  metrics?: PlatformOverviewMetrics;
}

export function DashboardKpiCards({ metrics }: DashboardKpiCardsProps) {
  const totalUsers = metrics?.total_users ?? 0;
  const activeUsers = metrics?.active_users ?? 0;
  const suspendedUsers = metrics?.suspended_users ?? 0;

  const totalOrgs = metrics?.total_orgs ?? 0;
  const activeOrgs = metrics?.active_orgs ?? 0;
  const suspendedOrgs = metrics?.suspended_orgs ?? 0;

  const totalScans = metrics?.total_scans ?? 0;
  const runningScans = metrics?.running_scans ?? 0;
  const failedScans = metrics?.failed_scans ?? 0;

  const platformAdmins = metrics?.platform_admins ?? 0;

  const userActivePct = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 100;
  const orgActivePct = totalOrgs > 0 ? Math.round((activeOrgs / totalOrgs) * 100) : 100;
  const scanSuccessPct = totalScans > 0 ? Math.max(0, 100 - Math.round((failedScans / totalScans) * 100)) : 100;

  return (
    <section aria-labelledby="platform-kpis-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="platform-kpis-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Platform Core Metrics &amp; Operational Capacity
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Real-Time Governance Telemetry
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* ── 1. Total Platform Users ─────────────────────────────── */}
        <Link
          href={suspendedUsers > 0 ? '/admin/users?status=SUSPENDED' : '/admin/users'}
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/30 transition-all no-underline group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Users size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Platform Users</span>
                <span className="text-[11px] text-[var(--text-muted)]">Global registered accounts</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Identity Pool
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                <CountUp target={totalUsers} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Active: <strong className="text-emerald-400">{userActivePct}%</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, userActivePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/30">
              {activeUsers} Active
            </span>
            <span className="text-[var(--text-muted)] text-[10px]">
              {suspendedUsers} suspended
            </span>
          </div>
        </Link>

        {/* ── 2. Organizations / Tenants ──────────────────────────── */}
        <Link
          href={suspendedOrgs > 0 ? '/admin/organizations?status=SUSPENDED' : '/admin/organizations'}
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 hover:bg-[var(--bg-elevated)]/30 transition-all no-underline group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Building2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Organizations</span>
                <span className="text-[11px] text-[var(--text-muted)]">Multi-tenant isolation</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Tenants
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                <CountUp target={totalOrgs} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Active: <strong className="text-blue-400">{orgActivePct}%</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, orgActivePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded border border-blue-500/30">
              {activeOrgs} Active
            </span>
            <span className="text-[var(--text-muted)] text-[10px]">
              {suspendedOrgs} suspended
            </span>
          </div>
        </Link>

        {/* ── 3. Total Scans Run ──────────────────────────────────── */}
        <Link
          href="/admin/tools"
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 hover:bg-[var(--bg-elevated)]/30 transition-all no-underline group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Scans Run</span>
                <span className="text-[11px] text-[var(--text-muted)]">Scanner execution pipeline</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Fleet Exec
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                <CountUp target={totalScans} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Success: <strong className="text-amber-400">{scanSuccessPct}%</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, scanSuccessPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
              {runningScans} Running
            </span>
            <span className="text-[var(--text-muted)] text-[10px]">
              {failedScans} failed
            </span>
          </div>
        </Link>

        {/* ── 4. Platform Admins & Root Governance ─────────────────── */}
        <Link
          href="/admin/users?is_platform_admin=true"
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 hover:bg-[var(--bg-elevated)]/30 transition-all no-underline group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center group-hover:scale-105 transition-transform">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Platform Admins</span>
                <span className="text-[11px] text-[var(--text-muted)]">Root realm supervisors</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              FULL CONTROL
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                <CountUp target={platformAdmins} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Status: <strong className="text-emerald-400">Guarded</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-500/20 overflow-hidden border border-emerald-500/30">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300 w-full"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span className="text-emerald-400 font-bold">● Root Realm</span>
            <span className="text-[var(--accent-primary-text)] font-bold text-[11px] flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
              View IAM <ChevronRight size={12} strokeWidth={2.5} />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
