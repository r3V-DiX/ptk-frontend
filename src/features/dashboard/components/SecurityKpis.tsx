'use client';

import Link from 'next/link';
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
  href: string;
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
      href: '/dashboard/targets',
      activeColor: '#3B82F6',
      iconBg: 'rgba(59, 130, 246, 0.12)',
    },
    {
      label: 'Total Scans',
      meaning: 'Executed jobs',
      value: scans,
      icon: ScanSearch,
      href: '/dashboard/scans',
      sub: `+${scansThisWeek} this wk`,
      activeColor: 'var(--accent-primary)',
      iconBg: 'var(--accent-subtle)',
    },
    {
      label: 'Open Findings',
      meaning: 'Discovered flaws',
      value: findings,
      icon: Bug,
      href: '/dashboard/findings',
      sub: `+${newThisWeek} new`,
      activeColor: '#F59E0B',
      iconBg: 'rgba(245, 158, 11, 0.12)',
    },
    {
      label: 'Critical Flaws',
      meaning: 'Severe vulnerabilities',
      value: critical,
      icon: ShieldAlert,
      href: '/dashboard/findings?severity=critical',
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
      href: '/dashboard/findings?severity=high',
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
      href: '/dashboard/findings?status=resolved',
      sub: resolved > 0 ? 'Remediated' : 'None yet',
      activeColor: 'var(--status-success)',
      iconBg: 'var(--status-success-bg)',
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className={`w-full ${className ?? ''}`}>
      <h2 id="kpis-title" className="sr-only">Key Security Metrics</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {kpis.map(({ label, meaning, value, icon: IconComponent, href, sub, activeColor, iconBg, urgent }) => {
          const isColored = value > 0 && !!activeColor;
          return (
            <Link
              key={label}
              href={href}
              className={cn(
                'group relative rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 sm:p-3.5 2xl:p-4 flex flex-col justify-between shadow-xs transition-all duration-200 hover:border-[var(--border-strong)] hover:shadow-sm hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 cursor-pointer no-underline min-w-0',
                urgent && 'border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)]/10'
              )}
            >
              {/* Row 1: Label & Icon */}
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors truncate">
                  {label}
                </span>
                <div
                  className="flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] shadow-2xs transition-transform duration-200 group-hover:scale-105"
                  style={{
                    backgroundColor: iconBg ?? 'var(--bg-elevated)',
                    color: isColored ? activeColor : 'var(--text-muted)',
                    borderColor: isColored ? `color-mix(in srgb, ${activeColor} 30%, transparent)` : 'var(--border-subtle)',
                  }}
                >
                  <IconComponent size={15} strokeWidth={2.2} />
                </div>
              </div>

              {/* Rows 2 & 3: Value + Sub Badge, and Description */}
              <div className="mt-2.5 sm:mt-3 flex flex-col gap-1 sm:gap-1.5">
                <div className="flex items-baseline justify-between gap-1.5 min-w-0">
                  <div
                    className="font-mono text-2xl sm:text-[26px] 2xl:text-3xl font-black tracking-tight leading-none"
                    style={{ color: isColored ? activeColor : 'var(--text-primary)' }}
                  >
                    <CountUp target={value} />
                  </div>

                  {sub && (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-md font-mono font-bold shrink-0 whitespace-nowrap text-[9px] sm:text-[9.5px] 2xl:text-[10px] transition-colors ${
                        urgent && isColored
                          ? 'text-white shadow-xs'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] shadow-2xs'
                      }`}
                      style={urgent && isColored && activeColor ? { backgroundColor: activeColor } : undefined}
                    >
                      {sub}
                    </span>
                  )}
                </div>

                <p
                  className="text-[10px] sm:text-[11px] text-[var(--text-muted)] font-medium leading-tight truncate m-0"
                  title={meaning}
                >
                  {meaning}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
