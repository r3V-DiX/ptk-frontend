// Path: src/app/admin/privacy/_components/PrivacyKpiCards.tsx
// Authoritative Pentoolkit V2 DPDP & Privacy KPI Telemetry Cards

'use client';

import React from 'react';
import {
  FileText,
  Clock,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import type { PlatformPrivacyStats } from '@/features/platform-admin/types';

interface PrivacyKpiCardsProps {
  stats: PlatformPrivacyStats;
}

export function PrivacyKpiCards({ stats }: PrivacyKpiCardsProps) {
  const total = stats.total_requests || 0;
  const pending = stats.pending_requests || 0;
  const processing = stats.processing_requests || 0;
  const overdue = stats.overdue_requests || 0;

  const pendingPct = total > 0 ? Math.round((pending / total) * 100) : 0;
  const processingPct = total > 0 ? Math.round((processing / total) * 100) : 0;

  return (
    <section aria-labelledby="privacy-kpi-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="privacy-kpi-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-rose-500" />
          Statutory Compliance &amp; DPDP Request Telemetry
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Data Protection &amp; GDPR Suite</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Privacy Requests */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <FileText size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Requests</span>
                <span className="text-[11px] text-[var(--text-muted)]">Data subjects</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Statutory
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums mb-2">
              <CountUp target={total} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 w-full" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Export &amp; Erasure Queue</span>
            <span className="text-emerald-500 font-bold">● Active Intake</span>
          </div>
        </div>

        {/* Pending Review */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                <Clock size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Pending Review</span>
                <span className="text-[11px] text-[var(--text-muted)]">DPO decision</span>
              </div>
            </div>
            <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              pending > 0
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}>
              {pending > 0 ? `${pending} Pending` : 'All Clear'}
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums mb-2">
              <CountUp target={pending} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, pendingPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Officer Authorization</span>
            <span className={pending > 0 ? 'text-amber-400 font-bold' : 'text-[var(--text-muted)]'}>
              {pending > 0 ? '● Action Required' : '● Up to date'}
            </span>
          </div>
        </div>

        {/* In Processing (45d) */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
                <Trash2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Erasure Cooling</span>
                <span className="text-[11px] text-[var(--text-muted)]">45-day timer</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Cooling Armed
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-blue-400 tabular-nums mb-2">
              <CountUp target={processing} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 shadow-sm shadow-blue-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, processingPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Expungement Timer</span>
            <span className="text-blue-400 font-bold">● 45d Countdown</span>
          </div>
        </div>

        {/* SLA Overdue (>45d) */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
                <AlertTriangle size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">SLA Overdue</span>
                <span className="text-[11px] text-[var(--text-muted)]">Statutory breach</span>
              </div>
            </div>
            <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
              overdue > 0
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            }`}>
              {overdue > 0 ? `${overdue} Breached` : '100% On-Time'}
            </span>
          </div>

          <div>
            <div className={`text-3xl sm:text-[34px] font-black tracking-tight tabular-nums mb-2 ${
              overdue > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}>
              <CountUp target={overdue} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  overdue > 0 ? 'bg-rose-500 w-full' : 'bg-emerald-500 w-full'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>DPDP Statutory SLA</span>
            <span className={overdue > 0 ? 'text-rose-400 font-bold' : 'text-emerald-500 font-bold'}>
              {overdue > 0 ? '● Deadline Exceeded' : '● Compliant'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
