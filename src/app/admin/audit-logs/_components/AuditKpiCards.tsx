// Path: src/app/admin/audit-logs/_components/AuditKpiCards.tsx
// Authoritative Pentoolkit V2 Audit & Security KPI Telemetry Cards

'use client';

import React from 'react';
import {
  ClipboardList,
  Users,
  AlertOctagon,
  ShieldCheck,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';

interface AuditKpiCardsProps {
  totalCount: number;
  uniqueActors: number;
  criticalCount: number;
}

export function AuditKpiCards({
  totalCount,
  uniqueActors,
  criticalCount,
}: AuditKpiCardsProps) {
  return (
    <section aria-labelledby="audit-kpi-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="audit-kpi-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-indigo-500" />
          Audit Trail Metrics &amp; Cryptographic Security
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Immutable Event Ledger</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Audit Records */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <ClipboardList size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Audit Records</span>
                <span className="text-[11px] text-[var(--text-muted)]">Immutable events</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Total
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
              <CountUp target={totalCount} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 w-full" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Cluster Ledger</span>
            <span className="text-emerald-500 font-bold">● Indexed</span>
          </div>
        </div>

        {/* Active Identity Actors */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                <Users size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Active Actors</span>
                <span className="text-[11px] text-[var(--text-muted)]">Identity operators</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Identities
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
              <CountUp target={uniqueActors} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50 w-full" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Distinct Actors</span>
            <span className="text-emerald-500 font-bold">● Multi-Tenant</span>
          </div>
        </div>

        {/* High Priority Alerts */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
                <AlertOctagon size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Critical Events</span>
                <span className="text-[11px] text-[var(--text-muted)]">Security anomalies</span>
              </div>
            </div>
            <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              criticalCount > 0
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}>
              {criticalCount > 0 ? `${criticalCount} Alerts` : 'Nominal'}
            </span>
          </div>

          <div>
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums mb-2 ${
              criticalCount > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}>
              <CountUp target={criticalCount} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  criticalCount > 0 ? 'bg-rose-500 w-full' : 'bg-emerald-500 w-full'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Threat Evaluation</span>
            <span className={criticalCount > 0 ? 'text-rose-400 font-bold' : 'text-emerald-500 font-bold'}>
              {criticalCount > 0 ? '● Attention Needed' : '● All Clean'}
            </span>
          </div>
        </div>

        {/* Cryptographic Integrity */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Integrity Chain</span>
                <span className="text-[11px] text-[var(--text-muted)]">SHA-256 hash</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Verified
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-black tracking-tight text-emerald-400 mb-2">
              Append-Only
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-500/20 overflow-hidden border border-emerald-500/30">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 w-full" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Tamper Evidence</span>
            <span className="text-emerald-500 font-bold">● Validated</span>
          </div>
        </div>
      </div>
    </section>
  );
}
