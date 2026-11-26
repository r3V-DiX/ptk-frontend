// Path: src/components/new-scan/components/NewScanHeader.tsx
// Authoritative Pentoolkit V2 Header with Unified Scan Mode Switcher

'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Clock } from 'lucide-react';
import { type ScanMode } from './ModeSwitcher';
import { cn } from '@/lib/cn';

export interface NewScanHeaderProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
}

export function NewScanHeader({ mode, onModeChange }: NewScanHeaderProps) {
  const isSchedule = mode === 'schedule';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[var(--border-subtle)]">
      {/* ── Breadcrumb + Title ── */}
      <div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium mb-1">
          <Link
            href="/dashboard/scans"
            className="hover:text-[var(--text-primary)] transition-colors no-underline text-[var(--text-muted)]"
          >
            Scans
          </Link>
          <span>/</span>
          <span className="text-[var(--text-primary)] font-semibold">New Assessment</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
          New Security Scan
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5 m-0 font-normal">
          Define target boundary, select assessment profile, and launch automated penetration testing.
        </p>
      </div>

      {/* ── Mode Toggle: Immediate vs Scheduled ── */}
      <div
        role="tablist"
        aria-label="Execution schedule toggle"
        className="inline-flex items-center p-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] gap-1 shadow-2xs shrink-0 self-start sm:self-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSchedule}
          onClick={() => onModeChange('single')}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer',
            !isSchedule
              ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          )}
        >
          <Play size={12} className={cn(!isSchedule ? 'text-white' : 'text-[var(--text-muted)]')} />
          <span>Immediate Scan</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={isSchedule}
          onClick={() => onModeChange('schedule')}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all cursor-pointer',
            isSchedule
              ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
          )}
        >
          <Clock size={12} className={cn(isSchedule ? 'text-white' : 'text-[var(--text-muted)]')} />
          <span>Scheduled / Recurring</span>
        </button>
      </div>
    </div>
  );
}

export default NewScanHeader;
