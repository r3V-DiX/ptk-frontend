'use client';

import React from 'react';
import Link from 'next/link';
import {
  Shield,
  Layers,
  ArrowRight,
  Trash2,
  Lock,
  FileEdit,
  Crosshair,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import type { ThreatModelListItem } from '../types/threatStudio';
import { TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { formatArchetype, timeAgo } from '../utils/formatters';

interface ThreatModelCardProps {
  model: ThreatModelListItem;
  canDelete: boolean;
  onDelete: (model: ThreatModelListItem) => void;
}

export function ThreatModelCard({
  model,
  canDelete,
  onDelete,
}: ThreatModelCardProps) {
  const archetypeMeta = formatArchetype(model.archetype);
  const ArchetypeIcon = archetypeMeta.icon;

  const crit = model.threats_by_severity?.critical || 0;
  const high = model.threats_by_severity?.high || 0;
  const med = model.threats_by_severity?.medium || 0;

  const qualityColor =
    model.quality_score >= 80
      ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]'
      : model.quality_score >= 50
      ? 'border-[var(--sev-medium-border)] bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)]'
      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]';

  return (
    <div
      className={`${TS_SURFACES.card} flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-border)] hover:shadow-md`}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--accent-primary-text)]">
              <ArchetypeIcon className="size-4" />
            </div>
            <div>
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {archetypeMeta.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Version Badge */}
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium font-mono ${
                model.is_draft
                  ? 'border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {model.is_draft ? (
                <>
                  <FileEdit className="size-3" />
                  v{model.current_version_num} Draft
                </>
              ) : (
                <>
                  <Lock className="size-3" />
                  v{model.current_version_num} Published
                </>
              )}
            </span>

            {/* Delete button (if permitted) */}
            {canDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete(model);
                }}
                aria-label={`Delete threat model ${model.name}`}
                title="Delete Threat Model"
                className="rounded-md p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--sev-critical-bg)] hover:text-[var(--sev-critical-text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <Trash2 className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Title */}
        <div className="mt-3">
          <Link
            href={`/threat-studio/${model.id}`}
            className="group inline-flex items-baseline gap-1.5"
          >
            <h3 className="text-base font-bold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-primary-text)]">
              {model.name}
            </h3>
          </Link>
        </div>

        {/* Target Scope Binding */}
        <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <Crosshair className="size-3.5 shrink-0 text-[var(--text-muted)]" />
          {model.target_name || model.target_host ? (
            <span className="truncate font-mono">
              {model.target_name || model.target_host}
              {model.has_stale_evidence && (
                <span className="ml-1.5 inline-flex items-center gap-0.5 text-[10px] text-[var(--sev-medium-text)]">
                  (stale scan)
                </span>
              )}
            </span>
          ) : (
            <span className="italic text-[var(--text-muted)]">Unlinked Scope</span>
          )}
        </div>

        {/* Telemetry Matrix */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
          {/* Col 1: Components */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Components
            </div>
            <div className={`mt-0.5 text-sm font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
              {model.components_count}
            </div>
          </div>

          {/* Col 2: Threats & Severity */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Threats
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className={`text-sm font-bold ${TS_TYPOGRAPHY.monoMetric}`}>
                {model.threats_count}
              </span>
              {model.threats_count > 0 && (
                <span className="flex items-center gap-1 text-[11px] font-mono text-[var(--text-muted)]">
                  {crit > 0 && (
                    <span className="size-1.5 rounded-full bg-[var(--sev-critical)]" title={`${crit} Critical`} />
                  )}
                  {high > 0 && (
                    <span className="size-1.5 rounded-full bg-[var(--sev-high)]" title={`${high} High`} />
                  )}
                  {med > 0 && (
                    <span className="size-1.5 rounded-full bg-[var(--sev-medium)]" title={`${med} Medium`} />
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Col 3: Quality Score */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Quality
            </div>
            <div className="mt-0.5">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[11px] font-semibold font-mono ${qualityColor}`}
              >
                {model.quality_score}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
        <span className="text-[11px] text-[var(--text-muted)]">
          Updated {timeAgo(model.updated_at)}
        </span>
        <Link
          href={`/threat-studio/${model.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary-text)] transition-transform hover:translate-x-0.5"
        >
          Open Studio
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
