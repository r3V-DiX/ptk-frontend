'use client';
// src/app/dashboard/tools/tools-header.tsx
// Authoritative Pentoolkit V2 Tools Page Header

import React from 'react';
import { Wrench, RefreshCw } from 'lucide-react';

interface ToolsHeaderProps {
  totalEnabled: number;
  refreshing: boolean;
  onRefresh: () => void;
}

export function ToolsHeader({
  totalEnabled,
  refreshing,
  onRefresh,
}: ToolsHeaderProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Wrench size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[30px] font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3 flex-wrap">
                <span>Security Tool Arsenal</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs font-mono">
                  <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                  {totalEnabled} Engine{totalEnabled !== 1 ? 's' : ''} Online
                </span>
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-[14.5px] text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-2xl">
            Unified execution framework for network reconnaissance, web vulnerability testing, and compliance scanners.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto flex-shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            title="Sync tool registry with backend engines"
          >
            <RefreshCw
              size={15}
              strokeWidth={2.2}
              className={refreshing ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Sync Registry</span>
          </button>
        </div>
      </div>
    </div>
  );
}
