'use client';
// src/app/dashboard/scans/scans-header.tsx
// Authoritative Pentoolkit V2 Scans Page Header matching Operations Overview Design System

import React from 'react';
import Link from 'next/link';
import { Layers, Play, RefreshCw } from 'lucide-react';
import { AddScheduleButton, buildAddScheduleHref } from '@/features/scheduled-scans/components/AddScheduleButton';

interface ScansHeaderProps {
  totalOperations: number;
  refreshing: boolean;
  onRefresh: () => void;
  /** Plays the one-time Add Schedule highlight. */
  schedulePulse?: boolean;
}

export function ScansHeader({
  totalOperations,
  refreshing,
  onRefresh,
  schedulePulse = false,
}: ScansHeaderProps) {
  return (
    <header className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 sm:px-5 sm:py-3.5 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xs transition-all duration-300">
      {/* 1. Left Brand & Title */}
      <div className="flex items-center gap-3.5 min-w-0 z-10">
        <div
          className="size-9 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] grid place-items-center shrink-0 shadow-2xs"
          aria-hidden="true"
        >
          <Layers size={18} strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)] m-0 mb-0.5 flex items-center gap-2.5 flex-wrap">
            <span>Vulnerability &amp; Security Scans</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-mono text-[11px] font-bold shadow-xs whitespace-nowrap">
              <i className="size-1.5 rounded-full bg-white animate-pulse shrink-0" />
              <span>{totalOperations}</span>{' '}
              <span>{totalOperations === 1 ? 'Operation' : 'Operations'}</span>
            </span>
          </h1>
          <p className="text-[11.5px] text-[var(--text-muted)] m-0">
            Automated DAST, network port auditing, sub-domain recon, and perimeter sweeps.
          </p>
        </div>
      </div>

      {/* 2. Action Controls */}
      <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto z-10">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 h-8.5 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)] text-[var(--text-primary)] transition-all duration-150 cursor-pointer shadow-2xs disabled:opacity-50 active:scale-[0.98]"
          title="Reload scan data"
          aria-label="Refresh"
        >
          <RefreshCw
            size={13}
            strokeWidth={2}
            className={refreshing ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}
          />
          <span>Refresh</span>
        </button>

        <AddScheduleButton href={buildAddScheduleHref({ kind: 'global' })} pulse={schedulePulse} />

        <Link
          href="/dashboard/scans/new"
          className="inline-flex items-center justify-center gap-1.5 h-8.5 px-3.5 text-xs font-semibold rounded-lg text-white bg-gradient-to-br from-[#6a2bff] to-[#4f14e6] hover:from-[#783cff] hover:to-[#5c21f5] shadow-[0_4px_12px_rgba(91,33,245,0.25)] hover:shadow-[0_8px_18px_rgba(91,33,245,0.35)] transition-all duration-150 cursor-pointer whitespace-nowrap no-underline active:scale-[0.98]"
          title="Start a new scan"
          aria-label="New Scan"
        >
          <Play size={12} className="fill-current" />
          <span>New Scan</span>
        </Link>
      </div>
    </header>
  );
}
