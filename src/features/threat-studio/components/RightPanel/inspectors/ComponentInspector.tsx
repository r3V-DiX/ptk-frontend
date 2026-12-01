'use client';

import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Edit3,
  Trash2,
} from 'lucide-react';
import { TS_BUTTONS, TS_TYPOGRAPHY } from '../../../constants/theme';

export interface ComponentInspectorProps {
  selectedComponent: any;
  compConfidence: number;
  baseConfidence: number;
  freshnessStatus?: string;
  evidenceAgeDays?: number | null;
  lastRevalidatedAt?: string | null;
  isDormant?: boolean;
  componentEvidence: any[];
  hasTarget: boolean;
  isDraft: boolean;
  isRevalidating?: boolean;
  onRevalidate?: () => void;
  onClose: () => void;
  onEditComponent: () => void;
  onDeleteComponent?: (componentId: string) => void;
}

export function ComponentInspector({
  selectedComponent,
  compConfidence,
  baseConfidence,
  freshnessStatus,
  evidenceAgeDays,
  lastRevalidatedAt,
  isDormant,
  componentEvidence,
  hasTarget,
  isDraft,
  isRevalidating = false,
  onRevalidate,
  onClose,
  onEditComponent,
  onDeleteComponent,
}: ComponentInspectorProps) {
  const [confirmDeleteComp, setConfirmDeleteComp] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--accent-subtle)]/20">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className={TS_TYPOGRAPHY.eyebrow}>Selected Element</span>
          <h3 className="text-[13px] font-bold text-[var(--text-primary)] truncate max-w-[240px]">
            {selectedComponent.name}
          </h3>
          <span className="text-[10px] font-mono text-[var(--accent-primary-text)]">
            {selectedComponent.component_type} · {selectedComponent.provenance || 'inferred'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
          title="Close element inspector"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Evidence Provenance Card */}
      <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Provenance & Confidence
          </span>
          <div className="flex items-center gap-1.5 font-mono">
            {baseConfidence !== compConfidence && (
              <span className="line-through text-[var(--text-muted)] text-[10.5px]" title="Base confidence before evidence aging">
                {baseConfidence}%
              </span>
            )}
            <span
              className={`font-mono text-[11px] font-bold ${
                freshnessStatus === 'expired'
                  ? 'text-[var(--sev-high)]'
                  : freshnessStatus === 'stale'
                    ? 'text-[var(--sev-medium)]'
                    : 'text-[var(--text-primary)]'
              }`}
            >
              {compConfidence}%
            </span>
            {baseConfidence !== compConfidence && (
              <span className="text-[9.5px] text-[var(--sev-medium)] font-sans" title="Decayed due to evidence age">
                (Decayed)
              </span>
            )}
          </div>
        </div>

        {/* Confidence Bar */}
        <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              freshnessStatus === 'expired'
                ? 'bg-[var(--sev-high)]'
                : freshnessStatus === 'stale'
                  ? 'bg-[var(--sev-medium)]'
                  : selectedComponent.provenance === 'scan_verified'
                    ? 'bg-[var(--accent-primary)]'
                    : selectedComponent.provenance === 'manual' || selectedComponent.provenance === 'user_defined'
                      ? 'bg-[var(--status-success)]'
                      : 'bg-[var(--sev-medium)]'
            }`}
            style={{ width: `${compConfidence}%` }}
          />
        </div>

        {/* Provenance & Freshness Badges */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {selectedComponent.provenance === 'scan_verified' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
              <CheckCircle2 className="size-3" /> Scan-Verified Discovery
            </span>
          ) : selectedComponent.provenance === 'manual' || selectedComponent.provenance === 'user_defined' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
              Analyst Defined
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] border border-[var(--sev-medium-border)]">
              Inferred Heuristic
            </span>
          )}

          {freshnessStatus === 'fresh' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]" title="Evidence is fresh (< 14 days old)">
              <Clock className="size-3" /> Fresh {evidenceAgeDays !== undefined && evidenceAgeDays !== null ? `(${evidenceAgeDays}d)` : ''}
            </span>
          )}
          {freshnessStatus === 'stale' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--sev-medium-subtle)] text-[var(--sev-medium)] border border-[var(--sev-medium-border)]" title="Evidence is stale (15-30 days old). Confidence decays dynamically.">
              <AlertTriangle className="size-3" /> Stale ({evidenceAgeDays}d)
            </span>
          )}
          {freshnessStatus === 'expired' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--sev-high-subtle)] text-[var(--sev-high)] border border-[var(--sev-high-border)]" title="Evidence is expired (> 30 days old or past TTL). Revalidation recommended.">
              <AlertTriangle className="size-3" /> Expired ({evidenceAgeDays ?? 30}d)
            </span>
          )}
          {isDormant && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]" title="Endpoints not observed in latest completed scan">
              Dormant
            </span>
          )}
        </div>

        {/* Revalidation Action & Age Info */}
        {hasTarget && (
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div className="text-[10px] text-[var(--text-muted)]">
              {lastRevalidatedAt ? (
                <span>Revalidated: {new Date(lastRevalidatedAt).toLocaleDateString()}</span>
              ) : (
                <span>Not yet revalidated</span>
              )}
            </div>
            {onRevalidate && (
              <button
                type="button"
                onClick={onRevalidate}
                disabled={isRevalidating}
                className={`${TS_BUTTONS.secondary} text-[10.5px] px-2 py-1 h-7 flex items-center gap-1.5`}
                title="Revalidate architecture against latest scan results"
              >
                <RefreshCw className={`size-3 ${isRevalidating ? 'animate-spin' : ''}`} />
                <span>{isRevalidating ? 'Revalidating...' : 'Revalidate'}</span>
              </button>
            )}
          </div>
        )}

        {/* Linked Scan Evidence Records */}
        {componentEvidence.length > 0 ? (
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block">
              Supporting Scan Evidence ({componentEvidence.length})
            </span>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {componentEvidence.map((ev: any) => (
                <div
                  key={ev.id}
                  className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10.5px] space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {ev.source_tool} · {ev.evidence_type}
                    </span>
                    <span className="text-[9.5px] font-mono text-[var(--text-muted)]">
                      {Math.round((ev.confidence ?? 1.0) * 100)}% conf
                    </span>
                  </div>
                  {ev.source_execution_id && (
                    <div className="text-[9.5px] font-mono text-[var(--text-muted)] truncate" title={ev.source_execution_id}>
                      Scan ID: {ev.source_execution_id}
                    </div>
                  )}
                  {ev.observed_at && (
                    <div className="text-[9.5px] text-[var(--text-muted)]">
                      Observed: {new Date(ev.observed_at).toLocaleDateString()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-[10.5px] text-[var(--text-muted)] italic">
            {selectedComponent.provenance === 'inferred'
              ? 'Inferred by topology heuristics; no direct scan probe observed this element.'
              : 'User-specified architecture component.'}
          </p>
        )}
      </div>

      {(selectedComponent.clustered_endpoint_keys || []).length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)]">
          <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1">
            Endpoints ({selectedComponent.clustered_endpoint_keys.length})
          </span>
          <div className="max-h-24 overflow-y-auto space-y-1 font-mono text-[11px] text-[var(--text-secondary)]">
            {selectedComponent.clustered_endpoint_keys.map((ep: string, idx: number) => (
              <div key={idx} className="truncate bg-[var(--bg-elevated)] px-2 py-0.5 rounded">
                {ep}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Component Action Controls */}
      {isDraft && (
        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onEditComponent}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition-colors cursor-pointer"
          >
            <Edit3 className="size-3.5 text-[var(--accent-primary-text)]" />
            Edit Component
          </button>

          {confirmDeleteComp ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-[var(--sev-critical-text)] font-semibold">Delete?</span>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  if (!onDeleteComponent || !selectedComponent) return;
                  setIsDeleting(true);
                  try {
                    onDeleteComponent(selectedComponent.id);
                    setConfirmDeleteComp(false);
                  } finally {
                    setIsDeleting(false);
                  }
                }}
                className="px-2 py-0.5 rounded text-[10.5px] font-semibold bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:opacity-90 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteComp(false)}
                className="px-2 py-0.5 rounded text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteComp(true)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)] border border-transparent hover:border-[var(--sev-critical-border)] transition-colors cursor-pointer"
              title="Delete component, connected data flows, and associated threats"
            >
              <Trash2 className="size-3.5" />
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}
