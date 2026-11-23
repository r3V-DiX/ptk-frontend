'use client';
// src/features/dashboard/components/SecurityKpis.tsx
// Six drill-down KPI cards. Every number comes from the dashboard payload
// (scan_stats / vulnerability_stats) and the targets list.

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
import { Odometer } from './Odometer';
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
  desc: string;
  value: number;
  icon: LucideIcon;
  href: string;
  sub: string;
  subTone: 'neutral' | 'accent' | 'warning' | 'high' | 'critical' | 'success';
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
      desc: 'Scope targets',
      value: assets,
      icon: Boxes,
      href: '/dashboard/targets',
      sub: assets > 0 ? `${assets} in scope` : 'No targets',
      subTone: 'neutral',
    },
    {
      label: 'Total Scans',
      desc: 'Executed jobs',
      value: scans,
      icon: ScanSearch,
      href: '/dashboard/scans',
      sub: scansThisWeek > 0 ? `+${scansThisWeek} this week` : 'Current cycle',
      subTone: scansThisWeek > 0 ? 'accent' : 'neutral',
    },
    {
      label: 'Open Findings',
      desc: 'Discovered flaws',
      value: findings,
      icon: Bug,
      href: '/dashboard/findings',
      sub: newThisWeek > 0 ? `+${newThisWeek} this week` : 'Posture stable',
      subTone: newThisWeek > 0 ? 'warning' : 'neutral',
    },
    {
      label: 'Critical Flaws',
      desc: 'Severe vulnerabilities',
      value: critical,
      icon: critical > 0 ? ShieldAlert : ShieldCheck,
      href: '/dashboard/findings?severity=critical',
      sub: critical > 0 ? 'Urgent triage' : 'Zero critical',
      subTone: critical > 0 ? 'critical' : 'success',
    },
    {
      label: 'High Severity',
      desc: 'Priority issues',
      value: high,
      icon: high > 0 ? AlertTriangle : ShieldCheck,
      href: '/dashboard/findings?severity=high',
      sub: high > 0 ? `${high} action required` : 'Zero high',
      subTone: high > 0 ? 'high' : 'success',
    },
    {
      label: 'Resolved Flaws',
      desc: 'Remediated flaws',
      value: resolved,
      icon: CheckCircle2,
      href: '/dashboard/findings?status=fixed',
      sub: resolved > 0 ? `${resolved} remediated` : '0 remediated',
      subTone: resolved > 0 ? 'success' : 'neutral',
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className={cn('w-full', className)}>
      <h2 id="kpis-title" className="sr-only">
        Key Security Performance Metrics
      </h2>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const emphasis =
            kpi.subTone === 'critical' ? 'var(--sev-critical)' : kpi.subTone === 'high' ? 'var(--sev-high)' : null;

          return (
            <Link
              key={kpi.label}
              href={kpi.href}
              className="db-card db-rv db-kpi flex min-w-0 flex-col overflow-hidden p-4 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] sm:p-[18px_20px]"
            >
              {emphasis && (
                <i
                  aria-hidden="true"
                  className="db-acc absolute bottom-4 left-0 top-4 w-[3px] rounded-r-[3px]"
                  style={{ background: emphasis }}
                />
              )}
              <div className="flex min-w-0 items-center justify-between gap-2 text-[var(--text-muted)]">
                <span className="truncate text-[10.5px] font-semibold uppercase tracking-[0.08em]">{kpi.label}</span>
                <Icon size={16} strokeWidth={1.8} className="db-kpi-ico shrink-0" aria-hidden="true" />
              </div>
              <b
                className="mb-1 mt-3.5 block text-[clamp(1.625rem,2.2vw,2rem)] font-semibold leading-[1.1] tracking-[-0.045em] tabular-nums text-[var(--text-primary)]"
                style={emphasis ? { color: emphasis } : undefined}
              >
                <Odometer value={kpi.value} />
              </b>
              <div className="mt-auto flex min-w-0 flex-wrap items-center justify-between gap-x-2 text-xs text-[var(--text-muted)]">
                <span className="min-w-0">{kpi.desc}</span>
                <em
                  className={cn(
                    'shrink-0 whitespace-nowrap font-medium not-italic',
                    kpi.subTone === 'accent' && 'text-[var(--accent-primary)]',
                    kpi.subTone === 'warning' && 'text-[var(--sev-high)]',
                    kpi.subTone === 'success' && 'text-[var(--status-success)]',
                    emphasis && 'font-semibold',
                  )}
                  style={emphasis ? { color: emphasis } : undefined}
                >
                  {kpi.sub}
                </em>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
