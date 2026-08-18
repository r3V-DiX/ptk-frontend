'use client';

import {
  Boxes,
  ScanSearch,
  Bug,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

interface KpiCfg {
  label: string;
  meaning: string;
  value: number;
  icon: LucideIcon;
  sub?: string;
  activeColor?: string;
  urgent?: boolean;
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

export function SecurityKpis({
  assets, scans, findings, critical, high, resolved, newThisWeek, scansThisWeek,
}: SecurityKpisProps) {
  const kpis: KpiCfg[] = [
    {
      label: 'Tracked Assets',
      meaning: 'Scope targets',
      value: assets,
      icon: Boxes,
    },
    {
      label: 'Total Scans',
      meaning: 'Executed jobs',
      value: scans,
      icon: ScanSearch,
      sub: `+${scansThisWeek} this wk`,
      activeColor: 'var(--accent-primary)',
    },
    {
      label: 'Open Findings',
      meaning: 'Discovered flaws',
      value: findings,
      icon: Bug,
      sub: `+${newThisWeek} new`,
    },
    {
      label: 'Critical',
      meaning: 'Severe flaws',
      value: critical,
      icon: ShieldAlert,
      sub: critical > 0 ? 'Urgent triage' : 'All clear',
      activeColor: 'var(--sev-critical-text)',
      urgent: critical > 0,
    },
    {
      label: 'High Risk',
      meaning: 'Priority issues',
      value: high,
      icon: AlertTriangle,
      sub: high > 0 ? 'Review needed' : 'All clear',
      activeColor: 'var(--sev-high-text)',
      urgent: high > 0,
    },
    {
      label: 'Resolved',
      meaning: 'Fixed vulnerabilities',
      value: resolved,
      icon: CheckCircle2,
      sub: resolved > 0 ? 'Remediated' : 'None yet',
      activeColor: 'var(--status-success)',
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <h2 id="kpis-title" className="sr-only">Key Security Metrics</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
        {kpis.map(({ label, meaning, value, icon: IconComponent, sub, activeColor, urgent }) => {
          const isColored = value > 0 && !!activeColor;
          return (
            <div
              key={label}
              className={cn(
                'p-4 sm:p-5 flex flex-col justify-between transition-colors hover:bg-[var(--bg-elevated)]/50',
                urgent && 'bg-[var(--sev-critical-bg)]/20'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                  {label}
                </span>
                <div
                  className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xs"
                  style={{ color: isColored ? activeColor : 'var(--text-muted)' }}
                >
                  <IconComponent size={14} strokeWidth={2.2} />
                </div>
              </div>

              <div className="mt-3">
                <div
                  className="font-mono text-2xl sm:text-3xl font-black tracking-tight leading-none"
                  style={{ color: isColored ? activeColor : 'var(--text-primary)' }}
                >
                  <CountUp target={value} />
                </div>

                <div className="mt-2 flex items-center justify-between gap-1 text-[10px]">
                  <span className="truncate text-[var(--text-muted)] font-medium">{meaning}</span>
                  {sub && (
                    <span
                      className="font-mono font-bold shrink-0 truncate"
                      style={{ color: isColored ? activeColor : 'var(--text-secondary)' }}
                    >
                      {sub}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
