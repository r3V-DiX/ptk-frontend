'use client';

import React from 'react';
import { Cpu, RefreshCw, Plus, ShieldCheck } from 'lucide-react';

interface FirmwareHeaderProps {
  onUploadClick: () => void;
  onRefresh?: () => void;
  loading?: boolean;
}

export function FirmwareHeader({ onUploadClick, onRefresh, loading }: FirmwareHeaderProps) {
  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
            <Cpu size={20} strokeWidth={2.4} />
          </div>
          <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
            IoT &amp; Firmware Security Lab
          </h1>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
            <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
            Active Engine
          </span>
        </div>

        <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
          <span>Engine: <strong className="text-[var(--text-primary)] font-semibold">Binwalk &amp; Checksec V2</strong></span>
          <span>·</span>
          <span>SBOM: <strong className="text-[var(--text-primary)] font-semibold">CycloneDX 1.5 &amp; SPDX 2.3</strong></span>
          <span>·</span>
          <span>Status: <strong className="text-emerald-500 font-semibold">Operational</strong></span>
        </p>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh assets and metrics"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={loading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>
        )}
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
        >
          <Plus size={15} strokeWidth={2.5} />
          <span>Upload Firmware</span>
        </button>
      </div>
    </div>
  );
}

