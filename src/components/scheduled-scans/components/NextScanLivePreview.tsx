// Path: src/components/scheduled-scans/components/NextScanLivePreview.tsx
'use client';

import React, { useMemo } from 'react';
import { Sparkles, AlertCircle } from 'lucide-react';
import { getNextCronOccurrences, getSystemTimezone } from './cron-utils';
import { describeLocal } from '../CronPreview';
import { cn } from '@/lib/cn';

interface NextScanLivePreviewProps {
  cronExpr: string;
  timezone?: string;
  className?: string;
  compact?: boolean;
}

export default function NextScanLivePreview({
  cronExpr,
  timezone,
  className,
}: NextScanLivePreviewProps) {
  const effectiveTz = timezone || getSystemTimezone();
  const occurrences = useMemo(() => {
    return getNextCronOccurrences(cronExpr, effectiveTz, 2);
  }, [cronExpr, effectiveTz]);

  const summary = useMemo(() => {
    return describeLocal(cronExpr);
  }, [cronExpr]);

  const nextOccurrence = occurrences[0];

  if (!cronExpr.trim() || occurrences.length === 0) {
    return (
      <div
        className={cn(
          'px-4 py-2.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 text-xs text-[var(--text-muted)] flex items-center gap-2 backdrop-blur-sm',
          className
        )}
      >
        <AlertCircle size={14} className="text-amber-500 shrink-0" />
        <span>Specify a schedule to calculate the next automated scan.</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/10 via-[var(--bg-elevated)]/90 to-violet-500/10 backdrop-blur-md text-xs font-sans shadow-xs hover:border-indigo-500/40 hover:shadow-indigo-500/5 transition-all duration-300',
        className
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="size-6 rounded-lg bg-gradient-to-br from-indigo-500/25 to-violet-500/20 text-indigo-400 flex items-center justify-center shrink-0 shadow-xs shadow-indigo-500/20 ring-1 ring-indigo-500/30 group-hover:scale-105 transition-transform duration-200">
          <Sparkles size={13} className="animate-pulse" />
        </div>
        <span className="font-semibold text-[var(--text-primary)] truncate tracking-tight text-xs sm:text-sm">
          {summary}
        </span>
      </div>

      {nextOccurrence && (
        <div className="flex items-center gap-2 shrink-0 text-[11px] self-start sm:self-auto">
          <span className="text-[var(--text-muted)] font-medium">Next:</span>
          <span className="font-mono font-bold text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-3 py-1 rounded-full flex items-center gap-2 shadow-xs group-hover:border-indigo-500/50 transition-all duration-200">
            <span className="relative flex size-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-2 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            </span>
            <span>{nextOccurrence.formatted}</span>
            <span className="text-indigo-400/80 font-normal font-sans">({nextOccurrence.relative})</span>
          </span>
        </div>
      )}
    </div>
  );
}

