'use client';

import React from 'react';
import { Loader2, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useVerificationRunPolling } from '../../../api/useThreatModels';

interface VerificationTelemetryCardProps {
  modelId?: string;
  run: any;
}

export function VerificationTelemetryCard({ modelId, run }: VerificationTelemetryCardProps) {
  const isActive = Boolean(run?.id) && (run?.result === 'queued' || run?.result === 'running');
  const { data: polled, isError } = useVerificationRunPolling(modelId || '', isActive ? run?.id : null);
  const current = polled || run;
  if (!current) return null;

  const coverage = current.tested_scope?.coverage;
  const notCovered: string[] = Array.isArray(current.not_covered) ? current.not_covered : [];
  const stillRunning = !isError && (current.result === 'queued' || current.result === 'running');

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-2.5 space-y-1.5 text-[11px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
          {stillRunning ? (
            <Loader2 className="size-3.5 animate-spin text-[var(--accent-primary-text)]" />
          ) : current.result === 'confirmed' ? (
            <ShieldAlert className="size-3.5 text-[var(--sev-critical-text)]" />
          ) : current.result === 'no_finding' ? (
            <CheckCircle2 className="size-3.5 text-[var(--status-success)]" />
          ) : (
            <AlertTriangle className="size-3.5 text-[var(--sev-medium-text)]" />
          )}
          Last Verification
        </span>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          {current.result}
          {current.module_version ? ` · v${current.module_version}` : ''}
          {coverage ? ` · ${coverage.tested}/${coverage.total} tested` : ''}
        </span>
      </div>

      {(current.tested_scope?.method || current.tested_scope?.confidence) && (
        <div className="flex items-center gap-2 text-[10px] font-mono text-[var(--text-muted)]">
          {current.tested_scope?.method && <span>Method: {current.tested_scope.method}</span>}
          {current.tested_scope?.confidence && <span>Confidence: {current.tested_scope.confidence}</span>}
        </div>
      )}

      {current.tested_scope?.observation && (
        <p className="text-[10.5px] text-[var(--text-secondary)] break-words">
          {current.tested_scope.observation}
        </p>
      )}

      {isError && (
        <p className="text-[10.5px] text-[var(--sev-critical-text)]">
          Unable to refresh verification status.
        </p>
      )}

      {notCovered.length > 0 && (
        <p className="text-[10.5px] text-[var(--sev-medium-text)] break-words">
          Not covered: {notCovered[0]}{notCovered.length > 1 ? ` (+${notCovered.length - 1} more)` : ''}
        </p>
      )}
    </div>
  );
}
