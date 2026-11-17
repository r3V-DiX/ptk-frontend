'use client';

import React from 'react';
import Link from 'next/link';
import {
  Play,
  Pause,
  Pencil,
  Trash2,
  Loader2,
  CalendarClock,
  Layers,
  Globe,
} from 'lucide-react';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';
import { cn } from '@/lib/cn';

interface ScheduledScanHeroProps {
  id: string;
  scan: ScheduledScan;
  displayTitle: string;
  cronDescription: string;
  isBulk: boolean;
  targetCount: number;
  triggering: boolean;
  togglingState: boolean;
  onRunNow: () => void;
  onToggleState: () => void;
  onDeleteClick: () => void;
}

export function ScheduledScanHero({
  id,
  scan,
  displayTitle,
  cronDescription,
  isBulk,
  targetCount,
  triggering,
  togglingState,
  onRunNow,
  onToggleState,
  onDeleteClick,
}: ScheduledScanHeroProps) {
  const isPaused = !scan.is_active;
  const isRunning = Boolean(scan.active_execution);
  const runNowDisabled = triggering || isPaused || isRunning;
  const runNowTitle = isPaused
    ? 'Cannot trigger a paused schedule. Resume it first.'
    : isRunning
    ? `Scan is actively running (${scan.active_execution?.progress_percent ?? 0}%)`
    : 'Trigger scan immediately';

  return (
    <div className="p-5 sm:p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-2 min-w-0 flex-1">
        {/* Status Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border',
              scan.is_active
                ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border-amber-500/20'
            )}
          >
            <span
              className={cn(
                'size-1.5 rounded-full',
                scan.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              )}
            />
            {scan.is_active ? 'Active Cadence' : 'Schedule Paused'}
          </span>

          {isBulk ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Layers size={11} />
              Bulk Fleet ({targetCount} targets)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Globe size={11} />
              Single Target
            </span>
          )}

          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {scan.timezone || 'UTC'}
          </span>
        </div>

        {/* Heading */}
        <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] m-0 tracking-tight truncate">
          {displayTitle}
        </h1>

        {/* Recurrence Subtitle */}
        <p className="text-xs sm:text-sm text-[var(--text-muted)] flex items-center gap-2 m-0 flex-wrap">
          <CalendarClock size={14} className="text-indigo-400 shrink-0" />
          <span>{cronDescription}</span>
          <code className="font-mono text-xs px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-bold">
            {scan.cron_expression}
          </code>
        </p>
      </div>

      {/* Action Toolbar */}
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <button
          type="button"
          onClick={onRunNow}
          disabled={runNowDisabled}
          title={runNowTitle}
          aria-label={runNowTitle}
          className={cn(
            'inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold transition shadow-xs',
            runNowDisabled
              ? 'bg-indigo-600/40 text-white/50 cursor-not-allowed shadow-none'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
          )}
        >
          {triggering ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span>Triggering…</span>
            </>
          ) : (
            <>
              <Play size={13} />
              <span>Run Now</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleState}
          disabled={togglingState}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
        >
          {togglingState ? (
            <Loader2 size={13} className="animate-spin text-indigo-400" />
          ) : scan.is_active ? (
            <>
              <Pause size={13} />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play size={13} />
              <span>Resume</span>
            </>
          )}
        </button>

        <Link
          href={`/dashboard/scheduled-scans/${id}/edit`}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
        >
          <Pencil size={13} />
          <span>Edit</span>
        </Link>

        <button
          type="button"
          onClick={onDeleteClick}
          className="inline-flex items-center justify-center size-9 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-500 transition cursor-pointer"
          title="Delete schedule"
          aria-label="Delete schedule"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
