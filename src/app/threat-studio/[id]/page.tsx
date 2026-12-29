'use client';

import React, { use, useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  useThreatModel,
  useCreateComponent,
  useDeleteComponent,
  useUpdateComponent,
  useCreateCustomThreat,
  useUpdateThreat,
  useDeleteThreat,
  useUpdateCanvasPositions,
  useVerifyThreat,
  useCreateDataFlow,
  useUpdateDataFlow,
  useDeleteDataFlow,
  useCreateBoundary,
  useRevalidateThreatModel,
} from '@/features/threat-studio/api/useThreatModels';
import {
  ThreatCanvas,
  type CanvasBoundary,
  type CanvasComponent,
  type CanvasDataFlow,
} from '@/features/threat-studio/components/ThreatCanvas';
import { StudioHeader } from '@/features/threat-studio/components/StudioHeader';
import { LeftPanel } from '@/features/threat-studio/components/LeftPanel';
import { RightPanel } from '@/features/threat-studio/components/RightPanel';
import { countOpenAssumptions } from '@/features/threat-studio/utils/roleHelpers';
const SafeConsentModal = dynamic(
  () => import('@/features/threat-studio/components/SafeConsentModal').then((m) => m.SafeConsentModal),
  { ssr: false }
);
const ExportModal = dynamic(
  () => import('@/features/threat-studio/components/ExportModal').then((m) => m.ExportModal),
  { ssr: false }
);
const ModelQualityModal = dynamic(
  () => import('@/features/threat-studio/components/ModelQualityModal').then((m) => m.ModelQualityModal),
  { ssr: false }
);
const CreateFlowModal = dynamic(
  () => import('@/features/threat-studio/components/CreateFlowModal').then((m) => m.CreateFlowModal),
  { ssr: false }
);
const EditFlowModal = dynamic(
  () => import('@/features/threat-studio/components/EditFlowModal').then((m) => m.EditFlowModal),
  { ssr: false }
);
const CreateBoundaryModal = dynamic(
  () => import('@/features/threat-studio/components/CreateBoundaryModal').then((m) => m.CreateBoundaryModal),
  { ssr: false }
);
const CreateCustomThreatModal = dynamic(
  () => import('@/features/threat-studio/components/CreateCustomThreatModal').then((m) => m.CreateCustomThreatModal),
  { ssr: false }
);
const EditComponentModal = dynamic(
  () => import('@/features/threat-studio/components/EditComponentModal').then((m) => m.EditComponentModal),
  { ssr: false }
);
import { TS_SURFACES, TS_TYPOGRAPHY } from '@/features/threat-studio/constants/theme';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { Loader2, HelpCircle, ArrowRight, X } from 'lucide-react';

interface ThreatItem {
  id: string;
  title: string;
  cwe_id?: string;
  [key: string]: unknown;
}


export default function ThreatStudioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, isLoading, isError, error, refetch } = useThreatModel(id);
  const savePositions = useUpdateCanvasPositions(id);
  const createComponentMut = useCreateComponent(id);
  const deleteComponentMut = useDeleteComponent(id);
  const updateComponentMut = useUpdateComponent(id);
  const createDataFlowMut = useCreateDataFlow(id);
  const updateDataFlowMut = useUpdateDataFlow(id);
  const deleteDataFlowMut = useDeleteDataFlow(id);
  const createBoundaryMut = useCreateBoundary(id);
  const createCustomThreatMut = useCreateCustomThreat(id);
  const updateThreatMut = useUpdateThreat(id);
  const deleteThreatMut = useDeleteThreat(id);
  const verifyThreat = useVerifyThreat(id);
  const revalidateMut = useRevalidateThreatModel(id);

  const [selectedComponent, setSelectedComponent] = useState<CanvasComponent | null>(null);
  const [selectedThreat, setSelectedThreat] = useState<ThreatItem | null>(null);
  const [selectedAttackPath, setSelectedAttackPath] = useState<any | null>(null);
  const [selectedFlow, setSelectedFlow] = useState<CanvasDataFlow | null>(null);

  const handleDeleteComponent = useCallback(
    (componentId: string) => {
      deleteComponentMut.mutate(componentId, {
        onSuccess: () => {
          if (selectedComponent?.id === componentId) {
            setSelectedComponent(null);
          }
          if (selectedThreat?.component_id === componentId) {
            setSelectedThreat(null);
          }
          if (selectedAttackPath?.hop_components?.includes(componentId)) {
            setSelectedAttackPath(null);
          }
        },
      });
    },
    [deleteComponentMut, selectedComponent, selectedThreat, selectedAttackPath]
  );
  const [connectingNodes, setConnectingNodes] = useState<{
    sourceId: string;
    targetId: string;
    sourceName: string;
    targetName: string;
  } | null>(null);
  const [leftPanelTab, setLeftPanelTab] = useState<'components' | 'assumptions'>('components');
  const [isMobilePanelOpen, setIsMobilePanelOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isQualityOpen, setIsQualityOpen] = useState(false);
  const [layoutEpoch, setLayoutEpoch] = useState(0);
  const [canvasCustomThreatComp, setCanvasCustomThreatComp] = useState<CanvasComponent | null>(null);
  const [canvasEditComp, setCanvasEditComp] = useState<CanvasComponent | null>(null);
  const [editingFlow, setEditingFlow] = useState<CanvasDataFlow | null>(null);
  const [isAddBoundaryOpen, setIsAddBoundaryOpen] = useState(false);

  const model = useMemo(() => data?.model ?? {}, [data?.model]);
  const version = useMemo(() => data?.version ?? {}, [data?.version]);
  const components: CanvasComponent[] = useMemo(() => (data?.components ?? []) as CanvasComponent[], [data?.components]);
  const boundaries: CanvasBoundary[] = useMemo(() => (data?.boundaries ?? []) as CanvasBoundary[], [data?.boundaries]);
  const dataFlows: CanvasDataFlow[] = useMemo(() => (data?.data_flows ?? []) as CanvasDataFlow[], [data?.data_flows]);
  const threats = useMemo(() => data?.threats ?? [], [data?.threats]);
  const crownJewels = useMemo(() => data?.crown_jewels ?? [], [data?.crown_jewels]);
  const attackPaths = useMemo(() => data?.attack_paths ?? [], [data?.attack_paths]);
  const assumptions = useMemo(() => data?.assumptions ?? [], [data?.assumptions]);
  const openAssumptionsCount = useMemo(() => countOpenAssumptions(assumptions), [assumptions]);
  const qualitySummary = useMemo(() => data?.quality_summary ?? null, [data?.quality_summary]);

  const handleSavePositions = useCallback(
    (nodes: { id: string; position: { x: number; y: number } }[]) => {
      savePositions.mutate(nodes);
    },
    [savePositions]
  );

  const handleSelectComponent = useCallback((comp: CanvasComponent | null) => {
    setSelectedComponent(comp);
    if (comp) {
      setSelectedThreat(null);
      setSelectedFlow(null);
    }
  }, []);

  const handleSelectFlow = useCallback((flow: CanvasDataFlow | null) => {
    setSelectedFlow(flow);
    if (flow) {
      setSelectedComponent(null);
      setSelectedThreat(null);
      setSelectedAttackPath(null);
    }
  }, []);

  const handleConnectFlow = useCallback(
    ({ source, target }: { source: string; target: string }) => {
      const sourceComp = components.find((c) => c.id === source);
      const targetComp = components.find((c) => c.id === target);
      const sourceName = typeof sourceComp?.name === 'string'
        ? sourceComp.name
        : typeof sourceComp?.label === 'string'
          ? (sourceComp.label as string)
          : 'Source Component';
      const targetName = typeof targetComp?.name === 'string'
        ? targetComp.name
        : typeof targetComp?.label === 'string'
          ? (targetComp.label as string)
          : 'Target Component';

      setConnectingNodes({
        sourceId: source,
        targetId: target,
        sourceName,
        targetName,
      });
    },
    [components]
  );

  const handleQuickAddComponent = useCallback(
    (type: 'process' | 'datastore' | 'gateway' | 'external_entity' = 'process') => {
      const typeLabelMap: Record<string, string> = {
        process: 'Application Service',
        datastore: 'Primary Database',
        gateway: 'API Gateway',
        external_entity: 'External Client',
      };
      createComponentMut.mutate({
        name: typeLabelMap[type] || 'New Component',
        component_type: type,
        position: { x: 260, y: 180 },
      });
    },
    [createComponentMut]
  );

  if (isLoading) {
    return (
      <SkeletonContainer label="Loading Threat Model Architecture" className="flex h-screen flex-col bg-[var(--bg-primary)] p-3 gap-3 overflow-hidden">
        <div className={`${TS_SURFACES.card} px-4 py-3 flex items-center justify-between gap-4 shrink-0`}>
          <div className="flex items-center gap-3">
            <Skeleton width={32} height={32} radius={8} />
            <div className="space-y-1.5">
              <Skeleton width={190} height={16} />
              <Skeleton width={130} height={11} />
            </div>
          </div>
          <div className="flex gap-2">
            {[88, 96, 84].map((w, i) => <Skeleton key={i} width={w} height={32} radius={8} />)}
          </div>
        </div>
        <div className="flex flex-1 min-h-0 gap-3">
          <div className={`${TS_SURFACES.card} w-[300px] shrink-0 h-full hidden md:flex flex-col p-3 gap-3`}>
            <div className="flex gap-2">
              <Skeleton width="50%" height={28} radius={6} />
              <Skeleton width="50%" height={28} radius={6} />
            </div>
            {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} width="100%" height={40} radius={8} />)}
          </div>
          <div className={`${TS_SURFACES.card} flex-1 min-w-0 h-full p-6 flex items-center justify-center`}>
            <div className="grid grid-cols-2 gap-6 w-full max-w-md">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={76} radius={12} />)}
            </div>
          </div>
          <div className={`${TS_SURFACES.card} w-[320px] shrink-0 h-full hidden lg:flex flex-col p-4 gap-3`}>
            <Skeleton width={140} height={16} />
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={64} radius={10} />)}
          </div>
        </div>
      </SkeletonContainer>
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
        onRevalidate={() => revalidateMut.mutate()}
        isRevalidating={revalidateMut.isPending}
        freshnessSummary={data?.freshness_summary}
        qualitySummary={qualitySummary}
        onOpenQuality={() => setIsQualityOpen(true)}
      />

      {openAssumptionsCount > 0 && (
        <button
          type="button"
          onClick={() => {
            setLeftPanelTab('assumptions');
            setIsMobilePanelOpen(true);
          }}
          aria-label={`View ${openAssumptionsCount} unconfirmed assumptions in left panel`}
          className="mb-1 flex w-full items-center justify-between rounded-xl border border-[var(--warning-border)] bg-[var(--warning-dim)] px-4 py-2.5 text-xs text-[var(--warning-text)] transition-all hover:bg-[var(--warning-border)]/20 hover:border-[var(--warning)] cursor-pointer group shadow-2xs shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <HelpCircle className="size-4 text-[var(--warning)] shrink-0" />
            <span className="font-medium truncate">
              <strong className="font-bold">{openAssumptionsCount}</strong>{' '}
              {openAssumptionsCount === 1 ? 'assumption requires' : 'assumptions require'} confirmation
            </span>
            <span className="hidden sm:inline text-[11px] opacity-80 truncate">
              — review inferred trust boundaries and encryption settings
            </span>
          </div>

          <div className="flex items-center gap-1.5 font-semibold text-[11px] text-[var(--warning)] group-hover:translate-x-0.5 transition-transform shrink-0">
            <span>Review in Panel</span>
            <ArrowRight className="size-3.5" />
          </div>
        </button>
      )}

      {/* Mobile Left Panel Drawer */}
      {isMobilePanelOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden bg-[var(--bg-overlay)] backdrop-blur-xs">
          <div className="relative w-[320px] max-w-[85vw] h-full bg-[var(--bg-card)] border-r border-[var(--border-subtle)] p-3 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-subtle)]">
              <span className={TS_TYPOGRAPHY.cardHeader}>Architecture Navigator</span>
              <button
                type="button"
                onClick={() => setIsMobilePanelOpen(false)}
                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close navigator panel"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <LeftPanel
                modelId={id}
                components={components}
                boundaries={boundaries}
                assumptions={assumptions}
                selectedComponentId={selectedComponent?.id}
                activeTab={leftPanelTab}
                onTabChange={setLeftPanelTab}
                isDraft={Boolean(version?.is_draft ?? true)}
                onSelectComponent={(comp) => {
                  setSelectedComponent(comp);
                  setIsMobilePanelOpen(false);
                }}
                onRefresh={() => refetch()}
                onQuickAddComponent={(type) => {
                  handleQuickAddComponent(type);
                  setIsMobilePanelOpen(false);
                }}
                isCreatingComponent={createComponentMut.isPending}
              />
            </div>
          </div>
          <div className="flex-1" onClick={() => setIsMobilePanelOpen(false)} />
        </div>
      )}

      {/* 2. 3-Panel Command Center Layout */}
      <div className="flex flex-1 min-h-0 gap-3">
        {/* Left Panel: Components Tree & Field Locks / Assumptions Register */}
        <div className="w-[300px] shrink-0 h-full hidden md:block">
          <LeftPanel
            modelId={id}
            components={components}
            boundaries={boundaries}
            assumptions={assumptions}
            selectedComponentId={selectedComponent?.id}
            activeTab={leftPanelTab}
            onTabChange={setLeftPanelTab}
            isDraft={Boolean(version?.is_draft ?? true)}
            onSelectComponent={(comp) => {
              setSelectedComponent((prev) => (prev?.id === comp?.id ? null : comp));
            }}
            onRefresh={() => refetch()}
            onQuickAddComponent={handleQuickAddComponent}
            isCreatingComponent={createComponentMut.isPending}
          />
        </div>

        {/* Center Canvas: Interactive React Flow DFD with Boundaries & Handles */}
        <div className="flex-1 min-w-0 h-full">
          <ThreatCanvas
            components={components}
            boundaries={boundaries}
            dataFlows={dataFlows}
            crownJewels={crownJewels}
            selectedAttackPath={selectedAttackPath}
            onClearAttackPath={() => setSelectedAttackPath(null)}
            selectedComponentId={selectedComponent?.id}
            selectedFlowId={selectedFlow?.id}
            onSelectComponent={handleSelectComponent}
            onSavePositions={handleSavePositions}
            onCreateComponent={(payload) => createComponentMut.mutate(payload)}
            onDeleteComponent={handleDeleteComponent}
            onDeleteFlow={(flowId) => deleteDataFlowMut.mutate(flowId)}
            onConnectFlow={handleConnectFlow}
            onAddThreat={(comp) => setCanvasCustomThreatComp(comp)}
            onEditComponent={(comp) => setCanvasEditComp(comp)}
            onEditFlow={(flow) => setEditingFlow(flow)}
            onSelectFlow={handleSelectFlow}
            onAddBoundary={() => setIsAddBoundaryOpen(true)}
            isCreatingComponent={createComponentMut.isPending}
            isDraft={Boolean(version?.is_draft ?? true)}
            layoutEpoch={layoutEpoch}
          />
        </div>

        {/* Right Panel: STRIDE Register, Attack Paths & Node Inspector */}
        <div className="w-[380px] shrink-0 h-full">
          <RightPanel
            modelId={id}
            threats={threats}
            dataFlows={dataFlows}
            components={components}
            attackPaths={attackPaths}
            crownJewels={crownJewels}
            selectedAttackPath={selectedAttackPath}
            onSelectAttackPath={(path) => {
              setSelectedAttackPath(path);
              if (path) {
                setSelectedComponent(null);
                setSelectedThreat(null);
                setSelectedFlow(null);
              }
            }}
            selectedComponent={selectedComponent}
            onClearSelectedComponent={() => setSelectedComponent(null)}
            selectedThreat={selectedThreat}
            onSelectThreat={(t) => {
              setSelectedThreat(t);
              if (t) {
                setSelectedComponent(null);
                setSelectedAttackPath(null);
                setSelectedFlow(null);
              }
            }}
            selectedFlow={selectedFlow}
            onClearSelectedFlow={() => setSelectedFlow(null)}
            onEditFlow={(flow) => setEditingFlow(flow)}
            onSelectThreatToVerify={(threat) => setSelectedThreat(threat)}
            hasTarget={Boolean(model.target_id)}
            evidenceRecords={data?.evidence_records ?? []}
            onRevalidate={() => revalidateMut.mutate()}
            isRevalidating={revalidateMut.isPending}
            boundaries={boundaries}
            onDeleteComponent={handleDeleteComponent}
            onUpdateComponent={async (componentId, payload) => {
              await updateComponentMut.mutateAsync({ componentId, payload });
            }}
            onCreateCustomThreat={async (payload) => {
              await createCustomThreatMut.mutateAsync(payload);
            }}
            onUpdateThreat={async (threatId, payload) => {
              await updateThreatMut.mutateAsync({ threatId, payload });
            }}
            onDeleteThreat={async (threatId) => {
              await deleteThreatMut.mutateAsync(threatId);
              if (selectedThreat?.id === threatId) {
                setSelectedThreat(null);
              }
            }}
            isDraft={Boolean(version?.is_draft ?? true)}
          />
        </div>
      </div>

      {/* Create Data Flow Modal */}
      <CreateFlowModal
        isOpen={Boolean(connectingNodes)}
        sourceName={connectingNodes?.sourceName ?? ''}
        targetName={connectingNodes?.targetName ?? ''}
        sourceId={connectingNodes?.sourceId}
        targetId={connectingNodes?.targetId}
        availableTargets={components
          .filter((c) => c.id !== connectingNodes?.sourceId)
          .map((c) => ({ id: c.id, name: c.name || c.id }))}
        isSubmitting={createDataFlowMut.isPending}
        onClose={() => setConnectingNodes(null)}
        onSubmit={async (flowData) => {
          if (!connectingNodes) return;
          const targetId = flowData.target_component_id || connectingNodes.targetId;
          if (!targetId) return;
          await createDataFlowMut.mutateAsync({
            source_component_id: connectingNodes.sourceId,
            target_component_id: targetId,
            protocol: flowData.protocol,
            label: flowData.label,
            is_encrypted: flowData.is_encrypted,
            requires_auth: flowData.requires_auth,
            data_classification: flowData.data_classification,
          });
          setConnectingNodes(null);
        }}
      />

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

      {/* Model Quality & Coverage Modal */}
      <ModelQualityModal
        modelId={id}
        versionNum={version?.version_num}
        isOpen={isQualityOpen}
        onClose={() => setIsQualityOpen(false)}
        fallbackSummary={qualitySummary}
        onSelectEntity={(entityType, entityId) => {
          if (entityType === 'component') {
            const comp = components.find((c) => c.id === entityId);
            if (comp) {
              setSelectedComponent(comp);
              setSelectedThreat(null);
            }
          }
        }}
      />

      {/* Canvas Context Menu: Create Custom Threat Modal */}
      {canvasCustomThreatComp && (
        <CreateCustomThreatModal
          isOpen={Boolean(canvasCustomThreatComp)}
          components={(components || []).map((c) => ({ id: c.id, name: c.name || c.id }))}
          defaultComponentId={canvasCustomThreatComp.id}
          isSubmitting={createCustomThreatMut.isPending}
          onClose={() => setCanvasCustomThreatComp(null)}
          onSubmit={async (payload) => {
            await createCustomThreatMut.mutateAsync(payload);
            setCanvasCustomThreatComp(null);
          }}
        />
      )}

      {/* Canvas Context Menu: Edit Component Modal */}
      {canvasEditComp && (
        <EditComponentModal
          isOpen={Boolean(canvasEditComp)}
          component={canvasEditComp}
          boundaries={boundaries}
          isSubmitting={updateComponentMut.isPending}
          onClose={() => setCanvasEditComp(null)}
          onSubmit={async (payload) => {
            await updateComponentMut.mutateAsync({ componentId: canvasEditComp.id, payload });
            setCanvasEditComp(null);
          }}
        />
      )}
      {/* Edit Data Flow Modal */}
      {editingFlow && (
        <EditFlowModal
          isOpen={Boolean(editingFlow)}
          flow={editingFlow}
          sourceName={components.find((c) => c.id === editingFlow.source_component_id)?.name || 'Source'}
          targetName={components.find((c) => c.id === editingFlow.target_component_id)?.name || 'Target'}
          isSubmitting={updateDataFlowMut.isPending || deleteDataFlowMut.isPending}
          onClose={() => setEditingFlow(null)}
          onSubmit={async (payload) => {
            await updateDataFlowMut.mutateAsync({ flowId: editingFlow.id, payload });
          }}
          onDelete={async (flowId) => {
            await deleteDataFlowMut.mutateAsync(flowId);
          }}
        />
      )}

      {/* Create Trust Boundary Modal */}
      <CreateBoundaryModal
        isOpen={isAddBoundaryOpen}
        isSubmitting={createBoundaryMut.isPending}
        onClose={() => setIsAddBoundaryOpen(false)}
        onSubmit={async (payload) => {
          await createBoundaryMut.mutateAsync(payload);
        }}
      />
    </div>
  );
}
