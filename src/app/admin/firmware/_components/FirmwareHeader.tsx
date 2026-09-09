// Path: src/app/admin/firmware/_components/FirmwareHeader.tsx
'use client';

import React from 'react';
import { Cpu, RefreshCw, Trash2, Radio } from 'lucide-react';

interface FirmwareHeaderProps {
  autoRefresh: boolean;
  setAutoRefresh: (val: boolean) => void;
  onRefresh: () => void;
  onOpenJanitor: () => void;
  loading: boolean;
  totalAudits?: number;
  activeAudits?: number;
  failedAudits?: number;
  isLive?: boolean;
}

export function FirmwareHeader({
  autoRefresh,
  setAutoRefresh,
  onRefresh,
  onOpenJanitor,
  loading,
  totalAudits = 0,
  activeAudits = 0,
  failedAudits = 0,
  isLive = false,
}: FirmwareHeaderProps) {
  const isDegraded = failedAudits > 0 && activeAudits === 0;
  const isHealthy = failedAudits === 0;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
            <Cpu size={20} strokeWidth={2.4} />
          </div>
          <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
            Firmware &amp; IoT Security Lab
          </h1>

          {/* Standardized System Health Status Badge */}
          <div className="flex items-center pl-1 gap-2">
            {isHealthy ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                Fleet Nominal
              </span>
            ) : isDegraded ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                {failedAudits} Failed Audits
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs">
                <span className="size-2 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400/50 animate-pulse" />
                {activeAudits} Active Audits
              </span>
            )}

            {/* Live Stream Status Pill */}
            {isLive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Stream
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-default)]">
                <span className="size-1.5 rounded-full bg-amber-500" />
                Polling Mode
              </span>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
          <span>Engine: <strong className="text-[var(--text-primary)] font-semibold">Binwalk / Sasquatch v2</strong></span>
          <span>·</span>
          <span>Workers: <strong className="text-[var(--text-primary)] font-semibold">scans.firmware</strong></span>
          <span>·</span>
          <span>Queue Backlog: <strong className="text-[var(--text-secondary)] font-semibold">{activeAudits} active</strong></span>
          <span>·</span>
          <span>Total Processed: <strong className="text-[var(--text-secondary)] font-semibold">{totalAudits}</strong></span>
        </p>
      </div>

      {/* Action Controls matching /admin/health */}
      <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
          <input
            id="admin-firmware-autopoll"
            name="autopoll"
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
          />
          <span className="flex items-center gap-1.5">
            <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
            <span>Auto-poll (12s)</span>
          </span>
        </label>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            strokeWidth={2.4}
            className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
          />
          <span>Poll Now</span>
        </button>

        <button
          type="button"
          onClick={onOpenJanitor}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all shadow-2xs cursor-pointer"
        >
          <Trash2 size={14} strokeWidth={2.2} />
          <span>Storage Janitor</span>
        </button>
      </div>
    </div>
  );
}

