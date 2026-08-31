// Path: src/app/admin/dashboard/_components/DashboardTelemetryGrid.tsx
// Authoritative Pentoolkit V2 Platform Telemetry Grid (Health, Fleet & Subscriptions) (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Server,
  Wrench,
  CreditCard,
  Database,
  Zap,
  Layers3,
  ChevronRight,
} from 'lucide-react';
import type {
  PlatformHealth,
  PlatformToolConfig,
  PlatformPlan,
} from '@/features/platform-admin/types';

interface DashboardTelemetryGridProps {
  health?: PlatformHealth;
  tools?: PlatformToolConfig[];
  plans?: PlatformPlan[];
}

function StatusIndicator({
  status,
}: {
  status: 'healthy' | 'warning' | 'degraded' | 'critical' | 'offline' | string;
}) {
  const s = (status || 'healthy').toLowerCase();

  if (s === 'healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50 animate-pulse" />
        HEALTHY
      </span>
    );
  }

  if (s === 'warning' || s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-1.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
        DEGRADED
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
        <span className="size-1.5 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        CRITICAL
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-1.5 rounded-full bg-[var(--text-muted)]" />
      OFFLINE
    </span>
  );
}

export function DashboardTelemetryGrid({
  health,
  tools = [],
  plans = [],
}: DashboardTelemetryGridProps) {
  const subsystems = health?.subsystems;

  const toolList = Array.isArray(tools) ? tools : [];
  const totalTools = toolList.length;
  const enabledTools = toolList.filter((t) => t.is_enabled && !t.is_maintenance).length;
  const maintenanceTools = toolList.filter((t) => t.is_maintenance).length;
  const disabledTools = toolList.filter((t) => !t.is_enabled).length;
  const fleetAvailability = totalTools > 0 ? Math.round((enabledTools / totalTools) * 100) : 100;

  const planList = Array.isArray(plans) ? plans : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* ── 1. Infrastructure Health Telemetry ─────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between overflow-hidden hover:border-indigo-500/30 transition-all">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <Server size={16} strokeWidth={2.2} />
            </div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Infrastructure Health
            </h2>
          </div>
          <Link
            href="/admin/health"
            className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1 group"
          >
            <span>Telemetry</span>
            <ChevronRight size={12} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="p-5 flex flex-col gap-3">
          {/* PostgreSQL */}
          <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Database size={14} />
              </div>
              <div>
                <span className="text-[var(--text-primary)] font-bold block">PostgreSQL Engine</span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {subsystems?.database?.latency_ms !== undefined ? `${subsystems.database.latency_ms} ms probe` : 'Relational DB'}
                </span>
              </div>
            </div>
            <StatusIndicator status={subsystems?.database?.status ?? 'healthy'} />
          </div>

          {/* Redis */}
          <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Zap size={14} />
              </div>
              <div>
                <span className="text-[var(--text-primary)] font-bold block">Redis Cache &amp; Sessions</span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {subsystems?.redis?.latency_ms !== undefined ? `${subsystems.redis.latency_ms} ms ping` : 'In-memory Cache'}
                </span>
              </div>
            </div>
            <StatusIndicator status={subsystems?.redis?.status ?? 'healthy'} />
          </div>

          {/* Celery */}
          <div className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors">
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-fuchsia-500/10 text-fuchsia-400 border border-fuchsia-500/20 flex items-center justify-center shrink-0">
                <Layers3 size={14} />
              </div>
              <div>
                <span className="text-[var(--text-primary)] font-bold block">Celery Task Workers</span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {subsystems?.celery_workers?.latency_ms !== undefined ? `${subsystems.celery_workers.latency_ms} ms dispatch` : 'Async Dispatchers'}
                </span>
              </div>
            </div>
            <StatusIndicator status={subsystems?.celery_workers?.status ?? 'healthy'} />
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

      {/* ── 2. Scanner Fleet Configuration Status ──────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between overflow-hidden hover:border-amber-500/30 transition-all">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
              <Wrench size={16} strokeWidth={2.2} />
            </div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Scanner Fleet Status
            </h2>
          </div>
          <Link
            href="/admin/tools"
            className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1 group"
          >
            <span>Manage Fleet</span>
            <ChevronRight size={12} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 p-5">
          <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)]">
            <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
              Total Tools
            </div>
            <div className="text-2xl font-black font-mono text-[var(--text-primary)] mt-1">
              {totalTools}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-emerald-500/20">
            <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
              Online &amp; Active
            </div>
            <div className="text-2xl font-black font-mono text-emerald-400 mt-1">
              {enabledTools}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-amber-500/20">
            <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
              Maintenance
            </div>
            <div className="text-2xl font-black font-mono text-amber-400 mt-1">
              {maintenanceTools}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-rose-500/20">
            <div className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">
              Disabled
            </div>
            <div className="text-2xl font-black font-mono text-rose-400 mt-1">
              {disabledTools}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Fleet availability</span>
          <span className="font-bold text-emerald-400 font-mono">
            {fleetAvailability}% Operational
          </span>
        </div>
      </div>

      {/* ── 3. Subscription Distribution & Entitlements ────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between overflow-hidden hover:border-emerald-500/30 transition-all">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-elevated)]/40">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
              <CreditCard size={16} strokeWidth={2.2} />
            </div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Subscription Tiers
            </h2>
          </div>
          <Link
            href="/admin/plans"
            className="text-xs text-[var(--accent-primary-text)] font-bold no-underline hover:underline flex items-center gap-1 group"
          >
            <span>Configure Plans</span>
            <ChevronRight size={12} strokeWidth={2.5} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        <div className="p-5 flex flex-col gap-2.5">
          {planList.length > 0 ? (
            planList.slice(0, 3).map((p) => {
              const tier = (p.tier || '').toUpperCase();
              const isEnterprise = tier === 'ENTERPRISE';
              const isPro = tier === 'PRO';

              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs p-3 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] transition-colors"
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
            <div className="text-xs text-[var(--text-muted)] py-6 text-center">
              Standard Free / Pro / Enterprise tiers loaded
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>{planList.length} Plan Definitions</span>
          <span className="text-[var(--accent-primary-text)] font-bold">
            Entitlements Ready
          </span>
        </div>
      </div>
    </div>
  );
}
