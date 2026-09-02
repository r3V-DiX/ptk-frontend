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
  iconBg?: string;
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
  className?: string;
}

export function SecurityKpis({
  assets, scans, findings, critical, high, resolved, newThisWeek, scansThisWeek, className,
}: SecurityKpisProps) {
  const kpis: KpiCfg[] = [
    {
      label: 'Tracked Assets',
      meaning: 'Scope targets',
      value: assets,
      icon: Boxes,
      activeColor: '#3B82F6',
      iconBg: 'rgba(59, 130, 246, 0.12)',
    },
    {
      label: 'Total Scans',
      meaning: 'Executed jobs',
      value: scans,
      icon: ScanSearch,
      sub: `+${scansThisWeek} this wk`,
      activeColor: 'var(--accent-primary)',
      iconBg: 'var(--accent-subtle)',
    },
    {
      label: 'Open Findings',
      meaning: 'Discovered flaws',
      value: findings,
      icon: Bug,
      sub: `+${newThisWeek} new`,
      activeColor: '#F59E0B',
      iconBg: 'rgba(245, 158, 11, 0.12)',
    },
    {
      label: 'Critical Flaws',
      meaning: 'Severe vulnerabilities',
      value: critical,
      icon: ShieldAlert,
      sub: critical > 0 ? 'Urgent triage' : 'All clear',
      activeColor: critical > 0 ? 'var(--sev-critical)' : undefined,
      iconBg: critical > 0 ? 'var(--sev-critical-bg)' : undefined,
      urgent: critical > 0,
    },
    {
      label: 'High Severity',
      meaning: 'Priority issues',
      value: high,
      icon: AlertTriangle,
      sub: high > 0 ? 'Review needed' : 'All clear',
      activeColor: 'var(--sev-high)',
      iconBg: 'var(--sev-high-bg)',
      urgent: high > 0,
    },
    {
      label: 'Resolved Flaws',
      meaning: 'Remediated flaws',
      value: resolved,
      icon: CheckCircle2,
      sub: resolved > 0 ? 'Remediated' : 'None yet',
      activeColor: 'var(--status-success)',
      iconBg: 'var(--status-success-bg)',
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className={`w-full ${className ?? ''}`}>
      <h2 id="kpis-title" className="sr-only">Key Security Metrics</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3 sm:gap-4">
        {kpis.map(({ label, meaning, value, icon: IconComponent, sub, activeColor, iconBg, urgent }) => {
          const isColored = value > 0 && !!activeColor;
          return (
            <div
              key={label}
              className={cn(
                'rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3.5 sm:p-4.5 flex flex-col justify-between shadow-xs transition-all hover:border-[var(--border-strong)] hover:shadow-sm min-w-0',
                urgent && 'border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)]/10'
              )}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                  {label}
                </span>
                <div
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] shadow-2xs transition-colors"
                  style={{
                    backgroundColor: iconBg ?? 'var(--bg-elevated)',
                    color: isColored ? activeColor : 'var(--text-muted)',
                    borderColor: isColored ? `color-mix(in srgb, ${activeColor} 30%, transparent)` : 'var(--border-subtle)',
                  }}
                >
                  <IconComponent size={16} strokeWidth={2.2} />
                </div>
              </div>

              <div className="mt-2.5">
                <div
                  className="font-mono text-2xl sm:text-3xl font-black tracking-tight leading-none"
                  style={{ color: isColored ? activeColor : 'var(--text-primary)' }}
                >
                  <CountUp target={value} />
                </div>

                <div className="mt-2 flex items-center justify-between gap-1 text-[11px] min-w-0">
                  <span className="truncate text-[var(--text-muted)] font-medium text-[10px] sm:text-[11px]">{meaning}</span>
                  {sub && (
                    <span
                      className="font-mono font-bold shrink-0 truncate text-[9.5px] sm:text-[10px]"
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
