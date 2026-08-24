'use client';

/**
 * src/features/reports/components/ReportStatCard.tsx
 *
 * Reports-specific stat card (Chunk 4). Neither existing candidate primitive
 * fit without hacking it:
 *   - MetricCard (src/components/ui/ptk/cards/MetricCard.tsx) has no icon
 *     slot at all (CSS-class-based, label/value/delta/footer only) — the
 *     task explicitly asks for a mapped icon per card.
 *   - SecurityKpis (src/features/dashboard/components/SecurityKpis.tsx) has
 *     exactly the right visual language (icon chip + CountUp + label + sub)
 *     but isn't a reusable component — it builds a hardcoded 6-tile array
 *     inline and isn't parameterized for external use.
 *
 * This component reuses SecurityKpis' exact visual treatment (same border
 * radius, border/shadow classes, icon-chip sizing, CountUp usage, font
 * scale) as a properly parameterized, reusable card — rather than either
 * hacking MetricCard or duplicating SecurityKpis' inline markup a second
 * time. The one deliberate departure from SecurityKpis: no "urgent"
 * whole-card tinting — severity color here is only ever applied to the
 * icon chip and secondary text, per this chunk's explicit instruction to
 * keep the card shell neutral.
 */

import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import CountUp from '@/components/ui/CountUp';
import { Skeleton } from '@/components/ui/design-system/metrics';

interface ReportStatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  /** Icon chip foreground color (CSS variable/color string). Defaults to
   * the neutral muted tone — the card shell itself never changes color. */
  accentColor?: string;
  accentBg?: string;
  /** Optional formatter applied to the animated value (e.g. toLocaleString
   * for large counts) — CountUp has no built-in formatting. */
  format?: (n: number) => string;
  /** Optional line under the number — a comparison, a breakdown, or a
   * short static caption. */
  secondary?: ReactNode;
}

export function ReportStatCard({
  label,
  value,
  icon: Icon,
  accentColor,
  accentBg,
  format,
  secondary,
}: ReportStatCardProps) {
  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col justify-between shadow-xs transition-colors hover:border-[var(--border-strong)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
          {label}
        </span>
        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] shadow-2xs"
          style={{
            backgroundColor: accentBg ?? 'var(--bg-elevated)',
            color: accentColor ?? 'var(--text-muted)',
          }}
          aria-hidden="true"
        >
          <Icon size={18} strokeWidth={2.2} />
        </div>
      </div>

      <div className="mt-3">
        <div className="font-mono text-2xl sm:text-3xl font-black tracking-tight leading-none text-[var(--text-primary)]">
          <CountUp target={value} format={format} />
        </div>
        <div className="mt-2.5 min-h-[16px] text-[11px] text-[var(--text-secondary)] font-medium truncate">
          {secondary ?? null}
        </div>
      </div>
    </div>
  );
}

/** Skeleton matched to ReportStatCard's exact structure/height so loading
 * never shifts layout when real data arrives. */
export function ReportStatCardSkeleton() {
  return (
    <div
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col justify-between shadow-xs"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between gap-2">
        <Skeleton width={92} height={11} />
        <Skeleton width={36} height={36} radius={12} />
      </div>
      <div className="mt-3">
        <Skeleton width={64} height={30} radius={6} />
        <div className="mt-2.5">
          <Skeleton width={104} height={11} />
        </div>
      </div>
    </div>
  );
}
