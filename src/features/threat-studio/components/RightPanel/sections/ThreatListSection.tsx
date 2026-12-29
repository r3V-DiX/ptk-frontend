'use client';

import React from 'react';
import { ShieldCheck, Play } from 'lucide-react';
import {
  TS_BUTTONS,
  TS_SURFACES,
  TS_THREAT_STATE_STYLES,
  TS_TYPOGRAPHY,
} from '../../../constants/theme';

export interface ThreatListSectionProps {
  displayedThreats: any[];
  selectedComponent: any | null;
  selectedThreat: any | null;
  hasTarget: boolean;
  onSelectThreat?: (threat: any | null) => void;
  onSelectThreatToVerify: (threat: any) => void;
}

export function ThreatListSection({
  displayedThreats,
  selectedComponent,
  selectedThreat,
  hasTarget,
  onSelectThreat,
  onSelectThreatToVerify,
}: ThreatListSectionProps) {
  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
      {displayedThreats.length === 0 ? (
        <div className="py-12 text-center text-xs text-[var(--text-muted)]">
          {selectedComponent
            ? 'No STRIDE threats identified for this specific component.'
            : 'No threats match the selected filter.'}
        </div>
      ) : (
        displayedThreats.map((t) => {
          const stateInfo =
            TS_THREAT_STATE_STYLES[t.current_state] || TS_THREAT_STATE_STYLES.hypothesis;
          const isTestedNoFinding = t.current_state === 'tested_no_finding';
          const isExploitable = t.current_state === 'tested_exploitable';
          const isMitigated = t.current_state === 'mitigated';
          const hasEvidence = Array.isArray(t.evidence_refs) && t.evidence_refs.length > 0;
          const isSelected = selectedThreat?.id === t.id;

          return (
            <div
              key={t.id}
              onClick={() => onSelectThreat && onSelectThreat(t)}
              className={`${TS_SURFACES.elevated} p-3 space-y-2 transition-all duration-150 cursor-pointer rounded-xl ${
                isSelected
                  ? 'ring-2 ring-[var(--accent-primary)] border-transparent bg-[var(--accent-subtle)]/15 shadow-sm'
                  : 'border border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                    {t.category}
                  </span>
                  {t.rule_id && (
                    <span className="font-mono text-[9.5px] text-[var(--text-muted)] bg-[var(--bg-elevated)] px-1 py-0.5 rounded border border-[var(--border-subtle)] font-medium">
                      {t.rule_id}
                    </span>
                  )}
                  {t.is_custom && (
                    <span className="font-mono text-[9.5px] font-semibold px-1 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                      Custom
                    </span>
                  )}
                  {t.cwe_id && (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {t.cwe_id}
                    </span>
                  )}
                  {hasEvidence ? (
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono text-[9.5px] px-1.5 py-0.5 rounded border font-medium ${
                        t.freshness_status === 'expired'
                          ? 'bg-[var(--sev-high-subtle)] text-[var(--sev-high)] border-[var(--sev-high-border)]'
                          : t.freshness_status === 'stale'
                            ? 'bg-[var(--sev-medium-subtle)] text-[var(--sev-medium)] border-[var(--sev-medium-border)]'
                            : 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
                      }`}
                      title={
                        t.freshness_status === 'expired'
                          ? `Evidence Expired (${t.evidence_age_days ?? 30}d old)`
                          : t.freshness_status === 'stale'
                            ? `Evidence Stale (${t.evidence_age_days}d old)`
                            : 'Backed by fresh scan discovery evidence'
                      }
                    >
                      <ShieldCheck className="size-2.5" />
                      {t.freshness_status === 'expired'
                        ? `Expired · ${t.evidence_age_days ?? 30}d`
                        : t.freshness_status === 'stale'
                          ? `Stale · ${t.evidence_age_days}d`
                          : 'Scan Evidence'}
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-0.5 font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]"
                      title="Hypothetical threat generated from heuristic topology rules"
                    >
                      Heuristic
                    </span>
                  )}
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${stateInfo.className}`}
                >
                  {stateInfo.label}
                </span>
              </div>

              <div>
                <h4 className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">
                  {t.title}
                </h4>
                <p className="mt-1 text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  {t.description}
                </p>
              </div>

              {isMitigated && (
                <div className="flex items-start gap-1.5 p-2 rounded-lg bg-[var(--status-success-bg)]/30 border border-[var(--status-success-border)] text-[11px] text-[var(--status-success)]">
                  <ShieldCheck className="size-3.5 shrink-0 mt-0.5 text-[var(--status-success)]" />
                  <div className="min-w-0">
                    <span className="font-semibold block text-[10.5px]">Control Mitigated by Assumption</span>
                    <p className="text-[10.5px] text-[var(--text-secondary)] italic leading-relaxed break-words">
                      {t.status_reason || 'Verified by architecture control assumption.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                <div className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
                  <span>Risk:</span>
                  {isMitigated ? (
                    <span className="inline-flex items-center gap-1">
                      <span className="line-through text-[var(--text-muted)] font-mono text-[10.5px]">
                        {t.inherent_risk_score}
                      </span>
                      <span className="font-mono font-bold text-[var(--status-success)] text-[11px]">
                        {t.residual_risk_score ?? 0}
                      </span>
                      <span className="text-[9.5px] uppercase font-semibold text-[var(--status-success)] bg-[var(--status-success-bg)] px-1 rounded">
                        Mitigated
                      </span>
                    </span>
                  ) : (
                    <span className={`${TS_TYPOGRAPHY.monoMetric} font-bold`}>
                      {t.inherent_risk_score}
                    </span>
                  )}
                </div>

                {hasTarget && !isTestedNoFinding && !isExploitable && !isMitigated && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectThreatToVerify(t);
                    }}
                    className={TS_BUTTONS.primary}
                    style={{ height: '28px', padding: '0 10px', fontSize: '11px' }}
                  >
                    <Play className="size-3" />
                    Verify with PTK
                  </button>
                )}

                {isMitigated && (
                  <span className="text-[10px] font-semibold text-[var(--status-success)] flex items-center gap-1">
                    <ShieldCheck className="size-3" />
                    Mitigated
                  </span>
                )}

                {isTestedNoFinding && (
                  <span className="text-[10px] font-semibold text-[var(--status-success)] flex items-center gap-1">
                    Tested: No Finding
                  </span>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
