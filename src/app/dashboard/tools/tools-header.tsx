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
    <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
            <Wrench size={16} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                Security Tool Arsenal
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 font-mono shadow-2xs">
                <span className="size-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                {totalEnabled} Engine{totalEnabled !== 1 ? 's' : ''} Online
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate hidden sm:block">
              Unified execution framework for network reconnaissance, web vulnerability testing, and compliance scanners.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
            title="Sync tool registry with backend engines"
          >
            <RefreshCw
              size={13}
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
