// Path: src/app/admin/users/_components/UserKpiCards.tsx
// Authoritative Pentoolkit V2 Platform Users KPI & Telemetry Cards (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { Users, UserCheck, UserX, ShieldCheck } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';

interface UserKpiCardsProps {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  platformAdmins: number;
}

export function UserKpiCards({
  totalUsers,
  activeUsers,
  suspendedUsers,
  platformAdmins,
}: UserKpiCardsProps) {
  const activePct = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 100;
  const suspendedPct = totalUsers > 0 ? Math.round((suspendedUsers / totalUsers) * 100) : 0;
  const adminPct = totalUsers > 0 ? Math.max(1, Math.round((platformAdmins / totalUsers) * 100)) : 0;

  return (
    <section aria-labelledby="users-kpi-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="users-kpi-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Directory &amp; Access Governance Telemetry
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Identity IAM Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* ── 1. Total Registered Accounts ───────────────────────── */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Users size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Directory</span>
                <span className="text-[11px] text-[var(--text-muted)]">Registered accounts</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Directory
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
                <CountUp target={totalUsers} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Active: <strong className="text-[var(--text-secondary)]">{activePct}%</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, activePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Identity Pool</span>
            <span className="text-indigo-400 font-bold">● Managed IAM</span>
          </div>
        </div>

        {/* ── 2. Active Verified Accounts ────────────────────────── */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <UserCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Active Accounts</span>
                <span className="text-[11px] text-[var(--text-muted)]">Full platform access</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              HEALTHY
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
                <CountUp target={activeUsers} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Status: <strong className="text-emerald-500">Nominal</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-500/20 overflow-hidden border border-emerald-500/30">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, activePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Session Authorization</span>
            <span className="text-emerald-500 font-bold">● Unrestricted</span>
          </div>
        </div>

        {/* ── 3. Suspended Accounts ─────────────────────────────── */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
                <UserX size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Suspended</span>
                <span className="text-[11px] text-[var(--text-muted)]">Restricted access</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                suspendedUsers > 0
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
              }`}
            >
              {suspendedUsers > 0 ? `${suspendedUsers} Hold` : '0 Locked'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-rose-600 dark:text-rose-400 tabular-nums font-mono">
                <CountUp target={suspendedUsers} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Ratio: <strong className="text-[var(--text-secondary)]">{suspendedPct}%</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  suspendedUsers > 0 ? 'bg-rose-500 shadow-sm shadow-rose-500/50' : 'bg-transparent'
                }`}
                style={{ width: `${Math.min(100, Math.max(suspendedUsers > 0 ? 8 : 0, suspendedPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Administrative Status</span>
            <span className={suspendedUsers > 0 ? 'text-rose-400 font-bold' : 'text-emerald-500 font-bold'}>
              {suspendedUsers > 0 ? '● Action Required' : '● Clean Record'}
            </span>
          </div>
        </div>

        {/* ── 4. Platform Security & Governance ─────────────────── */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Platform Admins</span>
                <span className="text-[11px] text-[var(--text-muted)]">Cluster authority</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-400 border border-purple-500/20">
              Superusers
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-purple-600 dark:text-purple-400 tabular-nums font-mono">
                <CountUp target={platformAdmins} />
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Privilege: <strong className="text-purple-400">{adminPct}% of pool</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-purple-500/20 overflow-hidden border border-purple-500/30">
              <div
                className="h-full bg-gradient-to-r from-purple-600 to-indigo-500 shadow-sm shadow-purple-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(12, adminPct * 5))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Governance Level</span>
            <span className="text-purple-400 font-bold">● Root Authority</span>
          </div>
        </div>
      </div>
    </section>
  );
}
