'use client';

import React from 'react';
import {
  GitCompare,
  VolumeX,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Mail,
  ShieldAlert,
  Minus,
} from 'lucide-react';
import type { DriftSummary, AlertOutcome } from '@/features/scheduled-scans/types';
import { cn } from '@/lib/cn';

interface DriftPostureBadgeProps {
  status: string;
  driftSummary?: DriftSummary | null;
  alertOutcome?: AlertOutcome | null;
  findingsCount?: number;
  className?: string;
}

export function DriftPostureBadge({
  status,
  driftSummary,
  alertOutcome,
  findingsCount = 0,
  className,
}: DriftPostureBadgeProps) {
  const normStatus = (status || '').toUpperCase();

  // 1. Failed Run
  if (normStatus === 'FAILED') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 whitespace-nowrap',
          className
        )}
        title="Execution encountered a fatal error"
      >
        <AlertTriangle size={11} className="shrink-0" />
        <span>Failed</span>
      </span>
    );
  }

  // 2. Drift Detected
  if (driftSummary && driftSummary.has_changes) {
    let label = 'Drift Detected';
    const parts: string[] = [];
    if (driftSummary.new_ports_count > 0) {
      parts.push(`+${driftSummary.new_ports_count}P`);
    }
    if (driftSummary.new_findings_count > 0) {
      parts.push(`+${driftSummary.new_findings_count}F`);
    }
    if (driftSummary.resolved_findings_count > 0 && parts.length === 0) {
      parts.push(`-${driftSummary.resolved_findings_count} Resolved`);
    }
    if (parts.length > 0) {
      label = `Drift: ${parts.join(' ')}`;
    }

    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-2xs whitespace-nowrap',
          className
        )}
        title={`Attack surface drift: +${driftSummary.new_ports_count} ports, +${driftSummary.new_findings_count} new findings, -${driftSummary.resolved_findings_count} resolved`}
      >
        <GitCompare size={11} className="shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  // 3. Unchanged / Muted via Drift Gating
  const isMutedByDrift =
    (driftSummary && !driftSummary.has_changes && !driftSummary.is_baseline) ||
    (alertOutcome && alertOutcome.suppression_reason?.toLowerCase().includes('drift'));

  if (isMutedByDrift) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-violet-500/10 text-violet-400 border border-violet-500/20 whitespace-nowrap',
          className
        )}
        title="Zero attack surface changes; notification suppressed per drift gating policy"
      >
        <VolumeX size={11} className="shrink-0" />
        <span>Unchanged (Muted)</span>
      </span>
    );
  }

  // 4. Baseline Initial Run
  if (driftSummary && driftSummary.is_baseline) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 whitespace-nowrap',
          className
        )}
        title="First completed cycle; established posture baseline for drift comparisons"
      >
        <Shield size={11} className="shrink-0" />
        <span>Baseline</span>
      </span>
    );
  }

  // 5. Clean Scan Muted (Zero Findings Noise Filter)
  if (
    findingsCount === 0 &&
    alertOutcome &&
    !alertOutcome.alert_dispatched &&
    alertOutcome.suppression_reason?.toLowerCase().includes('clean')
  ) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap',
          className
        )}
        title="Zero vulnerabilities discovered; clean scan noise filter applied"
      >
        <CheckCircle2 size={11} className="shrink-0" />
        <span>Clean (Muted)</span>
      </span>
    );
  }

  // 6. Security Alert Escalated
  if (alertOutcome && alertOutcome.alert_dispatched && alertOutcome.is_alert) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 whitespace-nowrap',
          className
        )}
        title="Critical alert dispatched to security team"
      >
        <ShieldAlert size={11} className="shrink-0" />
        <span>Alert Dispatched</span>
      </span>
    );
  }

  // 7. Normal Report Delivered
  if (alertOutcome && alertOutcome.alert_dispatched) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 whitespace-nowrap',
          className
        )}
        title="Report email successfully delivered to recipients"
      >
        <Mail size={11} className="shrink-0" />
        <span>Delivered</span>
      </span>
    );
  }

  // 8. Standard Execution (Historical / Default)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] whitespace-nowrap',
        className
      )}
      title="Standard scan run"
    >
      <Minus size={10} className="shrink-0" />
      <span>Standard</span>
    </span>
  );
}
