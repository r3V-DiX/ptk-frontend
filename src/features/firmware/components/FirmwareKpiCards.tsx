'use client';

import React from 'react';
import { Package, Key, ShieldCheck, Bug, ChartLineUp } from '@phosphor-icons/react';
import type { FirmwareStats } from '../types';

interface FirmwareKpiCardsProps {
  stats: FirmwareStats | null;
  loading?: boolean;
}

export function FirmwareKpiCards({ stats, loading }: FirmwareKpiCardsProps) {
  const cards = [
    {
      title: 'Firmware Assets',
      value: stats?.total_assets ?? 0,
      icon: <Package size={20} className="text-blue-400" weight="duotone" />,
      subtext: `${stats?.total_audits ?? 0} total audits performed`,
      color: 'blue',
    },
    {
      title: 'Average Risk Score',
      value: stats ? `${stats.average_risk_score} / 100` : '0 / 100',
      icon: <ChartLineUp size={20} className="text-amber-400" weight="duotone" />,
      subtext: stats?.average_risk_score && stats.average_risk_score > 60 ? 'High Risk Average' : 'Moderate Posture',
      color: 'amber',
    },
    {
      title: 'Critical Secrets Detected',
      value: stats?.critical_secrets_detected ?? 0,
      icon: <Key size={20} className="text-rose-400" weight="duotone" />,
      subtext: 'Shadow hashes, RSA keys, API tokens',
      color: 'rose',
    },
    {
      title: 'Mitigations Pass Rate',
      value: stats ? `${stats.mitigations_pass_rate_avg}%` : '0%',
      icon: <ShieldCheck size={20} className="text-emerald-400" weight="duotone" />,
      subtext: 'Canary, NX, PIE, and RELRO flags',
      color: 'emerald',
    },
    {
      title: 'Vulnerable Components',
      value: stats?.vulnerable_components_detected ?? 0,
      icon: <Bug size={20} className="text-purple-400" weight="duotone" />,
      subtext: 'NVD CVEs matched in rootfs SBOM',
      color: 'purple',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card, idx) => (
        <div
          key={idx}
          className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">{card.title}</span>
            <div className="p-1.5 rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)]">
              {card.icon}
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold text-[var(--text-primary)]">
              {loading ? (
                <div className="h-7 w-16 bg-[var(--surface-hover)] animate-pulse rounded" />
              ) : (
                card.value
              )}
            </div>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-1 truncate">{card.subtext}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
