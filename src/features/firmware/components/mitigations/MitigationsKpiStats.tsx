'use client';

import React from 'react';
import { Flame, ShieldCheck, ShieldAlert, Cpu, Sparkles, Filter } from 'lucide-react';
import type { MitigationStats } from './mitigationUtils';

interface MitigationsKpiStatsProps {
  stats: MitigationStats;
  activeFilter?: string;
  onSelectFilter?: (filter: string) => void;
}

export function MitigationsKpiStats({
  stats,
  activeFilter = 'ALL',
  onSelectFilter,
}: MitigationsKpiStatsProps) {
  if (stats.total === 0) return null;

  const canaryPct = Math.round((stats.canaryPass / stats.total) * 100);
  const nxPct = Math.round((stats.nxPass / stats.total) * 100);
  const piePct = Math.round((stats.piePass / stats.total) * 100);
  const fullyHardenedPct = Math.round((stats.fullHardened / stats.total) * 100);

  const handleCardClick = (filterKey: string) => {
    if (!onSelectFilter) return;
    onSelectFilter(activeFilter === filterKey ? 'ALL' : filterKey);
  };

  return (
    <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {/* 1. Stack Canaries */}
      <div
        onClick={() => handleCardClick('NO_CANARY')}
        className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between space-y-2.5 ${
          activeFilter === 'NO_CANARY'
            ? 'bg-rose-500/10 border-rose-500/50 shadow-sm ring-1 ring-rose-500/30'
            : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/60'
        }`}
        title="Click to filter binaries missing Stack Canaries"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--text-muted)] font-semibold">Stack Canaries</span>
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border ${
              canaryPct >= 75
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}
          >
            {canaryPct}%
          </span>
        </div>
        <div>
          <div className="text-xl font-black font-mono text-[var(--text-primary)]">
            {stats.canaryPass}
            <span className="text-xs text-[var(--text-muted)] font-normal ml-1">/ {stats.total}</span>
          </div>
          <div className="w-full h-1 rounded-full bg-[var(--bg-elevated)] mt-1.5 overflow-hidden">
            <div
              className={`h-full ${canaryPct >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
              style={{ width: `${canaryPct}%` }}
            />
          </div>
        </div>
        <div className="text-[10px] font-mono text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
          <span>{stats.total - stats.canaryPass} unshielded</span>
          {activeFilter === 'NO_CANARY' && <span className="text-rose-500 font-bold">Filtered</span>}
        </div>
      </div>

      {/* 2. NX / DEP */}
      <div
        onClick={() => handleCardClick('NO_NX')}
        className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between space-y-2.5 ${
          activeFilter === 'NO_NX'
            ? 'bg-rose-500/10 border-rose-500/50 shadow-sm ring-1 ring-rose-500/30'
            : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/60'
        }`}
        title="Click to filter binaries with executable stack (No NX)"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--text-muted)] font-semibold">NX / DEP Stack</span>
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border ${
              nxPct >= 75
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}
          >
            {nxPct}%
          </span>
        </div>
        <div>
          <div className="text-xl font-black font-mono text-[var(--text-primary)]">
            {stats.nxPass}
            <span className="text-xs text-[var(--text-muted)] font-normal ml-1">/ {stats.total}</span>
          </div>
          <div className="w-full h-1 rounded-full bg-[var(--bg-elevated)] mt-1.5 overflow-hidden">
            <div
              className={`h-full ${nxPct >= 75 ? 'bg-emerald-500' : 'bg-rose-500'}`}
              style={{ width: `${nxPct}%` }}
            />
          </div>
        </div>
        <div className="text-[10px] font-mono text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
          <span>{stats.total - stats.nxPass} executable</span>
          {activeFilter === 'NO_NX' && <span className="text-rose-500 font-bold">Filtered</span>}
        </div>
      </div>

      {/* 3. PIE / ASLR */}
      <div
        onClick={() => handleCardClick('NO_PIE')}
        className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between space-y-2.5 ${
          activeFilter === 'NO_PIE'
            ? 'bg-amber-500/10 border-amber-500/50 shadow-sm ring-1 ring-amber-500/30'
            : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/60'
        }`}
        title="Click to filter binaries missing PIE (Fixed Text)"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--text-muted)] font-semibold">PIE (ASLR)</span>
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded border ${
              piePct >= 75
                ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
            }`}
          >
            {piePct}%
          </span>
        </div>
        <div>
          <div className="text-xl font-black font-mono text-[var(--text-primary)]">
            {stats.piePass}
            <span className="text-xs text-[var(--text-muted)] font-normal ml-1">/ {stats.total}</span>
          </div>
          <div className="w-full h-1 rounded-full bg-[var(--bg-elevated)] mt-1.5 overflow-hidden">
            <div className="h-full bg-indigo-500" style={{ width: `${piePct}%` }} />
          </div>
        </div>
        <div className="text-[10px] font-mono text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
          <span>{stats.total - stats.piePass} fixed text</span>
          {activeFilter === 'NO_PIE' && <span className="text-amber-500 font-bold">Filtered</span>}
        </div>
      </div>

      {/* 4. Dangerous C Calls */}
      <div
        onClick={() => handleCardClick('UNSAFE_FUNCS')}
        className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between space-y-2.5 ${
          activeFilter === 'UNSAFE_FUNCS'
            ? 'bg-rose-500/10 border-rose-500/50 shadow-sm ring-1 ring-rose-500/30'
            : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/60'
        }`}
        title="Click to filter binaries containing dangerous C library calls"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--text-muted)] font-semibold flex items-center gap-1">
            <Flame size={12} className="text-rose-500" />
            Dangerous Calls
          </span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            {stats.binariesWithUnsafeCalls} bins
          </span>
        </div>
        <div>
          <div className="text-xl font-black font-mono text-rose-600 dark:text-rose-400">
            {stats.totalUnsafeCalls}
            <span className="text-xs text-[var(--text-muted)] font-normal ml-1">calls</span>
          </div>
          <div className="w-full h-1 rounded-full bg-[var(--bg-elevated)] mt-1.5 overflow-hidden">
            <div
              className="h-full bg-rose-500"
              style={{ width: `${Math.min(100, Math.max(10, (stats.binariesWithUnsafeCalls / stats.total) * 100))}%` }}
            />
          </div>
        </div>
        <div className="text-[10px] font-mono text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
          <span>Symbol sinks</span>
          {activeFilter === 'UNSAFE_FUNCS' && <span className="text-rose-500 font-bold">Filtered</span>}
        </div>
      </div>

      {/* 5. Fully Hardened */}
      <div
        onClick={() => handleCardClick('FULLY_HARDENED')}
        className={`p-3.5 rounded-xl border transition-all cursor-pointer select-none flex flex-col justify-between space-y-2.5 ${
          activeFilter === 'FULLY_HARDENED'
            ? 'bg-emerald-500/10 border-emerald-500/50 shadow-sm ring-1 ring-emerald-500/30'
            : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/60'
        }`}
        title="Click to filter fully hardened binaries (Canary + NX + PIE + RELRO)"
      >
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--text-muted)] font-semibold flex items-center gap-1">
            <ShieldCheck size={12} className="text-emerald-500" />
            Fully Hardened
          </span>
          <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {fullyHardenedPct}%
          </span>
        </div>
        <div>
          <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            {stats.fullHardened}
            <span className="text-xs text-[var(--text-muted)] font-normal ml-1">/ {stats.total}</span>
          </div>
          <div className="w-full h-1 rounded-full bg-[var(--bg-elevated)] mt-1.5 overflow-hidden">
            <div className="h-full bg-emerald-500" style={{ width: `${fullyHardenedPct}%` }} />
          </div>
        </div>
        <div className="text-[10px] font-mono text-[var(--text-muted)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
          <span>All 4 flags enabled</span>
          {activeFilter === 'FULLY_HARDENED' && <span className="text-emerald-500 font-bold">Filtered</span>}
        </div>
      </div>
    </div>
  );
}

