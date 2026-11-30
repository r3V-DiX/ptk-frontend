'use client';

import React from 'react';
import {
  Layers,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { ThreatStudioSummary, ThreatModelListItem } from '../types/threatStudio';
import { TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

interface ThreatStudioKpisProps {
  summary?: ThreatStudioSummary;
  models: ThreatModelListItem[];
}

export function ThreatStudioKpis({ summary, models }: ThreatStudioKpisProps) {
  const totalModels = summary?.total_models ?? models.length;
  const targetsCovered =
    summary?.targets_covered ??
    new Set(models.map((m) => m.target_id).filter(Boolean)).size;

  const totalThreats =
    summary?.total_threats ??
    models.reduce((acc, m) => acc + (m.threats_count || 0), 0);

  const criticalHighThreats =
    summary?.critical_high_threats ??
    models.reduce((acc, m) => acc + (m.critical_high_count || 0), 0);

  const totalCritical = models.reduce(
    (acc, m) => acc + (m.threats_by_severity?.critical || 0),
    0
  );
  const totalHigh = models.reduce(
    (acc, m) => acc + (m.threats_by_severity?.high || 0),
    0
  );

  const mitigatedThreats =
    summary?.mitigated_threats ??
    models.reduce((acc, m) => acc + (m.mitigated_threats_count || 0), 0);

  const mitigationPct =
    totalThreats > 0 ? Math.round((mitigatedThreats / totalThreats) * 100) : 0;

  const hasStaleEvidence =
    summary?.has_stale_evidence ??
    models.some((m) => m.has_stale_evidence);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Card 1: Total Architectures */}
      <div
        className={`${TS_SURFACES.card} p-4 transition-all duration-200 hover:border-[var(--border-strong)]`}
      >
        <div className={TS_TYPOGRAPHY.eyebrow}>
          <span>Architectures</span>
          <Layers className="size-4 text-[var(--accent-primary-text)]" />
        </div>
        <div className={`mt-2 text-2xl font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
          {totalModels}
          <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">
            {totalModels === 1 ? 'Model' : 'Models'}
          </span>
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          {targetsCovered} {targetsCovered === 1 ? 'Target Scope' : 'Target Scopes'} Linked
        </div>
      </div>

      {/* Card 2: STRIDE Exposure */}
      <div
        className={`${TS_SURFACES.card} p-4 transition-all duration-200 hover:border-[var(--border-strong)]`}
      >
        <div className={TS_TYPOGRAPHY.eyebrow}>
          <span>STRIDE Exposure</span>
          <ShieldAlert className="size-4 text-[var(--sev-high-text)]" />
        </div>
        <div className={`mt-2 text-2xl font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
          {totalThreats}
          <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">
            Open Threats
          </span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1 font-mono">
            <span className="size-2 rounded-full bg-[var(--sev-critical)]" />
            {totalCritical} Crit
          </span>
          <span className="text-[var(--text-muted)]">·</span>
          <span className="inline-flex items-center gap-1 font-mono">
            <span className="size-2 rounded-full bg-[var(--sev-high)]" />
            {totalHigh} High
          </span>
        </div>
      </div>

      {/* Card 3: Mitigated Controls */}
      <div
        className={`${TS_SURFACES.card} p-4 transition-all duration-200 hover:border-[var(--border-strong)]`}
      >
        <div className={TS_TYPOGRAPHY.eyebrow}>
          <span>Mitigated Posture</span>
          <ShieldCheck className="size-4 text-[var(--status-success)]" />
        </div>
        <div className={`mt-2 text-2xl font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
          {mitigatedThreats}
          <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">
            Mitigated
          </span>
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--status-success)]">{mitigationPct}%</span>{' '}
          resolved by controls
        </div>
      </div>

      {/* Card 4: Evidence Health */}
      <div
        className={`${TS_SURFACES.card} p-4 transition-all duration-200 hover:border-[var(--border-strong)]`}
      >
        <div className={TS_TYPOGRAPHY.eyebrow}>
          <span>Evidence Health</span>
          {hasStaleEvidence ? (
            <AlertTriangle className="size-4 text-[var(--sev-medium-text)]" />
          ) : (
            <CheckCircle2 className="size-4 text-[var(--status-success)]" />
          )}
        </div>
        <div className={`mt-2 text-xl font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
          {hasStaleEvidence ? (
            <span className="text-[var(--sev-medium-text)]">Review Stale</span>
          ) : (
            <span className="text-[var(--status-success)]">100% Fresh</span>
          )}
        </div>
        <div className="mt-1 text-xs text-[var(--text-secondary)]">
          {hasStaleEvidence
            ? 'Stale scan telemetry detected'
            : 'All scan telemetry active'}
        </div>
      </div>
    </div>
  );
}
