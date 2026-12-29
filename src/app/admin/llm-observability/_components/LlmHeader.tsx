'use client';

import { Activity, RefreshCw } from 'lucide-react';
import type { LlmBucket } from '@/features/platform-admin/types';
import { BUCKET_OPTIONS, RANGE_OPTIONS, isHourAllowed, type RangeKey } from '../_lib/chart-utils';

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<{ key: T; label: string; unavailable?: boolean }>;
  disabled: boolean;
  onChange: (key: T) => void;
}

/** Sibling toggle pattern (elevated track, card-coloured active chip) with the chip sliding between options. */
function Segmented<T extends string>({ label, value, options, disabled, onChange }: SegmentedProps<T>) {
  const activeIndex = Math.max(0, options.findIndex(o => o.key === value));
  return (
    <div
      role="group"
      aria-label={label}
      className="llm-seg relative inline-grid grid-flow-col auto-cols-fr rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-1 shadow-2xs"
      style={{ '--n': options.length, '--idx': activeIndex } as React.CSSProperties}
    >
      <span className="llm-seg-pill" aria-hidden="true" />
      {options.map(o => (
        <button
          key={o.key}
          type="button"
          className="llm-seg-btn"
          aria-pressed={o.key === value}
          disabled={disabled || o.unavailable}
          data-unavailable={o.unavailable || undefined}
          onClick={() => onChange(o.key)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export interface LlmHeaderProps {
  range: RangeKey;
  bucket: LlmBucket;
  /** First load in flight: controls are disabled. */
  isLoading: boolean;
  isFetching: boolean;
  /** A 429 is active: nothing may be sent until it elapses. */
  paused?: boolean;
  onRangeChange: (range: RangeKey) => void;
  onBucketChange: (bucket: LlmBucket) => void;
  onRefresh: () => void;
}

export function LlmHeader({ range, bucket, isLoading, isFetching, paused = false, onRangeChange, onBucketChange, onRefresh }: LlmHeaderProps) {
  const hourAllowed = isHourAllowed(range);
  return (
    <header className="llm-enter w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs sm:p-7" style={{ '--d': '0ms' } as React.CSSProperties}>
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25">
            <Activity size={20} strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <h1 className="m-0 text-2xl font-black tracking-tight text-[var(--text-primary)] sm:text-[28px]">LLM Observability</h1>
            <p className="m-0 text-xs text-[var(--text-muted)] sm:text-[13px]">Calls, tokens, cost and latency across every LLM feature.</p>
          </div>
        </div>

        <div className="llm-enter flex flex-wrap items-center gap-3" style={{ '--d': '60ms' } as React.CSSProperties}>
          <Segmented label="Time range" value={range} options={RANGE_OPTIONS} disabled={isLoading || paused} onChange={onRangeChange} />
          <Segmented
            label="Bucket size"
            value={bucket}
            options={BUCKET_OPTIONS.map(o => (o.key === 'hour' ? { ...o, unavailable: !hourAllowed } : o))}
            disabled={isLoading || paused}
            onChange={onBucketChange}
          />
          <button
            type="button"
            onClick={() => {
              if (!isFetching) onRefresh();
            }}
            aria-disabled={isFetching || undefined}
            disabled={isLoading || paused}
            className="llm-press inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] shadow-2xs transition-colors hover:bg-[var(--bg-hover)] disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-progress"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : undefined} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>
    </header>
  );
}
