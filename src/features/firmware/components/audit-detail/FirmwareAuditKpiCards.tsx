'use client';

import React from 'react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import {
  Activity,
  Key,
  ShieldCheck,
  ShieldAlert,
  Package,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';
import type {
  FirmwareAudit,
  FirmwareBinaryMitigation,
  FirmwareFinding,
  FirmwareSBOMPackage,
} from '../../types';
import type { AuditDetailTab } from './FirmwareAuditTabsNav';

interface FirmwareAuditKpiCardsProps {
  audit: FirmwareAudit | null;
  mitigations: FirmwareBinaryMitigation[];
  sbom?: FirmwareSBOMPackage[];
  findings?: FirmwareFinding[];
  onSelectTab: (tab: AuditDetailTab, options?: { severity?: string | null }) => void;
}

export function FirmwareAuditKpiCards({
  audit,
  mitigations,
  sbom = [],
  findings = [],
  onSelectTab,
}: FirmwareAuditKpiCardsProps) {
  const isRunning =
    audit?.status === 'extracting' ||
    audit?.status === 'analyzing' ||
    audit?.status === 'pending';

  // ── 1. Security Score & Grade calculations
  const securityScore =
    audit?.security_score !== undefined
      ? audit.security_score
      : audit?.risk_score !== undefined
      ? Math.max(0, 100.0 - audit.risk_score)
      : null;

  const securityGrade =
    audit?.security_grade ||
    (securityScore !== null
      ? securityScore >= 90
        ? 'A+'
        : securityScore >= 80
        ? 'A'
        : securityScore >= 70
        ? 'B'
        : securityScore >= 55
        ? 'C'
        : securityScore >= 40
        ? 'D'
        : 'F'
      : null);

  const critFindings = audit?.critical_findings ?? findings.filter((f) => f.severity === 'critical').length;
  const highFindings = audit?.high_findings ?? findings.filter((f) => f.severity === 'high').length;
  const medFindings = audit?.medium_findings ?? findings.filter((f) => f.severity === 'medium').length;

  // ── 2. Secrets calculations
  const secretsCount =
    audit?.secrets_count ??
    findings.filter(
      (f) =>
        f.category?.toLowerCase().includes('secret') ||
        f.category?.toLowerCase().includes('credential') ||
        f.title?.toLowerCase().includes('key') ||
        f.title?.toLowerCase().includes('password')
    ).length;
  const privateKeysCount = audit?.private_keys_count ?? 0;
  const shadowHashesCount = audit?.shadow_hashes_count ?? 0;

  // ── 3. Mitigations calculations
  const totalBinaries =
    mitigations.length > 0
      ? mitigations.length
      : audit?.score_breakdown?.dimensions?.binary_mitigations?.total_binaries_audited ?? 0;

  const passRate =
    audit?.binary_mitigations_pass_rate ??
    (totalBinaries > 0
      ? Math.round(
          (mitigations.filter((m) => m.risk_level === 'low').length / totalBinaries) * 100
        )
      : 0);

  // ── 4. SBOM calculations (accurate sync with live sbom array)
  const totalSbom = sbom.length > 0 ? sbom.length : (audit?.total_sbom_components ?? 0);
  const totalCves =
    sbom.length > 0
      ? sbom.reduce((acc, p) => acc + (p.cve_count || 0), 0)
      : (audit?.total_cves ?? 0);

  // ── Loading Skeleton State ──
  if (!audit) {
    return (
      <SkeletonContainer label="Loading audit metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <Skeleton width={40} height={40} radius={12} />
              <Skeleton width={64} height={24} radius={999} />
            </div>
            <div className="space-y-2">
              <Skeleton width={96} height={32} radius={8} />
              <Skeleton width={144} height={12} />
            </div>
            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <Skeleton width={112} height={14} />
            </div>
          </div>
        ))}
      </SkeletonContainer>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
      {/* ── Card 1: Security Posture ────────────────────────── */}
      <div
        onClick={() => onSelectTab('scoring')}
        className="group relative p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs hover:border-indigo-500/50 hover:shadow-md hover:shadow-indigo-500/5 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between space-y-4"
        title="Click to view 5-dimension security scorecard & remediation simulator"
      >
        <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Activity size={19} strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block leading-tight">
                Security Posture
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                PTK-FSS Score
              </span>
            </div>
          </div>

          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Loader2 size={12} className="animate-spin" />
              ANALYZING
            </span>
          ) : securityGrade ? (
            <span
              className={`text-xs font-mono font-black tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
                (securityScore || 0) >= 80
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : (securityScore || 0) >= 65
                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                  : (securityScore || 0) >= 50
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
              }`}
            >
              GRADE {securityGrade}
            </span>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
              {securityScore !== null ? securityScore.toFixed(1) : '--'}
            </span>
            <span className="text-sm font-bold text-[var(--text-muted)] font-mono">/ 100</span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
              <span className="size-1.5 rounded-full bg-rose-500" />
              {critFindings} Crit
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-orange-400 font-bold">
              <span className="size-1.5 rounded-full bg-orange-500" />
              {highFindings} High
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
              <span className="size-1.5 rounded-full bg-amber-500" />
              {medFindings} Med
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>
            Risk Index:{' '}
            <strong className="text-[var(--text-secondary)]">
              {audit.risk_score !== undefined ? `${audit.risk_score.toFixed(1)} / 100` : '--'}
            </strong>
          </span>
          <span className="text-indigo-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
            Details <ArrowUpRight size={13} />
          </span>
        </div>
      </div>

      {/* ── Card 2: Exposed Secrets ─────────────────────────── */}
      <div
        onClick={() => onSelectTab('findings', { severity: 'SECRETS' })}
        className="group relative p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs hover:border-rose-500/50 hover:shadow-md hover:shadow-rose-500/5 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between space-y-4"
        title="Click to view hardcoded credentials & leaked secrets"
      >
        <div className="absolute top-0 right-0 w-28 h-28 bg-rose-500/5 rounded-full blur-2xl group-hover:bg-rose-500/10 transition-colors pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
              <Key size={19} strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block leading-tight">
                Exposed Secrets
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                Keys &amp; Hashes
              </span>
            </div>
          </div>

          <span
            className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
              secretsCount > 0
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}
          >
            {secretsCount > 0 ? `${secretsCount} LEAKS` : 'CLEAN'}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline gap-1">
            <span
              className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums font-mono ${
                secretsCount > 0 ? 'text-rose-400' : 'text-[var(--text-primary)]'
              }`}
            >
              {secretsCount}
            </span>
            <span className="text-sm font-medium text-[var(--text-muted)] font-mono">
              detected
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span>{privateKeysCount} Private Keys</span>
            <span>·</span>
            <span>{shadowHashesCount} Passwords</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Rootfs Status:</span>
          <span
            className={`font-semibold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform ${
              secretsCount > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {secretsCount > 0 ? 'Hardcoded Credentials' : 'Zero Leaks'}
            <ArrowUpRight size={13} />
          </span>
        </div>
      </div>

      {/* ── Card 3: ELF Hardening ───────────────────────────── */}
      {(() => {
        const hasBinaries = totalBinaries > 0;
        const isHealthy = hasBinaries && passRate >= 75;
        const isModerate = hasBinaries && passRate >= 40;

        const statusColor = !hasBinaries
          ? 'text-[var(--text-muted)]'
          : isHealthy
          ? 'text-emerald-400'
          : isModerate
          ? 'text-amber-400'
          : 'text-rose-400';

        const badgeBg = !hasBinaries
          ? 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]'
          : isHealthy
          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
          : isModerate
          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
          : 'bg-rose-500/15 text-rose-400 border-rose-500/30';

        const progressBg = isHealthy
          ? 'from-emerald-500 to-teal-400'
          : isModerate
          ? 'from-amber-500 to-orange-400'
          : 'from-rose-500 to-red-400';

        const statusText = !hasBinaries
          ? 'No Binaries'
          : isHealthy
          ? 'Protected'
          : isModerate
          ? 'Partial'
          : 'Unhardened';

        return (
          <div
            onClick={() => onSelectTab('mitigations')}
            className="group relative p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs hover:border-emerald-500/50 hover:shadow-md hover:shadow-emerald-500/5 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between space-y-4"
            title="Click to view checksec ELF binary mitigations"
          >
            <div className="absolute top-0 right-0 w-28 h-28 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                  <ShieldCheck size={19} strokeWidth={2.4} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block leading-tight">
                    ELF Hardening
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">
                    checksec pass rate
                  </span>
                </div>
              </div>

              <span className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${badgeBg}`}>
                {totalBinaries} BINARIES
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-1">
                  <span className={`text-3xl sm:text-4xl font-black tracking-tight tabular-nums font-mono ${statusColor}`}>
                    {hasBinaries ? `${passRate}%` : 'N/A'}
                  </span>
                  {hasBinaries && (
                    <span className="text-sm font-medium text-[var(--text-muted)] font-mono">
                      pass
                    </span>
                  )}
                </div>
                <span className={`text-xs font-mono font-bold ${statusColor}`}>
                  {statusText}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] p-0.5">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${progressBg} transition-all duration-500`}
                  style={{ width: `${hasBinaries ? Math.max(passRate, 3) : 0}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Flags: <strong className="text-[var(--text-secondary)]">Canary · NX · PIE</strong></span>
              <span className="text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                Checksec <ArrowUpRight size={13} />
              </span>
            </div>
          </div>
        );
      })()}

      {/* ── Card 4: SBOM Inventory ─────────────────────────── */}
      <div
        onClick={() => onSelectTab('sbom')}
        className="group relative p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs hover:border-indigo-500/50 hover:shadow-md hover:shadow-indigo-500/5 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col justify-between space-y-4"
        title="Click to view CycloneDX 1.5 & SPDX 2.3 SBOM package catalog"
      >
        <div className="absolute top-0 right-0 w-28 h-28 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Package size={19} strokeWidth={2.4} />
            </div>
            <div>
              <span className="text-sm font-bold text-[var(--text-primary)] block leading-tight">
                SBOM Inventory
              </span>
              <span className="text-[11px] text-[var(--text-muted)] font-mono">
                Supply Chain Packages
              </span>
            </div>
          </div>

          <span
            className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
              totalCves > 0
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}
          >
            {totalCves > 0 ? `${totalCves} CVES` : '0 CVES'}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline gap-1">
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
              {totalSbom}
            </span>
            <span className="text-sm font-medium text-[var(--text-muted)] font-mono">
              components
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <span>CycloneDX 1.5</span>
            <span>·</span>
            <span>SPDX 2.3 Ready</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
          <span>Supply Chain:</span>
          <span className="text-indigo-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
            View Packages <ArrowUpRight size={13} />
          </span>
        </div>
      </div>
    </div>
  );
}


