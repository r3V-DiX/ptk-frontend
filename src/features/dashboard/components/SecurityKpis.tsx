'use client';
// src/features/dashboard/components/SecurityKpis.tsx
// CHUNK 2 — Enterprise Security Performance KPI Strip.
// Redesigned as a unified, cohesive KPI strip with subtle hairline separators,
// prioritized numerical typography, clear readable labels (zero truncation),
// and restrained semantic colors matching the Executive Security Overview.

import Link from 'next/link';
import {
  Boxes,
  ScanSearch,
  Bug,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

export interface SecurityKpisProps {
  assets:        number;
  scans:         number;
  findings:      number;
  critical:      number;
  high:          number;
  resolved:      number;
  newThisWeek:   number;
  scansThisWeek: number;
  className?:    string;
}

interface KpiItemConfig {
  label: string;
  value: number;
  icon: LucideIcon;
  href: string;
  sub: string;
  subTone: 'neutral' | 'accent' | 'warning' | 'high' | 'critical' | 'success';
  statusIcon?: LucideIcon;
  accentColor?: string;
}

export function SecurityKpis({
  assets,
  scans,
  findings,
  critical,
  high,
  resolved,
  newThisWeek,
  scansThisWeek,
  className,
}: SecurityKpisProps) {
  const kpis: KpiItemConfig[] = [
    {
      label: 'Tracked Assets',
      value: assets,
      icon: Boxes,
      href: '/dashboard/targets',
      sub: assets > 0 ? `${assets} in scope` : 'No targets',
      subTone: 'neutral',
    },
    {
      label: 'Total Scans',
      value: scans,
      icon: ScanSearch,
      href: '/dashboard/scans',
      sub: scansThisWeek > 0 ? `+${scansThisWeek} this week` : 'Current cycle',
      subTone: scansThisWeek > 0 ? 'accent' : 'neutral',
    },
    {
      label: 'Open Findings',
      value: findings,
      icon: Bug,
      href: '/dashboard/findings',
      sub: newThisWeek > 0 ? `+${newThisWeek} this week` : 'Posture stable',
      subTone: newThisWeek > 0 ? 'warning' : 'neutral',
    },
    {
      label: 'Critical Flaws',
      value: critical,
      icon: critical > 0 ? ShieldAlert : ShieldCheck,
      href: '/dashboard/findings?severity=critical',
      sub: critical > 0 ? 'Urgent triage' : 'Zero critical',
      subTone: critical > 0 ? 'critical' : 'success',
      statusIcon: critical > 0 ? ShieldAlert : CheckCircle2,
      accentColor: critical > 0 ? 'var(--sev-critical)' : undefined,
    },
    {
      label: 'High Severity',
      value: high,
      icon: high > 0 ? AlertTriangle : ShieldCheck,
      href: '/dashboard/findings?severity=high',
      sub: high > 0 ? `${high} action required` : 'Zero high',
      subTone: high > 0 ? 'high' : 'success',
      statusIcon: high > 0 ? AlertTriangle : CheckCircle2,
      accentColor: high > 0 ? 'var(--sev-high)' : undefined,
    },
    {
      label: 'Resolved Flaws',
      value: resolved,
      icon: CheckCircle2,
      href: '/dashboard/findings?status=fixed',
      sub: resolved > 0 ? `${resolved} remediated` : '0 remediated',
      subTone: resolved > 0 ? 'success' : 'neutral',
      statusIcon: resolved > 0 ? CheckCircle2 : undefined,
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className={cn('w-full', className)}>
      <h2 id="kpis-title" className="sr-only">
        Key Security Performance Metrics
      </h2>

      {/* Unified Enterprise KPI Container with Subtle Hairline Dividers */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            const StatusIcon = kpi.statusIcon;

            return (
              <Link
                key={kpi.label}
                href={kpi.href}
                className={cn(
                  'group relative flex flex-col justify-between px-3.5 py-3.5 sm:px-4 sm:py-4 xl:px-4.5 xl:py-4.5 transition-colors duration-150',
                  'hover:bg-[var(--bg-elevated)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-inset min-w-0 no-underline',
                  'border-[var(--border-subtle)]',
                  // Desktop (6-column layout): hairline vertical divider on items 0..4
                  'lg:border-r lg:last:border-r-0 lg:border-b-0',
                  // Tablet (3-column layout): horizontal divider after row 1, vertical dividers except col 3
                  'sm:max-lg:[&:not(:nth-child(3n))]:border-r sm:max-lg:[&:nth-child(-n+3)]:border-b',
                  // Mobile (2-column layout): vertical divider on odd items, horizontal dividers on top 2 rows
                  'max-sm:[&:nth-child(odd)]:border-r max-sm:[&:nth-child(-n+4)]:border-b'
                )}
              >
                {/* Header Row: Label & Small Contextual Icon */}
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="text-[11.5px] xl:text-xs font-semibold text-[var(--text-secondary)] tracking-tight truncate group-hover:text-[var(--text-primary)] transition-colors">
                    {kpi.label}
                  </span>
                  <span className="flex size-5.5 shrink-0 items-center justify-center rounded-md bg-[var(--bg-elevated)]/80 text-[var(--text-muted)] border border-[var(--border-subtle)] group-hover:text-[var(--text-primary)] transition-colors shadow-2xs">
                    <Icon size={12} strokeWidth={2.2} />
                  </span>
                </div>

                {/* Body Row: Large Hero Numerical Value */}
                <div className="mt-3 flex items-baseline justify-between gap-1">
                  <span
                    className={cn(
                      'font-mono text-2xl lg:text-[26px] xl:text-[28px] font-black tracking-tight leading-none text-[var(--text-primary)] transition-colors',
                      kpi.subTone === 'critical' && 'text-[var(--sev-critical-text)]',
                      kpi.subTone === 'high' && 'text-[var(--sev-high)]'
                    )}
                  >
                    <CountUp target={kpi.value} />
                  </span>
                </div>

                {/* Footer Row: Clean Restrained Context & Status */}
                <div className="mt-2.5 flex items-center gap-1.5 text-[11px] leading-tight truncate">
                  {StatusIcon ? (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 font-semibold truncate',
                        kpi.subTone === 'critical' && 'text-[var(--sev-critical)]',
                        kpi.subTone === 'high' && 'text-[var(--sev-high)]',
                        kpi.subTone === 'success' && 'text-[var(--status-success)]',
                        kpi.subTone === 'warning' && 'text-[#F59E0B]',
                        kpi.subTone === 'accent' && 'text-[var(--accent-primary)]',
                        kpi.subTone === 'neutral' && 'text-[var(--text-muted)]'
                      )}
                    >
                      <StatusIcon size={11} strokeWidth={2.4} className="shrink-0" />
                      <span className="truncate">{kpi.sub}</span>
                    </span>
                  ) : (
                    <span
                      className={cn(
                        'font-medium truncate',
                        kpi.subTone === 'accent' && 'text-[var(--accent-primary)] font-semibold',
                        kpi.subTone === 'warning' && 'text-[#F59E0B] font-semibold',
                        kpi.subTone === 'neutral' && 'text-[var(--text-muted)]'
                      )}
                    >
                      {kpi.sub}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
