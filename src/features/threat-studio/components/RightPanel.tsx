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
  FileSearch,
  ArrowRight,
  Info,
  Clock,
  AlertTriangle,
  RefreshCw,
  Route,
  Gem,
  Crosshair,
  Edit3,
  Trash2,
  Plus,
} from 'lucide-react';
import { CreateCustomThreatModal } from './CreateCustomThreatModal';
import { EditComponentModal } from './EditComponentModal';
import {
  TS_BUTTONS,
  TS_SEVERITY_STYLES,
  TS_SURFACES,
  TS_THREAT_STATE_STYLES,
  TS_TYPOGRAPHY,
} from '../constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { canVerify } from '../utils/roleHelpers';

interface RightPanelProps {
  threats: any[];
  dataFlows?: any[];
  components?: any[];
  boundaries?: any[];
  attackPaths?: any[];
  crownJewels?: any[];
  selectedAttackPath?: any | null;
  onSelectAttackPath?: (path: any | null) => void;
  selectedComponent: any | null;
  onClearSelectedComponent: () => void;
  selectedThreat?: any | null;
  onSelectThreat?: (threat: any | null) => void;
  onSelectThreatToVerify: (threat: any) => void;
  hasTarget: boolean;
  evidenceRecords?: any[];
  onRevalidate?: () => void;
  isRevalidating?: boolean;
  onDeleteComponent?: (componentId: string) => void;
  onUpdateComponent?: (componentId: string, payload: any) => Promise<void>;
  onCreateCustomThreat?: (payload: any) => Promise<void>;
  onUpdateThreat?: (threatId: string, payload: any) => Promise<void>;
  onDeleteThreat?: (threatId: string) => Promise<void>;
  isDraft?: boolean;
}

export function RightPanel({
  threats,
  dataFlows = [],
  components = [],
  boundaries = [],
  attackPaths = [],
  crownJewels = [],
  selectedAttackPath,
  onSelectAttackPath,
  selectedComponent,
  onClearSelectedComponent,
  selectedThreat,
  onSelectThreat,
  onSelectThreatToVerify,
  hasTarget,
  evidenceRecords = [],
  onRevalidate,
  isRevalidating = false,
  onDeleteComponent,
  onUpdateComponent,
  onCreateCustomThreat,
  onUpdateThreat,
  onDeleteThreat,
  isDraft = true,
}: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<'register' | 'attack_paths' | 'not_tested'>('register');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCreateThreatModal, setShowCreateThreatModal] = useState(false);
  const [showEditComponentModal, setShowEditComponentModal] = useState(false);
  const [confirmDeleteComp, setConfirmDeleteComp] = useState(false);
  const [confirmDeleteThreat, setConfirmDeleteThreat] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  let orgRole: string | null = null;
  let isPlatformAdmin = false;
  try {
    const auth = useAuth();
    orgRole = auth.orgRole;
    isPlatformAdmin = auth.isPlatformAdmin;
  } catch {
    // Graceful fallback outside AuthProvider
  }
  const allowVerify = canVerify(orgRole, isPlatformAdmin);

  // Match evidence records for the selected component
  const componentEvidence = useMemo(() => {
    if (!selectedComponent || !evidenceRecords || evidenceRecords.length === 0) return [];
    const refs = (selectedComponent.evidence_refs || []) as string[];
    return evidenceRecords.filter((rec: any) => refs.includes(rec.id));
  }, [selectedComponent, evidenceRecords]);

  // Dynamic evidence-weighted confidence for selected component
  const compConfidence = useMemo(() => {
    if (!selectedComponent) return 0;
    if (selectedComponent.effective_confidence !== undefined) {
      return Math.round(Number(selectedComponent.effective_confidence) * 100);
    }
    if (selectedComponent.confidence !== undefined) {
      return Math.round(Number(selectedComponent.confidence) * 100);
    }
    if (selectedComponent.provenance === 'scan_verified') return 95;
    if (selectedComponent.provenance === 'manual' || selectedComponent.provenance === 'user_defined') return 100;
    return 65;
  }, [selectedComponent]);

  const baseConfidence = useMemo(() => {
    if (!selectedComponent) return 0;
    const b = selectedComponent.base_confidence ?? selectedComponent.confidence;
    return b !== undefined ? Math.round(Number(b) * 100) : 80;
  }, [selectedComponent]);

  const compMap = useMemo(() => new Map((components || []).map((c: any) => [c.id, c])), [components]);
  const jewelMap = useMemo(() => new Map((crownJewels || []).map((j: any) => [j.id, j])), [crownJewels]);

  const freshnessStatus = selectedComponent?.freshness_status;
  const evidenceAgeDays = selectedComponent?.evidence_age_days;
  const lastRevalidatedAt = selectedComponent?.last_revalidated_at;
  const isDormant = selectedComponent?.is_dormant;

  // Match evidence records for the selected threat
  const threatEvidence = useMemo(() => {
    if (!selectedThreat || !evidenceRecords || evidenceRecords.length === 0) return [];
    const refs = (selectedThreat.evidence_refs || []) as string[];
    return evidenceRecords.filter((rec: any) => refs.includes(rec.id));
  }, [selectedThreat, evidenceRecords]);

  // Find linked architecture component or data flow for selected threat
  const targetCompOrFlow = useMemo(() => {
    if (!selectedThreat) return null;
    if (selectedThreat.component_id && components.length > 0) {
      const c = components.find((comp: any) => comp.id === selectedThreat.component_id);
      if (c) {
        return {
          type: 'component',
          name: c.name || 'Component',
          componentType: c.component_type || 'process',
          provenance: c.provenance || 'inferred',
          confidence: c.confidence !== undefined ? Math.round(Number(c.confidence) * 100) : 70,
        };
      }
    }
    if (selectedThreat.data_flow_id && dataFlows.length > 0) {
      const f = dataFlows.find((fl: any) => fl.id === selectedThreat.data_flow_id);
      if (f) {
        return {
          type: 'flow',
          name: f.label || `${f.protocol || 'Data'} Flow`,
          componentType: f.protocol || 'flow',
          provenance: f.provenance || 'inferred',
          confidence: f.confidence !== undefined ? Math.round(Number(f.confidence) * 100) : 70,
        };
      }
    }
    return null;
  }, [selectedThreat, components, dataFlows]);

  // Dynamic evidence-weighted confidence for selected threat
  const threatConfidence = useMemo(() => {
    if (!selectedThreat) return 0;
    if (threatEvidence.length > 0) {
      const maxConf = Math.max(...threatEvidence.map((e: any) => Number(e.confidence ?? 0.9)));
      return Math.round(maxConf * 100);
    }
    return 65;
  }, [selectedThreat, threatEvidence]);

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
      if ((t.category || '').toLowerCase() === categoryFilter.toLowerCase()) {
        return true;
      }
      const tc = (t.category || '').toLowerCase().replace(/[^a-z]/g, '');
      const fc = categoryFilter.toLowerCase().replace(/[^a-z]/g, '');
      if (tc === fc) return true;
      if (fc === 'dos' && (tc === 'denialofservice' || tc.includes('dos'))) return true;
      if (fc === 'infodisclosure' && (tc === 'informationdisclosure' || tc.includes('infodisclosure'))) return true;
      if (fc === 'elevation' && (tc === 'elevationofprivilege' || tc.includes('elevation'))) return true;
      return false;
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
      {/* 1. THREAT INSPECTOR (When a Threat is explicitly selected) */}
      {selectedThreat ? (
        <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--accent-subtle)]/25 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className={TS_TYPOGRAPHY.eyebrow}>Threat Finding Inspector</span>
              <h3 className="text-[13px] font-bold text-[var(--text-primary)] leading-snug">
                {selectedThreat.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectThreat && onSelectThreat(null)}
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

            {/* Active Verification Outcome Card (if run previously or in progress) */}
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
                          onSelectThreat?.(null);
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
      ) : selectedComponent ? (
        /* 2. COMPONENT INSPECTOR (When a Component is selected) */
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
                <span className={`font-mono text-[11px] font-bold ${
                  freshnessStatus === 'expired'
                    ? 'text-[var(--sev-high)]'
                    : freshnessStatus === 'stale'
                      ? 'text-[var(--sev-medium)]'
                      : 'text-[var(--text-primary)]'
                }`}>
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

              {/* Freshness Status Pill */}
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
                onClick={() => setShowEditComponentModal(true)}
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
                    className="px-2 py-0.5 rounded text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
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
      ) : (
        /* 3. DEFAULT HEADER (STRIDE Register & Filter Tabs) */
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
              aria-selected={activeTab === 'attack_paths'}
              onClick={() => setActiveTab('attack_paths')}
              className={`flex-1 rounded-[9px] py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'attack_paths'
                  ? 'bg-[var(--sev-critical-subtle)] text-[var(--sev-critical)] font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Attack Paths ({attackPaths.length})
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

          {/* Quick filter pills & Custom Threat trigger */}
          {activeTab !== 'attack_paths' && (
            <div className="flex items-center justify-between gap-1 pt-0.5">
              <div className="flex gap-1 overflow-x-auto pb-1 px-0.5 flex-1">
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
              {isDraft && onCreateCustomThreat && (
                <button
                  type="button"
                  onClick={() => setShowCreateThreatModal(true)}
                  className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white border border-[var(--accent-border)] transition-colors cursor-pointer"
                  title="Add custom user-defined threat"
                >
                  <Plus className="size-3" />
                  Custom
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Panel Content: Attack Paths OR Threats List */}
      {activeTab === 'attack_paths' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {attackPaths.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)]">
              No attack paths detected to Crown Jewels.
            </div>
          ) : (
            attackPaths.map((path: any) => {
              const isSelected = selectedAttackPath?.id === path.id;
              const targetJewel = jewelMap.get(path.crown_jewel_id);
              const targetComp = targetJewel ? compMap.get(targetJewel.component_id) : null;
              const targetName = targetJewel?.label || targetComp?.name || path.crown_jewel_name || 'Target Asset';
              const isBlocked = path.is_blocked;

              return (
                <div
                  key={path.id}
                  onClick={() => onSelectAttackPath?.(isSelected ? null : path)}
                  className={`${TS_SURFACES.elevated} p-3 space-y-2.5 transition-all duration-150 cursor-pointer rounded-xl border ${
                    isSelected
                      ? 'ring-2 ring-[var(--sev-critical)] border-transparent bg-[var(--sev-critical-subtle)]/15 shadow-sm'
                      : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {/* Header: Target Jewel & Block Status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="p-1 rounded-md bg-[var(--sev-critical-subtle)] text-[var(--sev-critical)] border border-[var(--sev-critical-border)] shrink-0">
                        <Gem className="size-3.5" />
                      </span>
                      <span className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                        {targetName}
                      </span>
                      <span className="font-mono text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                        Tier {targetJewel?.sensitivity_tier ?? 5}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                        isBlocked
                          ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]'
                          : 'bg-[var(--sev-critical-subtle)] text-[var(--sev-critical)] border border-[var(--sev-critical-border)]'
                      }`}
                    >
                      {isBlocked ? (
                        <>
                          <ShieldCheck className="size-3" />
                          Blocked
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="size-3" />
                          Open Vector
                        </>
                      )}
                    </span>
                  </div>

                  {/* Metrics: Score, Hops, Choke Points */}
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] font-mono">
                    <span>
                      Cost:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {typeof path.composite_score === 'number' ? path.composite_score.toFixed(2) : path.composite_score}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Hops:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {path.hop_components?.length ?? 0}
                      </strong>
                    </span>
                    <span>•</span>
                    <span>
                      Choke Points:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {path.choke_point_ids?.length ?? 0}
                      </strong>
                    </span>
                  </div>

                  {/* Traversal Hops Breadcrumb */}
                  <div className="p-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-1">
                    <div className="text-[10px] uppercase font-bold tracking-wider text-[var(--text-muted)]">
                      Traversal Route
                    </div>
                    <div className="flex items-center gap-1 flex-wrap text-[11px]">
                      {path.hop_components?.map((hopId: string, idx: number) => {
                        const comp = compMap.get(hopId);
                        const isChoke = path.choke_point_ids?.includes(hopId);
                        const isLast = idx === (path.hop_components?.length ?? 0) - 1;

                        return (
                          <React.Fragment key={hopId}>
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10.5px] ${
                                isLast
                                  ? 'bg-[var(--sev-critical-subtle)] text-[var(--sev-critical)] font-semibold border border-[var(--sev-critical-border)]'
                                  : isChoke
                                    ? 'bg-[var(--sev-high-subtle)] text-[var(--sev-high)] font-semibold border border-[var(--sev-high-border)]'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                              }`}
                              title={isChoke ? 'Choke Point Dominator' : undefined}
                            >
                              {isChoke && <Crosshair className="size-2.5" />}
                              {comp?.name || hopId.slice(0, 8)}
                            </span>
                            {!isLast && (
                              <ArrowRight className="size-3 text-[var(--text-muted)] shrink-0" />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>

                  {/* Correlated Threats */}
                  {path.ordered_threat_ids && path.ordered_threat_ids.length > 0 && (
                    <div className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
                      <AlertTriangle className="size-3 text-[var(--sev-high)]" />
                      <span>
                        {path.ordered_threat_ids.length} active threats correlated along this route
                      </span>
                    </div>
                  )}

                  {/* Action pill */}
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectAttackPath?.(isSelected ? null : path);
                      }}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-md transition-colors ${
                        isSelected
                          ? 'bg-[var(--sev-critical)] text-white'
                          : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      }`}
                    >
                      {isSelected ? 'Clear Canvas Highlight' : 'Highlight on Canvas'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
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
      )}

      {/* Create Custom Threat Modal */}
      {onCreateCustomThreat && (
        <CreateCustomThreatModal
          isOpen={showCreateThreatModal}
          components={(components || []).map((c: any) => ({ id: c.id, name: c.name || c.id }))}
          defaultComponentId={selectedComponent?.id}
          isSubmitting={isDeleting}
          onClose={() => setShowCreateThreatModal(false)}
          onSubmit={async (payload) => {
            await onCreateCustomThreat(payload);
          }}
        />
      )}

      {/* Edit Component Modal */}
      {onUpdateComponent && (
        <EditComponentModal
          isOpen={showEditComponentModal}
          component={selectedComponent}
          boundaries={boundaries}
          isSubmitting={isDeleting}
          onClose={() => setShowEditComponentModal(false)}
          onSubmit={async (payload) => {
            if (!selectedComponent) return;
            await onUpdateComponent(selectedComponent.id, payload);
          }}
        />
      )}
    </aside>
  );
}
