'use client';

import React, { useState } from 'react';
import { Cpu, Flame, Copy, Check } from 'lucide-react';
import type { FirmwareAudit, FirmwareAsset, FirmwareFinding, FirmwareSBOMPackage } from '../../../types';
import { FirmwareScoreGauge } from '../../FirmwareScoreGauge';
import { FirmwareScoreBreakdown } from '../../FirmwareScoreBreakdown';

interface ScorecardTabProps {
  audit: FirmwareAudit | null;
  asset: FirmwareAsset | null;
  secScore: number;
  secGrade: string;
  findings: FirmwareFinding[];
  sbom: FirmwareSBOMPackage[];
}

export function ScorecardTab({
  audit,
  asset,
  secScore,
  secGrade,
  findings,
  sbom,
}: ScorecardTabProps) {
  const [copiedSha, setCopiedSha] = useState(false);

  const handleCopySha = (sha: string) => {
    if (!sha) return;
    navigator.clipboard.writeText(sha);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2000);
  };

  const threatFindings = findings.filter(
    (f) => f.is_cisa_kev || (f.epss_score !== undefined && f.epss_score >= 0.2)
  );

  return (
    <div className="space-y-6">
      {/* Hero Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Gauge Card */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/50 p-5 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider mb-2">
            PTK-FSS Posture Score
          </span>
          <FirmwareScoreGauge
            score={secScore}
            grade={secGrade}
            size="md"
            showRiskCompanion={false}
          />
        </div>

        {/* Device Artifact Profile */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/50 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-mono text-xs font-bold uppercase tracking-wider">
            <Cpu size={14} />
            <span>Firmware Hardware & Artifact Profile</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <span className="text-[10px] text-[var(--text-muted)] block">Vendor & Model</span>
              <span className="font-bold text-[var(--text-primary)] truncate block">
                {asset?.vendor || 'Generic'} {asset?.device_model || 'Device'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <span className="text-[10px] text-[var(--text-muted)] block">Architecture</span>
              <span className="font-bold text-[var(--text-primary)] truncate block">
                {asset?.architecture || 'Unknown'} ({asset?.endianness || 'LE'})
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <span className="text-[10px] text-[var(--text-muted)] block">Firmware Version</span>
              <span className="font-bold text-[var(--text-primary)] truncate block">
                {asset?.version || '1.0.0'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <span className="text-[10px] text-[var(--text-muted)] block">File Size</span>
              <span className="font-bold text-[var(--text-primary)] truncate block">
                {asset?.file_size ? `${(asset.file_size / (1024 * 1024)).toFixed(2)} MB` : '—'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <span className="text-[10px] text-[var(--text-muted)] block">Unpacked RootFS</span>
              <span className="font-bold text-[var(--text-primary)] truncate block">
                {audit?.unpacked_files_count || 0} Files
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)]">
              <span className="text-[10px] text-[var(--text-muted)] block">SBOM Components</span>
              <span className="font-bold text-[var(--text-primary)] truncate block">
                {sbom.length} Packages
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between gap-3 text-xs font-mono">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] text-[var(--text-muted)] uppercase shrink-0">SHA-256:</span>
              <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate select-all">
                {asset?.sha256 || '—'}
              </span>
            </div>
            {asset?.sha256 && (
              <button
                type="button"
                onClick={() => handleCopySha(asset.sha256!)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                title="Copy SHA-256 checksum"
              >
                {copiedSha ? (
                  <>
                    <Check size={11} className="text-emerald-500 dark:text-emerald-400" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={11} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Threat Intelligence & Exploitability Summary */}
      {threatFindings.length > 0 && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/[0.04] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-mono text-xs font-bold uppercase tracking-wider">
              <Flame size={15} />
              <span>Threat Intelligence & Active Exploitability</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
              PRIORITY ZERO MITIGATION
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {threatFindings.slice(0, 4).map((f) => (
              <div
                key={f.id}
                className="p-3 rounded-xl bg-[var(--bg-card)] border border-rose-500/20 flex items-center justify-between gap-2 text-xs font-mono"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold bg-rose-600 text-white">
                      CISA KEV
                    </span>
                    <span className="font-bold text-[var(--text-primary)] truncate">
                      {f.cve_id || f.title.slice(0, 30)}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--text-muted)] truncate block mt-0.5">
                    {f.category}
                  </span>
                </div>
                {f.exploit_url && (
                  <a
                    href={f.exploit_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-indigo-400 hover:underline text-[11px] shrink-0"
                  >
                    PoC &rarr;
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5-Dimension Deductions Breakdown */}
      {audit?.score_breakdown && (
        <FirmwareScoreBreakdown breakdown={audit.score_breakdown} />
      )}
    </div>
  );
}
