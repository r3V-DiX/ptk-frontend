// Path: src/app/admin/tools/_components/ToolKpiCards.tsx
// Authoritative Pentoolkit V2 Scanner Fleet KPI Telemetry Cards

'use client';

import React from 'react';
import { Wrench, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';

export type ToolStatusFilter = 'all' | 'active' | 'maintenance' | 'inactive';

interface ToolKpiCardsProps {
  totalCount: number;
  enabledCount: number;
  maintenanceCount: number;
  disabledCount: number;
  statusFilter?: ToolStatusFilter;
  onSelectStatusFilter?: (status: ToolStatusFilter) => void;
}

export function ToolKpiCards({
  totalCount,
  enabledCount,
  maintenanceCount,
  disabledCount,
  statusFilter = 'all',
  onSelectStatusFilter,
}: ToolKpiCardsProps) {
  const enabledPct = totalCount > 0 ? Math.round((enabledCount / totalCount) * 100) : 100;
  const maintenancePct = totalCount > 0 ? Math.round((maintenanceCount / totalCount) * 100) : 0;
  const disabledPct = totalCount > 0 ? Math.round((disabledCount / totalCount) * 100) : 0;

  return (
    <section aria-labelledby="fleet-kpis-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="fleet-kpis-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-indigo-500" />
          Scanner Fleet Engines &amp; Capacity Telemetry
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">Execution Engine Governance · Click to filter</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Scanner Engines */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectStatusFilter?.('all')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectStatusFilter?.('all'); }}
          className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 cursor-pointer transition-all duration-200 ${
            statusFilter === 'all'
              ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-md shadow-indigo-500/10'
              : 'border-[var(--border-default)] hover:border-indigo-500/50 hover:bg-[var(--bg-elevated)]/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Wrench size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Fleet Size</span>
                <span className="text-[11px] text-[var(--text-muted)]">Scanner modules</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Engines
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
            <span>Registered Scanners</span>
            <span className="text-emerald-500 font-bold">● Active Fleet</span>
          </div>
        </div>

        {/* Online & Enabled */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectStatusFilter?.('active')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectStatusFilter?.('active'); }}
          className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 cursor-pointer transition-all duration-200 ${
            statusFilter === 'active'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md shadow-emerald-500/10'
              : 'border-[var(--border-default)] hover:border-emerald-500/50 hover:bg-[var(--bg-elevated)]/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center">
                <CheckCircle2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Online &amp; Active</span>
                <span className="text-[11px] text-[var(--text-muted)]">Execution ready</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              ONLINE
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums mb-2">
              <CountUp target={enabledCount} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(10, enabledPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Fleet Availability</span>
            <span className="text-emerald-500 font-bold">{enabledPct}% Ready</span>
          </div>
        </div>

        {/* Maintenance */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectStatusFilter?.('maintenance')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectStatusFilter?.('maintenance'); }}
          className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 cursor-pointer transition-all duration-200 ${
            statusFilter === 'maintenance'
              ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-md shadow-amber-500/10'
              : 'border-[var(--border-default)] hover:border-amber-500/50 hover:bg-[var(--bg-elevated)]/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center">
                <AlertTriangle size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Maintenance</span>
                <span className="text-[11px] text-[var(--text-muted)]">Paused engines</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {maintenanceCount > 0 ? `${maintenanceCount} Paused` : 'Nominal'}
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums mb-2">
              <CountUp target={maintenanceCount} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, maintenancePct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Maintenance Window</span>
            <span className={maintenanceCount > 0 ? 'text-amber-400 font-bold' : 'text-[var(--text-muted)]'}>
              {maintenanceCount > 0 ? 'Active Window' : 'None Paused'}
            </span>
          </div>
        </div>

        {/* Disabled / Offline */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectStatusFilter?.('inactive')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectStatusFilter?.('inactive'); }}
          className={`p-5 sm:p-6 rounded-2xl border bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 cursor-pointer transition-all duration-200 ${
            statusFilter === 'inactive'
              ? 'border-rose-500 ring-2 ring-rose-500/20 shadow-md shadow-rose-500/10'
              : 'border-[var(--border-default)] hover:border-rose-500/50 hover:bg-[var(--bg-elevated)]/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
                <XCircle size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Disabled / Offline</span>
                <span className="text-[11px] text-[var(--text-muted)]">Decommissioned</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {disabledCount > 0 ? `${disabledCount} Offline` : '0 Offline'}
            </span>
          </div>

          <div>
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-rose-400 tabular-nums mb-2">
              <CountUp target={disabledCount} />
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-red-500 shadow-sm shadow-rose-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, disabledPct))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Deactivated Tools</span>
            <span className={disabledCount > 0 ? 'text-rose-400 font-bold' : 'text-[var(--text-muted)]'}>
              {disabledCount > 0 ? 'Blocked' : 'All Online'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

