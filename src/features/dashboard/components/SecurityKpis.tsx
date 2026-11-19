'use client';

import Link from 'next/link';
import {
  Boxes,
  ScanSearch,
  Bug,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

type SubTone = 'neutral' | 'accent' | 'warning' | 'high' | 'critical' | 'success';

interface KpiCfg {
  label: string;
  meaning: string;
  value: number;
  icon: LucideIcon;
  href: string;
  sub?: string;
  subTone: SubTone;
  color: string;
  urgent?: boolean;
}

interface SecurityKpisProps {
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
      sub: assets > 0 ? 'In scope' : 'No assets',
      subTone: 'neutral',
      color: '#3B82F6',
    },
    {
      label: 'Total Scans',
      meaning: 'Executed jobs',
      value: scans,
      icon: ScanSearch,
      href: '/dashboard/scans',
      sub: scansThisWeek > 0 ? `+${scansThisWeek} this wk` : 'Current cycle',
      subTone: scansThisWeek > 0 ? 'accent' : 'neutral',
      color: 'var(--accent-primary)',
    },
    {
      label: 'Open Findings',
      meaning: 'Discovered flaws',
      value: findings,
      icon: Bug,
      href: '/dashboard/findings',
      sub: newThisWeek > 0 ? `+${newThisWeek} new` : 'Stable posture',
      subTone: newThisWeek > 0 ? 'warning' : 'neutral',
      color: '#F59E0B',
    },
    {
      label: 'Critical Flaws',
      meaning: 'Severe vulnerabilities',
      value: critical,
      icon: critical > 0 ? ShieldAlert : ShieldCheck,
      href: '/dashboard/findings?severity=critical',
      sub: critical > 0 ? 'Urgent triage' : 'All clear',
      subTone: critical > 0 ? 'critical' : 'success',
      color: critical > 0 ? 'var(--sev-critical)' : 'var(--status-success)',
      urgent: critical > 0,
    },
    {
      label: 'High Severity',
      meaning: 'Priority issues',
      value: high,
      icon: high > 0 ? AlertTriangle : ShieldCheck,
      href: '/dashboard/findings?severity=high',
      sub: high > 0 ? 'Review needed' : 'All clear',
      subTone: high > 0 ? 'high' : 'success',
      color: high > 0 ? 'var(--sev-high)' : 'var(--status-success)',
      urgent: high > 0,
    },
    {
      label: 'Resolved Flaws',
      meaning: 'Remediated flaws',
      value: resolved,
      icon: CheckCircle2,
      href: '/dashboard/findings?status=resolved',
      sub: resolved > 0 ? `${resolved} fixed` : 'None yet',
      subTone: resolved > 0 ? 'success' : 'neutral',
      color: 'var(--status-success)',
    },
  ];

  return (
    <section aria-labelledby="kpis-title" className={`w-full ${className ?? ''}`}>
      <h2 id="kpis-title" className="sr-only">Key Security Metrics</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {kpis.map(({ label, meaning, value, icon: IconComponent, href, sub, subTone, color, urgent }) => {
          return (
            <Link
              key={label}
              href={href}
              style={{
                background: `linear-gradient(180deg, color-mix(in srgb, ${color} 7%, var(--bg-card)) 0%, var(--bg-card) 65%)`,
              }}
              className={cn(
                'group relative rounded-2xl border border-[var(--border-default)] p-3 sm:p-3.5 2xl:p-4 flex flex-col justify-between shadow-xs transition-all duration-200 hover:border-[var(--border-strong)] hover:shadow-md hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 cursor-pointer no-underline min-w-0 overflow-hidden',
                urgent && 'border-[color-mix(in_srgb,var(--sev-critical)_35%,var(--border-default))] shadow-sm'
              )}
            >
              {/* Top Accent Lip */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[2px] transition-opacity duration-200 opacity-60 group-hover:opacity-100"
                style={{ backgroundColor: color }}
              />

              {/* Row 1: Label & Elevated Icon Badge */}
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[10px] sm:text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors truncate">
                  {label}
                </span>
                <div
                  className="flex size-7 sm:size-8 shrink-0 items-center justify-center rounded-xl border shadow-2xs transition-all duration-300 group-hover:scale-110 group-hover:shadow-xs"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
                    color: color,
                    borderColor: `color-mix(in srgb, ${color} 28%, transparent)`,
                  }}
                >
                  <IconComponent size={15} strokeWidth={2.4} />
                </div>
              </div>

              {/* Rows 2 & 3: Value + High-Contrast Sub Badge, and Description */}
              <div className="mt-2.5 sm:mt-3 flex flex-col gap-1 sm:gap-1.5">
                <div className="flex items-baseline justify-between gap-1.5 min-w-0">
                  <div
                    className="font-mono text-2xl sm:text-[26px] 2xl:text-[28px] font-black tracking-tight leading-none text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors"
                  >
                    <CountUp target={value} />
                  </div>

                  {sub && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-mono font-bold shrink-0 whitespace-nowrap text-[9px] sm:text-[9.5px] 2xl:text-[10px] transition-all shadow-2xs',
                        subTone === 'critical' && 'bg-[var(--sev-critical)] text-white shadow-xs',
                        subTone === 'high' && 'bg-[var(--sev-high)] text-white shadow-xs',
                        subTone === 'success' && 'bg-[var(--status-success)] text-white shadow-xs',
                        subTone === 'warning' && 'bg-[color-mix(in_srgb,#F59E0B_14%,transparent)] text-[#F59E0B] border border-[color-mix(in_srgb,#F59E0B_30%,transparent)]',
                        subTone === 'accent' && 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)]',
                        subTone === 'neutral' && 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                      )}
                    >
                      {subTone === 'success' && <CheckCircle2 size={10} strokeWidth={2.6} className="text-white shrink-0" />}
                      {subTone === 'high' && <AlertTriangle size={10} strokeWidth={2.6} className="text-white shrink-0" />}
                      {subTone === 'critical' && <ShieldAlert size={10} strokeWidth={2.6} className="text-white shrink-0" />}
                      {subTone === 'accent' && <TrendingUp size={10} strokeWidth={2.4} className="shrink-0" />}
                      <span>{sub}</span>
                    </span>
                  )}
                </div>

                <p
                  className="text-[10px] sm:text-[10.5px] text-[var(--text-muted)] font-medium leading-tight truncate m-0"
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
