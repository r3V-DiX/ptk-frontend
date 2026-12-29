'use client';

/**
 * src/features/firmware/components/reports/FirmwareReportStats.tsx
 *
 * Analytics KPI bar for the Firmware Reports page, summarizing fleet-wide
 * audit counts, average security posture score, exposed credentials, and compliance pass rates.
 */

import React, { useMemo } from 'react';
import { Skeleton } from '@/lib/ui/Skeleton';
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  Award,
} from 'lucide-react';
import type { FirmwareAudit } from '../../types';

interface FirmwareReportStatsProps {
  audits: FirmwareAudit[];
  loading?: boolean;
}

export function FirmwareReportStats({ audits, loading = false }: FirmwareReportStatsProps) {
  const stats = useMemo(() => {
    if (!audits.length) {
      return {
        totalReports: 0,
        avgScore: 0,
        avgGrade: '—',
        totalFindings: 0,
        totalSecrets: 0,
        avgMitigationPassRate: 0,
        hardenedCount: 0,
      };
    }

    let scoreSum = 0;
    let findingsSum = 0;
    let secretsSum = 0;
    let mitigationPassSum = 0;
    let hardened = 0;

    audits.forEach((a) => {
      const score = a.security_score ?? Math.max(0, 100 - (a.risk_score || 0));
      scoreSum += score;
      findingsSum += a.total_findings || 0;
      secretsSum += a.secrets_count || 0;
      mitigationPassSum += a.binary_mitigations_pass_rate || 0;
      if (score >= 85) hardened += 1;
    });

    const count = audits.length;
    const avgScore = count ? scoreSum / count : 0;
    const avgGrade =
      avgScore >= 95
        ? 'A+'
        : avgScore >= 85
        ? 'A'
        : avgScore >= 70
        ? 'B'
        : avgScore >= 55
        ? 'C'
        : avgScore >= 40
        ? 'D'
        : count
        ? 'F'
        : '—';

    return {
      totalReports: count,
      avgScore: Math.round(avgScore * 10) / 10,
      avgGrade,
      totalFindings: findingsSum,
      totalSecrets: secretsSum,
      avgMitigationPassRate: Math.round((mitigationPassSum / count) * 10) / 10,
      hardenedCount: hardened,
    };
  }, [audits]);

  const cards = [
    {
      title: 'Total Deliverables',
      value: stats.totalReports,
      subtitle: `${stats.hardenedCount} hardened / compliant images`,
      icon: FileText,
      color: 'from-indigo-500/20 to-violet-500/20 text-indigo-400 border-indigo-500/30',
      badge: `${stats.totalReports} AUDITS`,
      badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    },
    {
      title: 'Fleet Security Posture',
      value: `${stats.avgScore}`,
      unit: '/ 100',
      subtitle: `Average Fleet Grade: ${stats.avgGrade}`,
      icon: Award,
      color:
        stats.avgScore >= 85
          ? 'from-emerald-500/20 to-teal-500/20 text-emerald-400 border-emerald-500/30'
          : stats.avgScore >= 70
          ? 'from-indigo-500/20 to-blue-500/20 text-indigo-400 border-indigo-500/30'
          : 'from-amber-500/20 to-rose-500/20 text-amber-400 border-amber-500/30',
      badge: `GRADE ${stats.avgGrade}`,
      badgeColor:
        stats.avgScore >= 85
          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    },
    {
      title: 'Identified Vulnerabilities',
      value: stats.totalFindings,
      subtitle: `${stats.totalSecrets} exposed credentials & keys`,
      icon: ShieldAlert,
      color: 'from-rose-500/20 to-amber-500/20 text-rose-400 border-rose-500/30',
      badge: stats.totalSecrets > 0 ? `${stats.totalSecrets} SECRETS` : '0 SECRETS',
      badgeColor: stats.totalSecrets > 0 ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    },
    {
      title: 'Binary Hardening Rate',
      value: `${stats.avgMitigationPassRate}%`,
      subtitle: 'Average checksec compliance',
      icon: ShieldCheck,
      color: 'from-cyan-500/20 to-blue-500/20 text-cyan-400 border-cyan-500/30',
      badge: 'CHECKSEC',
      badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <div
            key={i}
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs flex flex-col justify-between space-y-3 relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-mono font-medium text-[var(--text-muted)] uppercase tracking-wider">
                {card.title}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${card.badgeColor}`}>
                {card.badge}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] font-mono">
                {loading ? <Skeleton width={52} height={28} radius={6} /> : card.value}
              </span>
              {card.unit && (
                <span className="text-xs font-mono text-[var(--text-muted)]">
                  {card.unit}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-mono">
              <div className={`size-6 rounded-lg bg-gradient-to-br ${card.color} border flex items-center justify-center shrink-0`}>
                <Icon size={12} strokeWidth={2.4} />
              </div>
              <span className="truncate">{card.subtitle}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
