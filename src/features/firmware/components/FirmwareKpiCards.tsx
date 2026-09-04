'use client';

import React from 'react';
import { Package, Key, ShieldCheck, Bug, Activity, Layers } from 'lucide-react';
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

  return (
    <section aria-labelledby="firmware-telemetry-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="firmware-telemetry-title"
          className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-indigo-500" />
          Firmware Telemetry &amp; Security Posture
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          Static Pipeline Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* 1. Firmware Assets & Audits */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <Package size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Firmware Fleet</span>
                <span className="text-[11px] text-[var(--text-muted)]">Binary repository</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {totalAudits} Audits
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? '...' : totalAssets}
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Audits: <strong className="text-[var(--text-secondary)]">{totalAudits} completed</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-sm shadow-indigo-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, totalAssets * 10))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Pipeline State</span>
            <span className="text-emerald-500 font-bold">● Operational</span>
          </div>
        </div>

        {/* 2. Average Risk Score */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Average Risk</span>
                <span className="text-[11px] text-[var(--text-muted)]">Entropy &amp; flaw score</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                avgRisk > 70
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : avgRisk > 40
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {avgRisk > 60 ? 'High' : avgRisk > 30 ? 'Moderate' : 'Low'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? '...' : avgRisk}
                <span className="text-sm font-semibold text-[var(--text-muted)] font-sans ml-1">/ 100</span>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Baseline: <strong className="text-[var(--text-secondary)]">Heuristic Engine</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className={`h-full transition-all duration-300 ${
                  avgRisk > 70
                    ? 'bg-rose-500 shadow-sm shadow-rose-500/50'
                    : avgRisk > 40
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-sm shadow-amber-500/50'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                }`}
                style={{ width: `${Math.min(100, Math.max(4, avgRisk))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>CRA Threshold</span>
            <span>{avgRisk > 50 ? <strong className="text-amber-400">Action Required</strong> : <strong className="text-emerald-500">Nominal</strong>}</span>
          </div>
        </div>

        {/* 3. Exploit Mitigations Pass Rate */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Mitigations Rate</span>
                <span className="text-[11px] text-[var(--text-muted)]">Canary, NX, PIE, RELRO</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              checksec
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? '...' : `${mitigPass}%`}
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Hardening: <strong className="text-[var(--text-secondary)]">{mitigPass > 75 ? 'Strong' : 'Weak'}</strong>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(4, mitigPass))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>ELF Binaries Audited</span>
            <span className="text-emerald-500 font-bold">● Verified</span>
          </div>
        </div>

        {/* 4. Critical Secrets & Vulnerabilities */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
                <Key size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Critical Flaws</span>
                <span className="text-[11px] text-[var(--text-muted)]">Secrets &amp; Rootfs CVEs</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                critSecrets > 0
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {critSecrets > 0 ? 'Alert' : 'Clean'}
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {loading ? '...' : critSecrets}
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Vulnerable SBOM pkgs: <strong className="text-rose-400">{vulnPkgs}</strong>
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

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Shadow &amp; Keys</span>
            <span>{critSecrets > 0 ? <strong className="text-rose-400">Exposures Found</strong> : <strong className="text-emerald-500">Zero Detected</strong>}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

