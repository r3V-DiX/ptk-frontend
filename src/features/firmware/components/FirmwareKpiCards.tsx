'use client';

import React from 'react';
import { Package, Key, ShieldCheck, Bug, Activity, Layers } from 'lucide-react';
import { Skeleton } from '@/lib/ui/Skeleton';
import type { FirmwareStats } from '../types';

interface FirmwareKpiCardsProps {
  stats: FirmwareStats | null;
  loading?: boolean;
}

export function FirmwareKpiCards({ stats, loading }: FirmwareKpiCardsProps) {
  const totalAssets = stats?.total_assets ?? 0;
  const totalAudits = stats?.total_audits ?? 0;
  const avgRisk = stats?.average_risk_score ?? 0;
  const critSecrets = stats?.critical_secrets_detected ?? 0;
  const mitigPass = stats?.mitigations_pass_rate_avg ?? 0;
  const vulnPkgs = stats?.vulnerable_components_detected ?? 0;

  const avgSec = stats?.average_security_score ?? (100.0 - (stats?.average_risk_score ?? 0));
  const gradeDist = stats?.grade_distribution || {};

  return (
    <section aria-labelledby="firmware-overview-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="firmware-overview-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Overview
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          5-Dimension Multi-Posture Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. Total Assets */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <Package size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Fleet Inventory</span>
                <span className="text-[11px] text-[var(--text-muted)]">Uploaded firmware</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {totalAudits} Audits
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? <Skeleton width={56} height={32} radius={6} /> : totalAssets}
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                Total scans: <strong className="text-[var(--text-secondary)]">{totalAudits}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, totalAssets * 10))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Fleet Status</span>
            <span className="text-emerald-500 font-bold">● Active Fleet</span>
          </div>
        </div>

        {/* 2. Fleet Security Score (PTK-FSS) */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Fleet Posture</span>
                <span className="text-[11px] text-[var(--text-muted)]">Security Score (PTK-FSS)</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                avgSec >= 85
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : avgSec >= 70
                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                  : avgSec >= 55
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}
            >
              {avgSec >= 95 ? 'Grade A+' : avgSec >= 85 ? 'Grade A' : avgSec >= 70 ? 'Grade B' : avgSec >= 55 ? 'Grade C' : 'Grade D/F'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? <Skeleton width={64} height={32} radius={6} /> : (
                  <>
                    {avgSec.toFixed(1)}
                    <span className="text-sm font-semibold text-[var(--text-muted)] font-sans ml-1">/ 100</span>
                  </>
                )}
              </div>
              <span className="text-xs text-[var(--text-muted)] font-mono">
                Avg Risk: <strong className="text-[var(--text-secondary)]">{avgRisk.toFixed(1)}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  avgSec >= 85
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                    : avgSec >= 70
                    ? 'bg-gradient-to-r from-indigo-500 to-blue-500 shadow-sm shadow-indigo-500/50'
                    : avgSec >= 55
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                    : 'bg-rose-500 shadow-sm shadow-rose-500/50'
                }`}
                style={{ width: `${Math.min(100, Math.max(4, avgSec))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Fleet Status</span>
            <span>
              {avgSec >= 85 ? (
                <strong className="text-emerald-400">Hardened</strong>
              ) : avgSec >= 70 ? (
                <strong className="text-indigo-400">Acceptable</strong>
              ) : (
                <strong className="text-amber-400">Remediation Needed</strong>
              )}
            </span>
          </div>
        </div>

        {/* 3. Mitigations Pass Rate */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Mitigations</span>
                <span className="text-[11px] text-[var(--text-muted)]">Canary, NX, PIE, RELRO</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Pass Rate
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? <Skeleton width={56} height={32} radius={6} /> : `${mitigPass}%`}
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                Protected: <strong className="text-[var(--text-secondary)]">{mitigPass > 75 ? 'Strong' : 'Moderate'}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(4, mitigPass))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Binary Protection</span>
            <span className="text-emerald-500 font-bold">● Checked</span>
          </div>
        </div>

        {/* 4. Secrets & Vulnerabilities */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
                <Key size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Secrets</span>
                <span className="text-[11px] text-[var(--text-muted)]">Passwords &amp; keys</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                critSecrets > 0
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {critSecrets > 0 ? 'Found' : 'Clean'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? <Skeleton width={56} height={32} radius={6} /> : critSecrets}
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                Vulnerable packages: <strong className="text-rose-400">{vulnPkgs}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  critSecrets > 0
                    ? 'bg-gradient-to-r from-rose-500 to-pink-500 shadow-sm shadow-rose-500/50'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                }`}
                style={{ width: `${Math.min(100, Math.max(5, critSecrets * 20 || 5))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Secrets Status</span>
            <span>{critSecrets > 0 ? <strong className="text-rose-400">{critSecrets} Detected</strong> : <strong className="text-emerald-500">None</strong>}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

