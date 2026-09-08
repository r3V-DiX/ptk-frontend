// Path: src/app/admin/dashboard/_components/DashboardHeader.tsx
// Authoritative Pentoolkit V2 Platform Control Plane Header & Telemetry Actions (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  RefreshCw,
  Radio,
  Users,
  Building2,
  Wrench,
  CreditCard,
  ChevronRight,
  Activity,
  ShieldAlert,
} from 'lucide-react';

interface DashboardHeaderProps {
  status: 'healthy' | 'degraded' | 'critical' | string;
  environment?: string;
  version?: string;
  uptime?: string;
  platformAdminsCount?: number;
  autoRefresh: boolean;
  onAutoRefreshToggle: (enabled: boolean) => void;
  onRefresh: () => void;
  isLoading: boolean;
  updatedString: string;
  isLive?: boolean;
  lastStreamAt?: Date | null;
}

export function DashboardHeader({
  status,
  environment = 'Production',
  version = '2.0.0',
  uptime = '99.99%',
  platformAdminsCount = 3,
  autoRefresh,
  onAutoRefreshToggle,
  onRefresh,
  isLoading,
  updatedString,
  isLive,
  lastStreamAt,
}: DashboardHeaderProps) {
  const s = (status || 'healthy').toLowerCase();
  const isHealthy = s === 'healthy';
  const isDegraded = s === 'degraded' || s === 'warning';

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* ── Top Header Bar ────────────────────────────────────────── */}
      <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <ShieldCheck size={22} strokeWidth={2.4} />
            </div>

            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform Control Plane
            </h1>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              <span className="size-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
              Root Realm
            </span>

            <div className="flex items-center gap-2 pl-1">
              {isHealthy ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                  <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
                  Server Authoritative
                </span>
              ) : isDegraded ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                  <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                  Subsystems Degraded
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
                  <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
                  Cluster Alert
                </span>
              )}
              {isLive !== undefined && (
                isLive ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs" title={lastStreamAt ? `Last streamed update: ${lastStreamAt.toLocaleTimeString()}` : 'Live WebSocket Stream Active'}>
                    <span className="size-2 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
                    <span>Live Stream</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]" title="Connecting to WebSocket stream...">
                    <span>Polling Mode</span>
                  </span>
                )
              )}
            </div>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>{environment}</span>
            <span>·</span>
            <span>v{version}</span>
            <span>·</span>
            <span>
              Uptime: <strong className="text-[var(--text-primary)] font-semibold">{uptime}</strong>
            </span>
            <span>·</span>
            <span>
              Super Admins: <strong className="text-purple-400 font-semibold">{platformAdminsCount}</strong>
            </span>
            <span>·</span>
            <span>Updated {updatedString}</span>
            {isLive && lastStreamAt && (
              <>
                <span>·</span>
                <span className="text-emerald-400 font-semibold">Stream: {lastStreamAt.toLocaleTimeString()}</span>
              </>
            )}
          </p>
        </div>

        {/* Polling & Telemetry Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              id="admin-dashboard-autopoll"
              name="autopoll"
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => onAutoRefreshToggle(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio
                size={13}
                className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'}
              />
              <span>Auto-poll (15s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh overview metrics"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Sync Metrics</span>
          </button>

          <Link
            href="/admin/health"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:opacity-95 transition-all no-underline"
          >
            <Radio size={14} strokeWidth={2.4} className="animate-pulse" />
            <span>Live Telemetry</span>
          </Link>
        </div>
      </div>

      {/* ── High-Tech Integrated Navigation Dock ──────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 divide-x divide-[var(--border-subtle)] text-xs">
        <Link
          href="/admin/users"
          className="flex items-center justify-between p-3.5 px-4 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline group"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Users size={15} className="text-indigo-400 group-hover:scale-110 transition-transform" />
            <span>Manage Users</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/admin/organizations"
          className="flex items-center justify-between p-3.5 px-4 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline group"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Building2 size={15} className="text-blue-400 group-hover:scale-110 transition-transform" />
            <span>Tenant Matrix</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/admin/tools"
          className="flex items-center justify-between p-3.5 px-4 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline group"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Wrench size={15} className="text-amber-400 group-hover:scale-110 transition-transform" />
            <span>Fleet Engines</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/admin/plans"
          className="flex items-center justify-between p-3.5 px-4 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline group"
        >
          <span className="flex items-center gap-2.5 truncate">
            <CreditCard size={15} className="text-emerald-400 group-hover:scale-110 transition-transform" />
            <span>Plans &amp; Quotas</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/admin/audit-logs"
          className="flex items-center justify-between p-3.5 px-4 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline group"
        >
          <span className="flex items-center gap-2.5 truncate">
            <ShieldAlert size={15} className="text-rose-400 group-hover:scale-110 transition-transform" />
            <span>Audit &amp; Security</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/admin/health"
          className="flex items-center justify-between p-3.5 px-4 hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-bold transition-colors no-underline group"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Activity size={15} className="text-teal-400 group-hover:scale-110 transition-transform" />
            <span>System Health</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
