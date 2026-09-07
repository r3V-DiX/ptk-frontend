// Path: src/app/admin/firmware/_components/FirmwareHeader.tsx
'use client';

import React from 'react';
import { Cpu, RefreshCw, Trash2 } from 'lucide-react';

interface FirmwareHeaderProps {
  autoRefresh: boolean;
  setAutoRefresh: (val: boolean) => void;
  onRefresh: () => void;
  onOpenJanitor: () => void;
  loading: boolean;
}

export function FirmwareHeader({
  autoRefresh,
  setAutoRefresh,
  onRefresh,
  onOpenJanitor,
  loading,
}: FirmwareHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs">
          <Cpu size={26} strokeWidth={2.2} />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)]">
              Firmware & IoT Security Lab
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              Fleet Plane
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-0.5">
            Cluster-wide firmware binary catalog, multi-tenant execution queue, tool status, and storage telemetry.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={() => setAutoRefresh(!autoRefresh)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-2 ${
            autoRefresh
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
          }`}
        >
          <span className={`size-2 rounded-full ${autoRefresh ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
          {autoRefresh ? 'Auto-sync ON' : 'Paused'}
        </button>

        <button
          onClick={onRefresh}
          className="p-2 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] transition-colors"
          title="Refresh Telemetry"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>

        <button
          onClick={onOpenJanitor}
          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-all flex items-center gap-1.5 shadow-2xs"
        >
          <Trash2 size={14} />
          Run Storage Janitor
        </button>
      </div>
    </div>
  );
}
