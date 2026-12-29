// Path: src/app/admin/llm-observability/_lib/chart-utils.ts
// Range, formatting, tick and colour helpers for the LLM Observability page.

'use client';

import { useMediaQuery } from '@/hooks/use-media-query';
import type { LlmBucket } from '@/features/platform-admin/types';

// ─── Range & bucket ──────────────────────────────────────────────────────────

export type RangeKey = '24h' | '7d' | '30d' | '90d';

export const DEFAULT_RANGE: RangeKey = '7d';

export const RANGE_OPTIONS: ReadonlyArray<{ key: RangeKey; label: string; hours: number }> = [
  { key: '24h', label: '24h', hours: 24 },
  { key: '7d', label: '7 days', hours: 24 * 7 },
  { key: '30d', label: '30 days', hours: 24 * 30 },
  { key: '90d', label: '90 days', hours: 24 * 90 },
];

export const BUCKET_OPTIONS: ReadonlyArray<{ key: LlmBucket; label: string }> = [
  { key: 'hour', label: 'Hour' },
  { key: 'day', label: 'Day' },
];

/** ISO UTC window ending at `anchorMs`. */
export function rangeWindow(range: RangeKey, anchorMs: number): { from: string; to: string } {
  const hours = RANGE_OPTIONS.find(r => r.key === range)?.hours ?? 24 * 7;
  return {
    from: new Date(anchorMs - hours * 3_600_000).toISOString(),
    to: new Date(anchorMs).toISOString(),
  };
}

/** Hourly buckets are only offered up to 7 days. */
export function isHourAllowed(range: RangeKey): boolean {
  return range === '24h' || range === '7d';
}

/** 24h selects Hour, 30/90 days force Day, 7 days keeps the current choice. */
export function bucketForRange(range: RangeKey, current: LlmBucket): LlmBucket {
  if (range === '24h') return 'hour';
  return isHourAllowed(range) ? current : 'day';
}

// ─── Number formatting ───────────────────────────────────────────────────────

const integerFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export function formatCount(n: number): string {
  return integerFormat.format(n);
}

export function formatCompact(n: number): string {
  return compactFormat.format(n);
}

/** Plain thousands separators below one million, compact above (keeps KPI values inside the card). */
export function formatKpiCount(n: number): string {
  return n >= 1_000_000 ? formatCompact(n) : formatCount(n);
}

export function formatUsd(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  if (n === 0) return '$0.00';
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1) {
    return `${sign}$${abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (abs >= 0.01) {
    return `${sign}$${abs.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 })}`;
  }
  // Sub-cent micro-costs: preserve up to 8 decimal places without trailing zeroes.
  return `${sign}$${abs.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 8 })}`;
}

export function formatLatency(ms: number | null | undefined, options?: { subMs?: boolean }): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  if (ms === 0 && options?.subMs) return '<1 ms';
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
}

/** `ratio` is 0–1. */
export function formatPercent(ratio: number): string {
  const pct = ratio * 100;
  return `${pct > 0 && pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1)}%`;
}

export function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

// ─── UTC labels ──────────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

function utcDate(d: Date): string {
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/** Short x-axis label for a bucket start, in UTC. */
export function formatBucketTick(iso: string, bucket: LlmBucket): string {
  const d = new Date(iso);
  return bucket === 'day' ? utcDate(d) : `${utcDate(d)} ${two(d.getUTCHours())}:00`;
}

/** Tooltip label for a bucket start; always marked UTC. */
export function formatBucketTooltip(iso: string, bucket: LlmBucket): string {
  const d = new Date(iso);
  return bucket === 'day' ? `${utcDate(d)} UTC` : `${utcDate(d)}, ${two(d.getUTCHours())}:00 UTC`;
}

export function formatUtcDateTime(iso: string): string {
  const d = new Date(iso);
  return `${utcDate(d)}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())} UTC`;
}

/** Local date, time, and timezone abbreviation in the viewer's browser timezone. */
export function formatLocalDateTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'short',
      });
}

// ─── Ticks ───────────────────────────────────────────────────────────────────

/** Approximate rendered width of one x tick label at the chart font size. */
export const TICK_LABEL_PX: Record<LlmBucket, number> = { hour: 96, day: 60 };

/**
 * Evenly spaced subset of `values` (first and last always kept) that fits `width`
 * without two labels touching.
 */
export function pickTicks<T>(values: readonly T[], width: number, labelPx: number): T[] {
  if (values.length <= 2) return [...values];
  const max = Math.max(2, Math.floor(width / labelPx));
  if (values.length <= max) return [...values];
  // Even stride anchored on the newest point, so labels never bunch up or skip unevenly.
  const stride = Math.ceil(values.length / max);
  const picked: T[] = [];
  for (let i = values.length - 1; i >= 0; i -= stride) picked.unshift(values[i]);
  return picked;
}

/** Label for the dashed placeholder drawn when a chart has fewer than two points. */
export function placeholderLabel(points: number): string {
  return points === 0 ? 'No data in range' : 'Only 1 data point';
}

// ─── Chart theme ─────────────────────────────────────────────────────────────

/** Series colours resolve to app tokens (defined on `.llm-page` in page.tsx) so light and dark both follow the theme. */
export const CHART_COLORS = {
  /** Darkest tone: primary series. */
  primary: 'var(--llm-c1)',
  /** Same hue, different lightness, so paired series are not told apart by hue alone. */
  secondary: 'var(--llm-c2)',
  danger: 'var(--llm-err)',
  ink: 'var(--llm-ink)',
  axis: 'var(--llm-axis)',
  grid: 'var(--llm-grid)',
  placeholder: 'var(--llm-ph)',
} as const;

export const CHART_MOTION = { duration: 800, easing: 'ease-out' } as const;

// ─── Motion ──────────────────────────────────────────────────────────────────

export const COUNT_UP_MS = 900;

/** 0 → 1 with a fast start and a long settle. */
export function easeOutExpo(t: number): number {
  if (t <= 0) return 0;
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
