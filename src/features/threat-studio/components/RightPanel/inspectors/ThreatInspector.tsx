'use client';

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Info,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ThreatHistoryTimeline } from '../../ThreatHistoryTimeline';
import { VerificationTelemetryCard } from '../components/VerificationTelemetryCard';
import {
  TS_BUTTONS,
  TS_THREAT_STATE_STYLES,
  TS_TYPOGRAPHY,
} from '../../../constants/theme';

export interface ThreatInspectorProps {
  selectedThreat: any;
  targetCompOrFlow: { name: string; componentType: string; provenance: string } | null;
  threatEvidence: any[];
  threatConfidence: number;
  hasTarget: boolean;
  allowVerify: boolean;
  isDraft: boolean;
  modelId?: string;
  onClose: () => void;
  onSelectThreatToVerify: (threat: any) => void;
  onOpenRiskAccept: () => void;
  onUpdateThreat?: (threatId: string, payload: any) => Promise<void>;
  onDeleteThreat?: (threatId: string, payload?: any) => Promise<void>;
}

export function ThreatInspector({
  selectedThreat,
  targetCompOrFlow,
  threatEvidence,
  threatConfidence,
  hasTarget,
  allowVerify,
  isDraft,
  modelId,
  onClose,
  onSelectThreatToVerify,
  onOpenRiskAccept,
  onUpdateThreat,
  onDeleteThreat,
}: ThreatInspectorProps) {
  const [confirmDeleteThreat, setConfirmDeleteThreat] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--accent-subtle)]/25 space-y-2.5 overflow-y-auto">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className={TS_TYPOGRAPHY.eyebrow}>Threat Finding Inspector</span>
          <h3 className="text-[13px] font-bold text-[var(--text-primary)] leading-snug">
            {selectedThreat.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer shrink-0"
          title="Close threat inspector"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Badges line: Category, CWE, State, Risk */}
      <div className="flex items-center gap-1.5 flex-wrap text-[10.5px]">
        <span className="font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
          {selectedThreat.category}
        </span>
        {selectedThreat.cwe_id && (
          <span className="font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
            {selectedThreat.cwe_id}
          </span>
        )}
        {selectedThreat.rule_id && (
          <span className="font-mono text-[var(--accent-primary-text)] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--accent-border)] font-semibold">
            {selectedThreat.rule_id}
          </span>
        )}
        {selectedThreat.is_custom && (
          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
            Custom
          </span>
        )}
        <span
          className={`rounded-full px-2 py-0.5 font-semibold ${
            TS_THREAT_STATE_STYLES[selectedThreat.current_state]?.className ||
            TS_THREAT_STATE_STYLES.hypothesis.className
          }`}
        >
          {TS_THREAT_STATE_STYLES[selectedThreat.current_state]?.label || 'Hypothesis'}
        </span>
        <span className="font-mono font-bold text-[var(--text-primary)] ml-auto">
          Risk: {selectedThreat.inherent_risk_score}
        </span>
      </div>

      <p className="text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
        {selectedThreat.description}
      </p>

      {selectedThreat.mitigation && (
        <div className="p-2.5 rounded-lg bg-[var(--status-success-bg)]/20 border border-[var(--status-success-border)] space-y-1 text-[11px]">
          <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--status-success)] flex items-center gap-1">
            <ShieldCheck className="size-3 text-[var(--status-success)]" /> Recommended Mitigation
          </span>
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {selectedThreat.mitigation}
          </p>
        </div>
      )}

      {/* Architecture Target Context */}
      {targetCompOrFlow && (
        <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1 text-[11px]">
          <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
            Target Architecture Element
          </span>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--text-primary)] truncate max-w-[200px]" title={targetCompOrFlow.name}>
              {targetCompOrFlow.name}
            </span>
            <span className="text-[10px] font-mono text-[var(--accent-primary-text)] capitalize">
              {targetCompOrFlow.componentType} · {targetCompOrFlow.provenance}
            </span>
          </div>
        </div>
      )}

      {/* Evidence Provenance Card */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            Threat Evidence Provenance
          </span>
          <span className="font-mono text-[10.5px] font-bold text-[var(--text-primary)]">
            {threatConfidence}% Confidence
          </span>
        </div>

        {/* Confidence Bar */}
        <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              threatEvidence.length > 0 ? 'bg-[var(--accent-primary)]' : 'bg-[var(--sev-medium)]'
            }`}
            style={{ width: `${threatConfidence}%` }}
          />
        </div>

        {/* Status explanation */}
        {threatEvidence.length > 0 ? (
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
              <CheckCircle2 className="size-3" /> Backed by Scan Evidence ({threatEvidence.length})
            </span>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {threatEvidence.map((ev: any) => (
                <div
                  key={ev.id}
                  className="p-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10.5px] space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {ev.source_tool} · {ev.evidence_type}
                    </span>
                    <span className="text-[9.5px] font-mono text-[var(--accent-primary-text)] font-bold">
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
                  {ev.raw_evidence?.routes && Array.isArray(ev.raw_evidence.routes) && (
                    <div className="text-[9.5px] font-mono text-[var(--text-secondary)] truncate">
                      Routes: {ev.raw_evidence.routes.slice(0, 2).join(', ')}
                      {ev.raw_evidence.routes.length > 2 && ` (+${ev.raw_evidence.routes.length - 2} more)`}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10.5px] text-[var(--text-muted)] space-y-1">
            <div className="flex items-center gap-1 font-semibold text-[var(--sev-medium-text)]">
              <Info className="size-3" /> Heuristic Hypothesis
            </div>
            <p className="leading-relaxed">
              Generated from architecture topology rules. No active scan findings or endpoint observations directly confirmed this condition yet.
            </p>
          </div>
        )}

        {/* Active Verification Outcome Card */}
        {selectedThreat.latest_verification && (
          <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1">
                <ShieldCheck className="size-3 text-[var(--accent-primary-text)]" /> Active Verification
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9.5px] font-semibold font-mono ${
                  TS_THREAT_STATE_STYLES[selectedThreat.latest_verification.result]?.className ||
                  'text-[var(--text-secondary)] bg-[var(--bg-elevated)]'
                }`}
              >
                {TS_THREAT_STATE_STYLES[selectedThreat.latest_verification.result]?.label ||
                  selectedThreat.latest_verification.result}
              </span>
            </div>
            <div className="font-mono text-[10.5px] text-[var(--text-primary)]">
              Module: <span className="text-[var(--accent-primary-text)] font-semibold">{selectedThreat.latest_verification.module}</span>
            </div>
            {selectedThreat.latest_verification.module === 'rate_limit' && (
              <div className="text-[10px] text-[var(--text-secondary)] font-mono">
                Mode: <span className="text-[var(--text-primary)] font-semibold">15-Request Burst Throttling Test</span>
              </div>
            )}
            {selectedThreat.latest_verification.linked_finding_id && (
              <div className="text-[10px] text-[var(--sev-critical-text)] font-mono flex items-center gap-1">
                <span>Finding Logged:</span>
                <span className="font-semibold underline">{selectedThreat.latest_verification.linked_finding_id}</span>
              </div>
            )}
            {selectedThreat.status_reason && (
              <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed italic border-t border-[var(--border-subtle)]/50 pt-1">
                {selectedThreat.status_reason}
              </p>
            )}
            {selectedThreat.latest_verification.not_covered &&
              selectedThreat.latest_verification.not_covered.length > 0 && (
                <div className="border-t border-[var(--border-subtle)]/50 pt-1 text-[10px] space-y-1">
                  <span className="font-semibold text-[var(--text-muted)] uppercase tracking-wider text-[9px] block">
                    Scope Exclusions &amp; Safety Guards:
                  </span>
                  {selectedThreat.latest_verification.not_covered.map((nc: string, idx: number) => (
                    <div key={idx} className="text-[var(--sev-medium-text)] flex items-start gap-1">
                      <span className="text-[var(--text-muted)]">•</span>
                      <span>{nc}</span>
                    </div>
                  ))}
                </div>
              )}
            {selectedThreat.latest_verification.result === 'inconclusive' && (
              <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 text-[10px] text-[var(--text-secondary)]">
                <strong className="font-semibold text-[var(--text-primary)]">Tip:</strong> If endpoints were skipped due to <code className="font-mono text-[var(--accent-primary-text)]">safe_read</code> restriction, re-run verification using <strong className="text-[var(--text-primary)]">Active Non-Destructive Probes</strong>.
              </div>
            )}
          </div>
        )}

        {/* Verify CTA */}
        {(() => {
          const isVerifying =
            ['queued', 'running'].includes(selectedThreat.current_state) ||
            ['queued', 'running'].includes(selectedThreat.latest_verification?.result);

          const isTestedOrMitigated = [
            'tested_exploitable',
            'tested_no_finding',
            'mitigated',
          ].includes(selectedThreat.current_state);

          if (isVerifying) {
            return (
              <div className="pt-2">
                <button
                  type="button"
                  disabled
                  className={`${TS_BUTTONS.secondary} w-full opacity-80 cursor-wait flex items-center justify-center gap-1.5`}
                  style={{ height: '30px', fontSize: '11.5px' }}
                >
                  <RefreshCw className="size-3 animate-spin text-[var(--accent-primary)]" />
                  Verification in progress...
                </button>
                <p className="mt-1 text-center text-[10.5px] text-[var(--text-muted)]">
                  Active probe queued or running against target
                </p>
              </div>
            );
          }

          if (!hasTarget) {
            return (
              <div className="pt-2">
                <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10.5px] text-[var(--text-muted)] flex items-center gap-1.5">
                  <Info className="size-3.5 shrink-0 text-[var(--accent-primary-text)]" />
                  <span>Link a Target in the header to run active verification.</span>
                </div>
              </div>
            );
          }

          if (isTestedOrMitigated) {
            return null;
          }

          return (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onSelectThreatToVerify(selectedThreat)}
                disabled={!allowVerify}
                title={!allowVerify ? 'Admin or Owner privileges required to run pentest verification' : undefined}
                className={`${TS_BUTTONS.primary} w-full`}
                style={{ height: '30px', fontSize: '11.5px' }}
              >
                <Play className="size-3" />
                Verify with PTK
              </button>
              {!allowVerify && (
                <p className="mt-1 text-center text-[10.5px] text-[var(--text-muted)]">
                  Admin or Owner role required to run verification
                </p>
              )}
            </div>
          );
        })()}

        {/* Verification Telemetry */}
        {selectedThreat.latest_verification_run && (
          <VerificationTelemetryCard modelId={modelId} run={selectedThreat.latest_verification_run} />
        )}

        {/* Risk Acceptance & Retest Due */}
        {selectedThreat.current_state === 'retest_due' && (
          <div className="rounded-lg border border-[var(--sev-medium-border)] bg-[var(--sev-medium-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--sev-medium-text)]">
            Acceptance expired — retest or renewal due.
          </div>
        )}
        {isDraft && onUpdateThreat && (
          <button
            type="button"
            onClick={onOpenRiskAccept}
            className={`${TS_BUTTONS.secondary} w-full`}
            style={{ height: '28px', fontSize: '11px' }}
          >
            Accept Risk
          </button>
        )}

        {/* Status History Timeline */}
        {modelId && <ThreatHistoryTimeline modelId={modelId} threatId={selectedThreat.id} />}

        {/* Custom Threat Delete Action */}
        {isDraft && (selectedThreat.is_custom || selectedThreat.source === 'user_defined') && (
          <div className="pt-2 border-t border-[var(--border-subtle)]/50 flex items-center justify-between">
            <span className="text-[10px] font-mono text-[var(--text-muted)]">Custom Analyst Threat</span>
            {confirmDeleteThreat ? (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[var(--sev-critical-text)] font-semibold">Delete?</span>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={async () => {
                    if (!onDeleteThreat || !selectedThreat) return;
                    setIsDeleting(true);
                    try {
                      await onDeleteThreat(selectedThreat.id);
                      setConfirmDeleteThreat(false);
                      onClose();
                    } finally {
                      setIsDeleting(false);
                    }
                  }}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:opacity-90 cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteThreat(false)}
                  className="px-2 py-0.5 rounded text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteThreat(true)}
                className="flex items-center gap-1 text-[11px] text-[var(--sev-critical-text)] hover:underline cursor-pointer"
              >
                <Trash2 className="size-3" />
                Delete Threat
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
