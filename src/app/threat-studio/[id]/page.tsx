'use client';

import React, { use, useState, useMemo, useCallback } from 'react';
import {
  useThreatModel,
  useUpdateCanvasPositions,
  useVerifyThreat,
} from '@/features/threat-studio/api/useThreatModels';
import { ThreatCanvas } from '@/features/threat-studio/components/ThreatCanvas';
import { StudioHeader } from '@/features/threat-studio/components/StudioHeader';
import { LeftPanel } from '@/features/threat-studio/components/LeftPanel';
import { RightPanel } from '@/features/threat-studio/components/RightPanel';
import { countOpenAssumptions } from '@/features/threat-studio/utils/roleHelpers';
import { SafeConsentModal } from '@/features/threat-studio/components/SafeConsentModal';
import { ExportModal } from '@/features/threat-studio/components/ExportModal';
import { TS_SURFACES, TS_TYPOGRAPHY } from '@/features/threat-studio/constants/theme';
import { Loader2 } from 'lucide-react';

export default function ThreatStudioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, isLoading, isError, error, refetch } = useThreatModel(id);
  const savePositions = useUpdateCanvasPositions(id);
  const verifyThreat = useVerifyThreat(id);

  const [selectedComponent, setSelectedComponent] = useState<any | null>(null);
  const [selectedThreat, setSelectedThreat] = useState<any | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [layoutEpoch, setLayoutEpoch] = useState(0);

  if (isLoading) {
    return (
      <div className={`${TS_SURFACES.pageBg} flex h-screen items-center justify-center p-6`}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-[var(--accent-primary)]" />
          <p className={TS_TYPOGRAPHY.body}>Loading Threat Model Architecture...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className={`${TS_SURFACES.pageBg} flex h-screen items-center justify-center p-6`}>
        <div className={`${TS_SURFACES.card} max-w-md p-6 text-center space-y-3`}>
          <h2 className="text-base font-bold text-[var(--sev-critical-text)]">
            Failed to Load Threat Model
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {error instanceof Error ? error.message : 'The threat model could not be retrieved.'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const model = useMemo(() => data?.model ?? {}, [data?.model]);
  const version = useMemo(() => data?.version ?? {}, [data?.version]);
  const components = useMemo(() => data?.components ?? [], [data?.components]);
  const boundaries = useMemo(() => data?.boundaries ?? [], [data?.boundaries]);
  const dataFlows = useMemo(() => data?.data_flows ?? [], [data?.data_flows]);
  const threats = useMemo(() => data?.threats ?? [], [data?.threats]);
  const assumptions = useMemo(() => data?.assumptions ?? [], [data?.assumptions]);
  const openAssumptionsCount = useMemo(() => countOpenAssumptions(assumptions), [assumptions]);

  const handleSavePositions = useCallback(
    (nodes: { id: string; position: { x: number; y: number } }[]) => {
      savePositions.mutate(nodes);
    },
    [savePositions]
  );

  const handleSelectComponent = useCallback((comp: any | null) => {
    setSelectedComponent(comp);
  }, []);

  return (
    <div className="flex h-screen flex-col bg-[var(--bg-primary)] p-3 gap-3 overflow-hidden select-none">
      {/* 1. Header Toolbar */}
      <StudioHeader
        model={model}
        version={version}
        componentsCount={components.length}
        threatsCount={threats.length}
        onAutoLayout={() => setLayoutEpoch((prev) => prev + 1)}
        onOpenExport={() => setIsExportOpen(true)}
        onRefresh={() => refetch()}
      />

      {openAssumptionsCount > 0 && (
        <div
          role="status"
          className="mb-3 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300"
        >
          <span>{openAssumptionsCount} {openAssumptionsCount === 1 ? "assumption" : "assumptions"} to confirm</span>
        </div>
      )}

      {/* 2. 3-Panel Command Center Layout */}
      <div className="flex flex-1 min-h-0 gap-3">
        {/* Left Panel: Components Tree & Field Locks / Assumptions Register */}
        <div className="w-[300px] shrink-0 h-full hidden md:block">
          <LeftPanel
            modelId={id}
            components={components}
            assumptions={assumptions}
            selectedComponentId={selectedComponent?.id}
            onSelectComponent={(comp) => {
              setSelectedComponent((prev: any) => (prev?.id === comp?.id ? null : comp));
            }}
            onRefresh={() => refetch()}
          />
        </div>

        {/* Center Canvas: Interactive React Flow DFD with Boundaries & Handles */}
        <div className="flex-1 min-w-0 h-full">
          <ThreatCanvas
            components={components}
            boundaries={boundaries}
            dataFlows={dataFlows}
            selectedComponentId={selectedComponent?.id}
            onSelectComponent={handleSelectComponent}
            onSavePositions={handleSavePositions}
            layoutEpoch={layoutEpoch}
          />
        </div>

        {/* Right Panel: STRIDE Register, Not Tested Filter & Node Inspector */}
        <div className="w-[380px] shrink-0 h-full">
          <RightPanel
            threats={threats}
            selectedComponent={selectedComponent}
            onClearSelectedComponent={() => setSelectedComponent(null)}
            onSelectThreatToVerify={(threat) => setSelectedThreat(threat)}
            hasTarget={Boolean(model.target_id)}
          />
        </div>
      </div>

      {/* Safe Consent Verification Modal */}
      <SafeConsentModal
        threat={selectedThreat}
        onClose={() => setSelectedThreat(null)}
        isSubmitting={verifyThreat.isPending}
        onConfirm={async (payload) => {
          await verifyThreat.mutateAsync(payload);
          setSelectedThreat(null);
        }}
      />

      {/* OTM / PDF Export Modal */}
      <ExportModal
        modelId={id}
        modelName={model.name || 'Threat_Model'}
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
      />
    </div>
  );
}
