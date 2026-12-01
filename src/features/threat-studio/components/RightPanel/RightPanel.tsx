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
import { CreateCustomThreatModal } from '../CreateCustomThreatModal';
import { EditComponentModal } from '../EditComponentModal';
import { RiskAcceptanceModal } from '../RiskAcceptanceModal';
import { ThreatInspector } from './inspectors/ThreatInspector';
import { ComponentInspector } from './inspectors/ComponentInspector';
import { DataFlowInspector } from './inspectors/DataFlowInspector';
import { AttackPathsSection } from './sections/AttackPathsSection';
import { ThreatListSection } from './sections/ThreatListSection';
import { VerificationTelemetryCard } from './components/VerificationTelemetryCard';
import {
  TS_BUTTONS,
  TS_SEVERITY_STYLES,
  TS_SURFACES,
  TS_THREAT_STATE_STYLES,
  TS_TYPOGRAPHY,
} from '../../constants/theme';
import { useAuth } from '@/contexts/auth-context';
import { canVerify } from '../../utils/roleHelpers';

import type { RightPanelProps } from './types';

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
  selectedFlow,
  onClearSelectedFlow,
  onEditFlow,
  onSelectThreatToVerify,
  hasTarget,
  evidenceRecords = [],
  onRevalidate,
  isRevalidating = false,
  onDeleteComponent,
  onUpdateComponent,
  onCreateCustomThreat,
  modelId,
  onUpdateThreat,
  onDeleteThreat,
  isDraft = true,
}: RightPanelProps) {
  const [activeTab, setActiveTab] = useState<'register' | 'attack_paths' | 'not_tested'>('register');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCreateThreatModal, setShowCreateThreatModal] = useState(false);
  const [showEditComponentModal, setShowEditComponentModal] = useState(false);
  const [showRiskAcceptModal, setShowRiskAcceptModal] = useState(false);
  const [isDeleting] = useState(false);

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
        <ThreatInspector
          selectedThreat={selectedThreat}
          targetCompOrFlow={targetCompOrFlow}
          threatEvidence={threatEvidence}
          threatConfidence={threatConfidence}
          hasTarget={hasTarget}
          allowVerify={allowVerify}
          isDraft={isDraft}
          modelId={modelId}
          onClose={() => onSelectThreat && onSelectThreat(null)}
          onSelectThreatToVerify={onSelectThreatToVerify}
          onOpenRiskAccept={() => setShowRiskAcceptModal(true)}
          onUpdateThreat={onUpdateThreat}
          onDeleteThreat={onDeleteThreat}
        />
      ) : selectedComponent ? (
        /* 2. COMPONENT INSPECTOR (When a Component is selected) */
        <ComponentInspector
          selectedComponent={selectedComponent}
          compConfidence={compConfidence}
          baseConfidence={baseConfidence}
          freshnessStatus={freshnessStatus}
          evidenceAgeDays={evidenceAgeDays}
          lastRevalidatedAt={lastRevalidatedAt}
          isDormant={isDormant}
          componentEvidence={componentEvidence}
          hasTarget={hasTarget}
          isDraft={isDraft}
          isRevalidating={isRevalidating}
          onRevalidate={onRevalidate}
          onClose={onClearSelectedComponent}
          onEditComponent={() => setShowEditComponentModal(true)}
          onDeleteComponent={onDeleteComponent}
        />
      ) : selectedFlow ? (
        /* 3. DATA FLOW INSPECTOR (When a Data Flow is selected) */
        <DataFlowInspector
          selectedFlow={selectedFlow}
          components={components}
          boundaries={boundaries}
          linkedThreatsCount={threats.filter((t: any) => t.data_flow_id === selectedFlow.id).length}
          isDraft={isDraft}
          onClose={() => onClearSelectedFlow?.()}
          onEditFlow={onEditFlow}
        />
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
        <AttackPathsSection
          attackPaths={attackPaths}
          selectedAttackPath={selectedAttackPath}
          onSelectAttackPath={onSelectAttackPath}
        />
      ) : (
        <ThreatListSection
          displayedThreats={displayedThreats}
          selectedComponent={selectedComponent}
          selectedThreat={selectedThreat}
          hasTarget={hasTarget}
          onSelectThreat={onSelectThreat}
          onSelectThreatToVerify={onSelectThreatToVerify}
        />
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

      {onUpdateThreat && selectedThreat && (
        <RiskAcceptanceModal
          isOpen={showRiskAcceptModal}
          threatTitle={selectedThreat.title}
          isSubmitting={isDeleting}
          onClose={() => setShowRiskAcceptModal(false)}
          onConfirm={async ({ risk_owner, acceptance_expires_at, reason }) => {
            await onUpdateThreat(selectedThreat.id, {
              current_state: 'accepted_risk',
              reason: `${reason} (Owner: ${risk_owner})`,
              expires_at: acceptance_expires_at,
            });
          }}
        />
      )}
    </aside>
  );
}
