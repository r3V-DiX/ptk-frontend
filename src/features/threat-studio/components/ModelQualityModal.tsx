'use client';

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Info,
  CheckCircle2,
  HelpCircle,
  Layers,
  ArrowRight,
  ExternalLink,
  Target,
  Server,
  Zap,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { useThreatModelQuality } from '../api/useThreatModels';
import type {
  CoverageGapItem,
  QualityDiagnosticItem,
  ThreatModelQualitySummary,
} from '../types/threatStudio';

interface ModelQualityModalProps {
  modelId: string;
  versionNum?: number;
  isOpen: boolean;
  onClose: () => void;
  onSelectEntity?: (entityType: 'component' | 'data_flow', entityId: string) => void;
  fallbackSummary?: ThreatModelQualitySummary | null;
}

export function ModelQualityModal({
  modelId,
  versionNum,
  isOpen,
  onClose,
  onSelectEntity,
  fallbackSummary,
}: ModelQualityModalProps) {
  const [activeTab, setActiveTab] = useState<'coverage' | 'architecture' | 'evidence'>('coverage');
  const { data: report, isLoading, isError } = useThreatModelQuality(modelId, versionNum);

  if (!isOpen) return null;

  const score = report?.quality_score ?? fallbackSummary?.quality_score ?? 100;
  const coveragePct = report?.coverage?.coverage_percentage ?? fallbackSummary?.coverage_percentage ?? 100;
  const gaps = report?.coverage?.gaps ?? [];
  const diagnostics = report?.diagnostics ?? [];

  const archDiagnostics = diagnostics.filter((d) => d.category === 'architecture_gap');
  const otherDiagnostics = diagnostics.filter((d) => d.category !== 'architecture_gap');

  const getScoreColor = (val: number) => {
    if (val >= 85) return 'text-[var(--status-success)] border-[var(--status-success)]/30 bg-[var(--status-success)]/10';
    if (val >= 70) return 'text-[var(--status-warning)] border-[var(--status-warning)]/30 bg-[var(--status-warning)]/10';
    return 'text-[var(--status-error)] border-[var(--status-error)]/30 bg-[var(--status-error)]/10';
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[var(--sev-high)]/15 text-[var(--sev-high)] border border-[var(--sev-high)]/30">
            High
          </span>
        );
      case 'medium':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[var(--sev-medium)]/15 text-[var(--sev-medium)] border border-[var(--sev-medium)]/30">
            Medium
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[var(--sev-low)]/15 text-[var(--sev-low)] border border-[var(--sev-low)]/30">
            Low
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
            Info
          </span>
        );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quality-modal-title"
      onClick={onClose}
    >
      <div
        className={`${TS_SURFACES.card} w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl shadow-2xl border border-[var(--border-subtle)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-lg flex items-center justify-center bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <span className={TS_TYPOGRAPHY.eyebrow}>Quality & Coverage Engine</span>
              <h2 id="quality-modal-title" className="text-base font-bold text-[var(--text-primary)]">
                Threat Model Quality Assessment
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Health Score Pill */}
            <div
              className={`px-3 py-1 rounded-full border text-xs font-mono font-bold tracking-tight flex items-center gap-1.5 ${getScoreColor(
                score
              )}`}
            >
              <span>Score:</span>
              <span className="text-sm tabular-nums">{score}/100</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Overview Stats Bar */}
        <div className="grid grid-cols-4 gap-2 p-3 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] text-center">
          <div className="p-2 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">Evaluated Coverage</span>
            <span className="text-base font-bold font-mono tabular-nums text-[var(--text-primary)]">
              {coveragePct}%
            </span>
          </div>
          <div className="p-2 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">Coverage Gaps</span>
            <span className="text-base font-bold font-mono tabular-nums text-[var(--status-warning)]">
              {gaps.length}
            </span>
          </div>
          <div className="p-2 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">Architecture Warnings</span>
            <span className="text-base font-bold font-mono tabular-nums text-[var(--text-primary)]">
              {archDiagnostics.length}
            </span>
          </div>
          <div className="p-2 rounded bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">Evidence & Integrity</span>
            <span className="text-base font-bold font-mono tabular-nums text-[var(--text-primary)]">
              {otherDiagnostics.length}
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-4 pt-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <button
            type="button"
            onClick={() => setActiveTab('coverage')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'coverage'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ShieldAlert className="size-3.5" />
            <span>Coverage Gaps ({gaps.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('architecture')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'architecture'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Layers className="size-3.5" />
            <span>Architecture Completeness ({archDiagnostics.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('evidence')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'evidence'
                ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CheckCircle2 className="size-3.5" />
            <span>Integrity & Risk ({otherDiagnostics.length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-3">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-[var(--text-muted)] gap-2">
              <Zap className="size-6 animate-pulse text-[var(--accent-primary)]" />
              <p className="text-xs">Evaluating threat model coverage matrix...</p>
            </div>
          ) : activeTab === 'coverage' ? (
            gaps.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="size-10 text-[var(--status-success)] mb-2" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Full STRIDE Coverage Achieved</h3>
                <p className="text-xs text-[var(--text-muted)] max-w-md mt-1">
                  All modeled architecture components and data flows have been evaluated with either active threat findings or verified safe criteria.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  The following STRIDE categories are relevant to your architecture but could not be conclusively evaluated due to missing flows, route scans, or configuration.
                </p>
                {gaps.map((gap, idx) => (
                  <div
                    key={`${gap.entity_id}_${gap.category}_${idx}`}
                    className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2 hover:border-[var(--accent-primary)]/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20">
                          {gap.category}
                        </span>
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {gap.entity_name}
                        </span>
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                          {gap.entity_type}
                        </span>
                      </div>

                      {onSelectEntity && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEntity(gap.entity_type, gap.entity_id);
                            onClose();
                          }}
                          className="text-[11px] text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <span>Locate</span>
                          <ArrowRight className="size-3" />
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-[var(--text-secondary)]">{gap.reason}</p>

                    <div className="text-[11px] grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 border-t border-[var(--border-subtle)]/60">
                      <div>
                        <span className="font-semibold text-[var(--status-warning)]">Condition: </span>
                        <span className="text-[var(--text-muted)]">{gap.missing_condition}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--status-success)]">Action: </span>
                        <span className="text-[var(--text-muted)]">{gap.resolution_action}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeTab === 'architecture' ? (
            archDiagnostics.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="size-10 text-[var(--status-success)] mb-2" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Architecture Complete</h3>
                <p className="text-xs text-[var(--text-muted)] max-w-md mt-1">
                  No orphaned nodes, missing boundary isolations, or unclassified flows were detected.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {archDiagnostics.map((diag) => (
                  <div
                    key={diag.id}
                    className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2 hover:border-[var(--accent-primary)]/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {getSeverityBadge(diag.severity)}
                        <h4 className="text-xs font-bold text-[var(--text-primary)]">{diag.title}</h4>
                      </div>
                      {diag.affected_entity_id && onSelectEntity && diag.affected_entity_type !== 'threat' && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEntity(
                              diag.affected_entity_type as 'component' | 'data_flow',
                              diag.affected_entity_id!
                            );
                            onClose();
                          }}
                          className="text-[11px] text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <span>Locate</span>
                          <ArrowRight className="size-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{diag.description}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text-secondary)]">Why it matters: </span>
                      {diag.why_it_matters}
                    </p>
                    <div className="text-[11px] pt-1 border-t border-[var(--border-subtle)]/60 text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--status-success)]">Action: </span>
                      {diag.remediation_action}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            otherDiagnostics.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="size-10 text-[var(--status-success)] mb-2" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Integrity & Risk Consistent</h3>
                <p className="text-xs text-[var(--text-muted)] max-w-md mt-1">
                  All evidence references resolve within tenant bounds and threat risk scores are mathematically consistent.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {otherDiagnostics.map((diag) => (
                  <div
                    key={diag.id}
                    className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2 hover:border-[var(--accent-primary)]/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {getSeverityBadge(diag.severity)}
                        <h4 className="text-xs font-bold text-[var(--text-primary)]">{diag.title}</h4>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{diag.description}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text-secondary)]">Why it matters: </span>
                      {diag.why_it_matters}
                    </p>
                    <div className="text-[11px] pt-1 border-t border-[var(--border-subtle)]/60 text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--status-success)]">Action: </span>
                      {diag.remediation_action}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between">
          <span className="text-[11px] text-[var(--text-muted)]">
            Deterministic evaluation against current architecture & STRIDE catalog.
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`${TS_BUTTONS.secondary} text-xs px-3 py-1.5`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
