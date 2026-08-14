'use client';

import {
  Package,
  Scan,
  Bug,
  ShieldWarning,
  Warning,
  CheckCircle,
  type Icon,
} from '@phosphor-icons/react';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

interface KpiCfg {
  label: string;
  meaning: string;
  value: number;
  icon: Icon;
  sub?: string;
  activeColor?: string;
  activeBg?: string;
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
      label: 'Assets',
      meaning: 'Tracked targets',
      value: assets,
      icon: Package,
    },
    {
      label: 'Scans',
      meaning: 'Total scans',
      value: scans,
      icon: Scan,
      sub: `+${scansThisWeek} this week`,
      activeColor: 'var(--accent-primary)',
    },
    {
      label: 'Findings',
      meaning: 'Open findings',
      value: findings,
      icon: Bug,
      sub: `+${newThisWeek} new this week`,
    },
    {
      label: 'Critical',
      meaning: 'Open critical',
      value: critical,
      icon: ShieldWarning,
      sub: critical > 0 ? 'Action required' : 'All clear',
      activeColor: 'var(--sev-critical-text)',
      activeBg: 'var(--sev-critical-bg)',
      urgent: critical > 0,
    },
    {
      label: 'High',
      meaning: 'Open high',
      value: high,
      icon: Warning,
      sub: high > 0 ? 'Review needed' : 'All clear',
      activeColor: 'var(--sev-high-text)',
      activeBg: 'var(--sev-high-bg)',
      urgent: high > 0,
    },
    {
      label: 'Resolved',
      meaning: 'Total fixed',
      value: resolved,
      icon: CheckCircle,
      activeColor: 'var(--status-success)',
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className="grid min-w-0 grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
      <h2 id="kpis-title" className="sr-only">Key metrics</h2>
      {kpis.map(({ label, meaning, value, icon: IconComponent, sub, activeColor, urgent }) => {
        const isColored = value > 0 && !!activeColor;
        return (
          <div
            key={label}
            className={cn(
              'group relative flex min-w-0 flex-col justify-between rounded-lg border bg-card p-4 shadow-card transition-all duration-200',
              urgent
                ? 'border-red-500/25 hover:border-red-500/40 hover:shadow-md'
                : 'border-border hover:border-[var(--border-strong)] hover:shadow-md'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-text-secondary">{label}</span>
              <IconComponent
                size={16}
                weight={isColored ? 'bold' : 'regular'}
                className="transition-colors"
                style={{ color: isColored ? activeColor : 'var(--text-muted)' }}
              />
            </div>

            <div className="mt-3">
              <div
                className="font-mono text-2xl font-bold tracking-tight"
                style={{ color: isColored ? activeColor : 'var(--text-primary)' }}
              >
                <CountUp target={value} />
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-[11px]">
                <span className="truncate text-text-muted">{meaning}</span>
                {sub && (
                  <span
                    className={cn('truncate font-medium', urgent ? 'font-semibold' : 'text-text-muted')}
                    style={urgent && activeColor ? { color: activeColor } : undefined}
                  >
                    {sub}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
