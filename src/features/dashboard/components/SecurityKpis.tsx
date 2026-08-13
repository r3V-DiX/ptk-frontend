'use client';
// src/features/dashboard/components/SecurityKpis.tsx
// FI-3.6 Section 3 — Security KPI strip. Each card communicates four things
// without clutter: the metric (token-driven .dash-metric), its meaning
// (caption), its trend (a derived sub-line), and its status (a cue dot for
// critical). CountUp remains reduced-motion aware; entrances are
// motion-safe-gated; every number is real dashboard data — no invented
// metrics. Icons are lucide-only, sized for presence (16px on 36px chips).
//
// FI-3.7 — KPI identity. Neutral cards stay quiet; the Critical / High /
// Resolved cards take a tinted surface + solid icon chip when their count
// is non-zero, so the cards that carry a real security signal read
// differently from the ones that are merely informational. A subtle press
// state completes the hover lift.

import { Boxes, ScanSearch, Bug, ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';
import type { LucideIcon } from 'lucide-react';

interface KpiCfg {
  label: string;
  meaning: string;
  value: number;
  color: string;
  icon: LucideIcon;
  /** Derived trend/status line — e.g. "+4 new this week". */
  sub?: string;
  /** Red cue dot when the metric warrants immediate attention. */
  alert?: boolean;
  /** Gives the card a tinted "signal" surface when its value is non-zero. */
  signal?: 'critical' | 'high' | 'success';
}

interface SecurityKpisProps {
  assets:       number;
  scans:        number;
  findings:     number;
  critical:     number;
  high:         number;
  resolved:     number;
  newThisWeek:  number;
  scansThisWeek: number;
}

const SIGNAL_TINT: Record<'critical' | 'high' | 'success', string> = {
  critical: 'border-[var(--sev-critical-border)] bg-[color-mix(in_srgb,var(--sev-critical)_5%,var(--bg-card))] motion-safe:hover:border-[var(--sev-critical)]',
  high:     'border-[var(--sev-high-border)] bg-[color-mix(in_srgb,var(--sev-high)_5%,var(--bg-card))] motion-safe:hover:border-[var(--sev-high)]',
  success:  'border-[var(--success-border)] bg-[color-mix(in_srgb,var(--status-success)_5%,var(--bg-card))] motion-safe:hover:border-[var(--status-success)]',
};

export function SecurityKpis({
  assets, scans, findings, critical, high, resolved, newThisWeek, scansThisWeek,
}: SecurityKpisProps) {
  const kpis: KpiCfg[] = [
    { label: 'Assets',   meaning: 'Tracked targets', value: assets,   color: 'var(--accent-primary)', icon: Boxes },
    { label: 'Scans',    meaning: 'Total scans',     value: scans,    color: 'var(--score-up)',       icon: ScanSearch, sub: `+${scansThisWeek} this week` },
    { label: 'Findings', meaning: 'Open findings',   value: findings, color: 'var(--text-secondary)', icon: Bug,        sub: `+${newThisWeek} new this week` },
    { label: 'Critical', meaning: 'Open critical',   value: critical, color: 'var(--sev-critical)',   icon: ShieldAlert, signal: 'critical', alert: critical > 0, sub: critical > 0 ? 'Action required' : 'All clear' },
    { label: 'High',     meaning: 'Open high',       value: high,     color: 'var(--sev-high)',       icon: AlertTriangle, signal: 'high', sub: high > 0 ? 'Review needed' : 'All clear' },
    { label: 'Resolved', meaning: 'Total fixed',     value: resolved, color: 'var(--status-success)', icon: CheckCircle2, signal: 'success' },
  ];

  return (
    <section aria-labelledby="kpis-title" className="grid min-w-0 grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      <h2 id="kpis-title" className="sr-only">Key metrics</h2>
      {kpis.map(({ label, meaning, value, color, icon: Icon, sub, alert, signal }, i) => {
        const tint = signal && value > 0 ? SIGNAL_TINT[signal] : null;
        return (
          <div
            key={label}
            className={cn(
              'relative flex min-w-0 flex-col overflow-hidden rounded-lg border p-4 shadow-card transition-[transform,box-shadow,border-color] duration-200 ease-out',
              'motion-safe:animate-[ptk-fade-in_300ms_ease-out_both] motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-lg motion-safe:active:scale-[0.99]',
              tint ? tint : 'border-border bg-card motion-safe:hover:border-[var(--border-strong)]',
            )}
            style={{ animationDelay: `${90 + i * 45}ms` }}
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5" style={{ backgroundColor: color }} />

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="dash-metric">
                  <CountUp target={value} color={color} />
                </div>
                <div className="mt-1.5 text-xs font-semibold text-secondary-foreground">{label}</div>
                <div className="dash-caption">{meaning}</div>
              </div>
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-md transition-[background-color,color] duration-200 ease-out"
                style={tint
                  ? { backgroundColor: color, color: 'var(--text-inverse)' }
                  : { color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
              >
                <Icon size={16} strokeWidth={2} />
              </span>
            </div>

            {(sub || alert) && (
              <div className="mt-auto flex items-center gap-1.5 border-t border-border pt-2.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  {alert && (
                    <span className="relative flex size-2 shrink-0">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--sev-critical)] opacity-70 motion-reduce:hidden" />
                      <span className="relative inline-flex size-2 rounded-full bg-[var(--sev-critical)]" />
                    </span>
                  )}
                  <span className="dash-caption">{sub}</span>
                </span>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
