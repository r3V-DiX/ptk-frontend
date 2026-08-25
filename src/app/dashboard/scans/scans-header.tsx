'use client';
// src/app/dashboard/scans/scans-header.tsx
// Authoritative Pentoolkit V2 Scans Page Header

import React from 'react';
import Link from 'next/link';
import { Radar, Play, RefreshCw } from 'lucide-react';

interface ScansHeaderProps {
  totalOperations: number;
  refreshing: boolean;
  onRefresh: () => void;
}

export function ScansHeader({
  totalOperations,
  refreshing,
  onRefresh,
}: ScansHeaderProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Radar size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[30px] font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3 flex-wrap">
                <span>Vulnerability &amp; Security Scans</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)] shadow-2xs">
                  <span className="size-2 rounded-full bg-indigo-500" />
                  {totalOperations} Total Operation{totalOperations !== 1 ? 's' : ''}
                </span>
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-[14.5px] text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-2xl">
            Automated DAST, network port auditing, sub-domain recon, and perimeter sweeps.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto flex-shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              strokeWidth={2.2}
              className={refreshing ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <Link
            href="/dashboard/scans/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all cursor-pointer whitespace-nowrap no-underline"
          >
            <Play size={15} className="fill-current" />
            <span>New Scan</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
