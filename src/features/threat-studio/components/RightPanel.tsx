'use client';

import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Play,
  X,
  Layers,
  ChevronRight,
  Filter,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import {
  TS_BUTTONS,
  TS_SEVERITY_STYLES,
  TS_SURFACES,
  TS_THREAT_STATE_STYLES,
  TS_TYPOGRAPHY,
} from '../constants/theme';

interface RightPanelProps {
  threats: any[];
  dataFlows?: any[];
  selectedComponent: any | null;
  onClearSelectedComponent: () => void;
  onSelectThreatToVerify: (threat: any) => void;
  hasTarget: boolean;
  evidenceRecords?: any[];
}

export function RightPanel({
  threats,
  dataFlows = [],
  selectedComponent,
  onClearSelectedComponent,
  onSelectThreatToVerify,
  hasTarget,
  evidenceRecords = [],
}: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<'register' | 'not_tested'>('register');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const componentEvidence = useMemo(() => {
    if (!selectedComponent || !evidenceRecords || evidenceRecords.length === 0) return [];
    const refs = (selectedComponent.evidence_refs || []) as string[];
    return evidenceRecords.filter((rec: any) => refs.includes(rec.id));
  }, [selectedComponent, evidenceRecords]);

  const compConfidence = useMemo(() => {
    if (!selectedComponent) return 0;
    if (selectedComponent.confidence !== undefined) {
      return Math.round(Number(selectedComponent.confidence) * 100);
    }
    if (selectedComponent.provenance === 'scan_verified') return 95;
    if (selectedComponent.provenance === 'manual' || selectedComponent.provenance === 'user_defined') return 100;
    return 70;
  }, [selectedComponent]);

  const notTestedThreats = threats.filter(
    (t: any) => !['tested_exploitable', 'tested_no_finding', 'mitigated'].includes(t.current_state)
  );
  const mitigatedThreats = threats.filter((t: any) => t.current_state === 'mitigated');

  const baseList = activeTab === 'register' ? threats : notTestedThreats;

  // If a component is selected, filter threats to that component and its connected flows
  const displayedThreats = baseList.filter((t: any) => {
    if (selectedComponent) {
      const isCompMatch = t.component_id === selectedComponent.id;
      const isFlowMatch =
        t.data_flow_id &&
        dataFlows.some(
          (f: any) =>
            f.id === t.data_flow_id &&
            (f.source_component_id === selectedComponent.id ||
              f.target_component_id === selectedComponent.id)
        );
      if (!isCompMatch && !isFlowMatch) return false;
    }
    if (categoryFilter !== 'all') {
      if (categoryFilter === 'Mitigated') {
        return t.current_state === 'mitigated';
      }
      return (t.category || '').toLowerCase() === categoryFilter.toLowerCase();
    }
    return true;
  });

  const categories = [
    'all',
    'Elevation',
    'InfoDisclosure',
    'Tampering',
    'DoS',
    'Spoofing',
    'Repudiation',
    ...(mitigatedThreats.length > 0 ? ['Mitigated'] : []),
  ];

  return (
    <aside className={`${TS_SURFACES.card} flex flex-col h-full overflow-hidden`}>
      {/* Header / Selection banner */}
      {selectedComponent ? (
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
              onClick={onClearSelectedComponent}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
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
              <span className="font-mono text-[10.5px] font-bold text-[var(--text-primary)]">
                {compConfidence}%
              </span>
            </div>

            {/* Confidence Bar */}
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  selectedComponent.provenance === 'scan_verified'
                    ? 'bg-[var(--accent-primary)]'
                    : selectedComponent.provenance === 'manual' || selectedComponent.provenance === 'user_defined'
                      ? 'bg-[var(--status-success)]'
                      : 'bg-[var(--sev-medium)]'
                }`}
                style={{ width: `${compConfidence}%` }}
              />
            </div>

            {/* Provenance Pill */}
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
            </div>

            {/* Linked Scan Evidence Records */}
            {componentEvidence.length > 0 && (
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
        </div>
      ) : (
        <div className="p-3 border-b border-[var(--border-subtle)] space-y-2.5">
          <div className="flex gap-1 rounded-xl bg-[var(--bg-elevated)] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'register'}
              onClick={() => setActiveTab('register')}
              className={`flex-1 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'register'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              STRIDE Register ({threats.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'not_tested'}
              onClick={() => setActiveTab('not_tested')}
              className={`flex-1 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'not_tested'
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Not Tested ({notTestedThreats.length})
            </button>
          </div>

          {/* Quick filter pills with scroll padding */}
          <div className="flex gap-1 overflow-x-auto pb-1 px-0.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat === 'all'
                  ? 'All'
                  : cat === 'Mitigated'
                    ? `Mitigated (${mitigatedThreats.length})`
                    : cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Threats list */}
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

            return (
              <div
                key={t.id}
                className={`${TS_SURFACES.elevated} p-3 space-y-2 transition-all duration-150 hover:border-[var(--border-strong)] border border-[var(--border-subtle)] rounded-xl`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[3px] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
                      {t.category}
                    </span>
                    {t.cwe_id && (
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {t.cwe_id}
                      </span>
                    )}
                    {hasEvidence ? (
                      <span
                        className="inline-flex items-center gap-0.5 font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] font-medium"
                        title="Backed by scan discovery evidence"
                      >
                        <ShieldCheck className="size-2.5" /> Scan Evidence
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
                      onClick={() => onSelectThreatToVerify(t)}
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

                  {isExploitable && (
                    <span className="text-[10px] font-bold text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] px-2 py-0.5 rounded">
                      Finding Confirmed
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
