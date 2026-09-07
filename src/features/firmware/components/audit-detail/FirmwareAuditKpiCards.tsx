'use client';

import React from 'react';
import { Activity, Key, ShieldCheck, Package } from 'lucide-react';
import type { FirmwareAudit, FirmwareBinaryMitigation } from '../../types';
import type { AuditDetailTab } from './FirmwareAuditTabsNav';

interface FirmwareAuditKpiCardsProps {
  audit: FirmwareAudit | null;
  mitigations: FirmwareBinaryMitigation[];
  onSelectTab: (tab: AuditDetailTab, options?: { severity?: string | null }) => void;
}

export function FirmwareAuditKpiCards({
  audit,
  mitigations,
  onSelectTab,
}: FirmwareAuditKpiCardsProps) {
  const securityScore = audit?.security_score ?? (100.0 - (audit?.risk_score || 0));
  const securityGrade =
    audit?.security_grade ||
    (securityScore >= 95
      ? 'A+'
      : securityScore >= 85
      ? 'A'
      : securityScore >= 70
      ? 'B'
      : securityScore >= 55
      ? 'C'
      : 'D/F');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      {/* Card 1: Security Score & Grade */}
      <div
        onClick={() => onSelectTab('scoring')}
        className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
        title="Click to view 5-dimension security scorecard & remediation simulator"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Activity size={19} strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">Security Posture</span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">PTK-FSS Score</span>
            </div>
          </div>

          <span
            className={`text-xs font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
              securityScore >= 85
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : securityScore >= 70
                ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                : securityScore >= 55
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
            }`}
          >
            Grade {securityGrade}
          </span>
        </div>

        <div className="space-y-1">
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {securityScore.toFixed(1)}
            <span className="text-sm font-semibold text-[var(--text-muted)] font-sans ml-1">/ 100</span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="text-rose-400 font-bold">{audit?.critical_findings ?? 0} Crit</span>
            <span>·</span>
            <span className="text-orange-400 font-bold">{audit?.high_findings ?? 0} High</span>
            <span>·</span>
            <span className="text-amber-400 font-bold">{audit?.medium_findings ?? 0} Med</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Risk Index</span>
          <span className="font-bold text-[var(--text-secondary)] font-mono">{audit?.risk_score ?? 0} / 100 →</span>
        </div>
      </div>

      {/* Card 2: Exposed Secrets */}
      <div
        onClick={() => onSelectTab('findings', { severity: 'SECRETS' })}
        className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
        title="Click to view hardcoded credentials & leaked secrets"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
              <Key size={19} strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">Exposed Secrets</span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">Keys &amp; Hashes</span>
            </div>
          </div>

          <span
            className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
              (audit?.secrets_count || 0) > 0
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}
          >
            {(audit?.secrets_count || 0) > 0 ? `${audit?.secrets_count} Detected` : 'Clean'}
          </span>
        </div>

        <div className="space-y-1">
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {audit?.secrets_count ?? 0}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span>{audit?.private_keys_count ?? 0} Private Keys</span>
            <span>·</span>
            <span>{audit?.shadow_hashes_count ?? 0} Password Hashes</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Rootfs Exposure</span>
          <span>
            {(audit?.secrets_count || 0) > 0 ? (
              <strong className="text-rose-400 font-bold group-hover:underline">Hardcoded Credentials →</strong>
            ) : (
              <strong className="text-emerald-400 font-bold">Zero Leaks</strong>
            )}
          </span>
        </div>
      </div>

      {/* Card 3: Binary Mitigations */}
      {(() => {
        const passRate = audit?.binary_mitigations_pass_rate ?? 0;
        const isHealthy = passRate >= 75;
        const isModerate = passRate >= 40;
        const badgeStyle = isHealthy
          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
          : isModerate
          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
          : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
        const iconBg = isHealthy
          ? 'from-emerald-500 to-teal-600 shadow-emerald-500/25'
          : isModerate
          ? 'from-amber-500 to-orange-600 shadow-amber-500/25'
          : 'from-rose-500 to-red-600 shadow-rose-500/25';
        const progressBg = isHealthy
          ? 'from-emerald-500 to-teal-400'
          : isModerate
          ? 'from-amber-500 to-orange-400'
          : 'from-rose-500 to-red-400';
        const statusText = isHealthy
          ? 'Hardened'
          : isModerate
          ? 'Partial'
          : mitigations.length > 0
          ? '0% Protected'
          : 'No Binaries';

        return (
          <div
            onClick={() => onSelectTab('mitigations')}
            className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
            title="Click to view checksec ELF mitigations"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`size-10 rounded-xl bg-gradient-to-br ${iconBg} text-white shadow-md flex items-center justify-center shrink-0`}>
                  <ShieldCheck size={19} strokeWidth={2.4} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">ELF Hardening</span>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">checksec pass rate</span>
                </div>
              </div>

              <span className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${badgeStyle}`}>
                {mitigations.length > 0 ? `${mitigations.length} Binaries` : '0 Binaries'}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                  {passRate}%
                </div>
                <span className={`text-xs font-mono font-bold ${isHealthy ? 'text-emerald-400' : isModerate ? 'text-amber-400' : 'text-rose-400'}`}>
                  {statusText}
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                <div
                  className={`h-full bg-gradient-to-r ${progressBg} transition-all duration-500`}
                  style={{ width: `${Math.min(100, Math.max(0, passRate))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Mitigation Flags</span>
              <span className={`${isHealthy ? 'text-emerald-400' : isModerate ? 'text-amber-400' : 'text-rose-400'} font-bold group-hover:underline`}>
                Canary · NX · PIE · RELRO →
              </span>
            </div>
          </div>
        );
      })()}

      {/* Card 4: Software Bill of Materials (SBOM) */}
      <div
        onClick={() => onSelectTab('sbom')}
        className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
        title="Click to view CycloneDX 1.5 & SPDX 2.3 SBOM packages"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Package size={19} strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block">SBOM Inventory</span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">Components</span>
            </div>
          </div>

          <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            {audit?.total_cves ?? 0} CVEs
          </span>
        </div>

        <div className="space-y-1">
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {audit?.total_sbom_components ?? 0}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span>CycloneDX 1.5</span>
            <span>·</span>
            <span>SPDX 2.3 Ready</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Supply Chain</span>
          <span className="text-indigo-400 font-bold group-hover:underline">Packages Audited →</span>
        </div>
      </div>
    </div>
  );
}
