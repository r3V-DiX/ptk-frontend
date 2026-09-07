'use client';

import React from 'react';
import type { FirmwareAudit } from '../../types';
import { FirmwareScoreGauge } from '../FirmwareScoreGauge';
import { FirmwareScoreBreakdown } from '../FirmwareScoreBreakdown';
import { FirmwareRemediationSimulator } from '../FirmwareRemediationSimulator';

interface FirmwareScoringViewProps {
  audit: FirmwareAudit | null;
  auditId: string;
}

export function FirmwareScoringView({ audit, auditId }: FirmwareScoringViewProps) {
  const calculatedScore = audit?.security_score ?? (100.0 - (audit?.risk_score || 0));
  const calculatedGrade =
    audit?.security_grade ||
    (calculatedScore >= 95
      ? 'A+'
      : calculatedScore >= 85
      ? 'A'
      : calculatedScore >= 70
      ? 'B'
      : calculatedScore >= 55
      ? 'C'
      : 'D/F');

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* ── Multi-Dimensional PTK-FSS Posture Scorecard Hero ── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6 border-b border-[var(--border-subtle)] pb-6">
          <div className="w-full lg:w-72 shrink-0 flex flex-col items-center justify-center p-3 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)]">
            <FirmwareScoreGauge
              score={calculatedScore}
              grade={calculatedGrade}
              postureStatus={audit?.score_breakdown?.posture_status}
              riskScore={audit?.risk_score}
              size="lg"
            />
          </div>

          <div className="flex-1 w-full min-w-0">
            <FirmwareScoreBreakdown breakdown={audit?.score_breakdown} />
          </div>
        </div>

        {/* Interactive Remediation Simulator */}
        <FirmwareRemediationSimulator auditId={auditId} breakdown={audit?.score_breakdown} />
      </div>
    </div>
  );
}
