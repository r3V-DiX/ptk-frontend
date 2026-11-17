
'use client';

import React from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import type { FirmwareAudit } from '../../types';
import { STAGES, getStageStatus } from './liveExecutionUtils';

interface ExecutionStagePipelineProps {
  audit: FirmwareAudit | null;
  progress: number;
  telemetryInsights: {
    filesFound: number;
    sha256Preview: string;
    secretsFound: number;
    mitigationsFound: number;
    cvesFound: number;
  };
}

export function ExecutionStagePipeline({
  audit,
  progress,
  telemetryInsights,
}: ExecutionStagePipelineProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {STAGES.map((stage) => {
        const status = getStageStatus(stage, audit, progress);
        const Icon = stage.icon;

        let badgeClass = 'border-[var(--border-default)] bg-[var(--bg-card)] opacity-70';
        let iconBg = 'bg-[var(--bg-elevated)] text-[var(--text-muted)]';
        let statusText = 'Pending Queue';

        if (status === 'completed') {
          badgeClass = 'border-emerald-500/30 bg-[var(--bg-card)] shadow-xs hover:border-emerald-500/50';
          iconBg = 'bg-emerald-500/15 text-emerald-400';
          statusText = 'Completed';
        } else if (status === 'active') {
          badgeClass = 'border-indigo-500/50 bg-[var(--bg-card)] ring-2 ring-indigo-500/25 shadow-md';
          iconBg = 'bg-indigo-500 text-white animate-pulse';
          statusText = 'Active Pipeline';
        }

        return (
          <div
            key={stage.id}
            className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${badgeClass}`}
          >
            <div className="flex items-start gap-3.5">
              <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${iconBg}`}>
                {status === 'completed' ? (
                  <CheckCircle2 size={20} strokeWidth={2.4} />
                ) : status === 'active' ? (
                  <Loader2 size={20} strokeWidth={2.4} className="animate-spin" />
                ) : (
                  <Icon size={20} strokeWidth={2} />
                )}
              </div>

              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-wider">
                    Stage 0{stage.id}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                      status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : status === 'active'
                        ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 animate-pulse'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {statusText}
                  </span>
                </div>
                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate m-0">
                  {stage.name}
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 m-0 leading-relaxed">
                  {stage.desc}
                </p>
              </div>
            </div>

            {/* Stage Micro-Telemetry Footer */}
            <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
              {stage.id === 1 && (
                <>
                  <span>Magic Integrity</span>
                  <span className="text-indigo-400 font-semibold">
                    {status === 'completed' ? 'Verified (0x00-0x10)' : 'Verifying...'}
                  </span>
                </>
              )}
              {stage.id === 2 && (
                <>
                  <span>Waveform Entropy</span>
                  <span className="text-violet-400 font-semibold">
                    {status === 'completed' ? 'Mapped (0.0-8.0 b/B)' : 'Measuring Curve...'}
                  </span>
                </>
              )}
              {stage.id === 3 && (
                <>
                  <span>Sandbox Extraction</span>
                  <span className="text-blue-400 font-semibold">
                    {telemetryInsights.filesFound > 0 ? `${telemetryInsights.filesFound} files unpacked` : 'SquashFS / Binwalk'}
                  </span>
                </>
              )}
              {stage.id === 4 && (
                <>
                  <span>ELF Mitigations</span>
                  <span className="text-emerald-400 font-semibold">
                    {status === 'completed' ? `${telemetryInsights.mitigationsFound}% pass rate` : 'NX, PIE, Canary, RELRO'}
                  </span>
                </>
              )}
              {stage.id === 5 && (
                <>
                  <span>Secret Exposures</span>
                  <span className="text-rose-400 font-semibold">
                    {telemetryInsights.secretsFound > 0 ? `${telemetryInsights.secretsFound} detected` : 'Shadow, RSA, Tokens'}
                  </span>
                </>
              )}
              {stage.id === 6 && (
                <>
                  <span>SBOM &amp; CVSS</span>
                  <span className="text-amber-400 font-semibold">
                    {status === 'completed' ? 'Risk Matrix Computed' : 'Package Manifest Correlated'}
                  </span>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
