'use client';

/**
 * src/features/threat-studio/api/useThreatModels.ts
 * React Query hooks for Threat Studio V2 APIs.
 * Uses official ptkClient (port 8000) with automatic tenant scoping (X-Org-ID)
 * and HttpOnly session cookie credentials.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ptkClient } from '@/lib/api/client';
import type {
  GeneratePreviewRequest,
  GeneratePreviewResponse,
  GenerateResponse,
  ImportPreviewRequest,
  ImportPreviewResponse,
  ImportResponse,
  LinkTargetRequest,
  LinkTargetResponse,
  QualityReportResponse,
  RevalidateResponse,
  TemplateRequest,
  TemplateResponse,
  ThreatModelsListResponse,
} from '../types/threatStudio';

const API_BASE = '/api/v2/threat-models';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function unwrap<T>(res: any): T {
  return (res.data?.data ?? res.data) as T;
}

export function useThreatModels(workspaceId?: string) {
  return useQuery({
    queryKey: ['threat-models', workspaceId],
    queryFn: async () => {
      const res = await ptkClient.get<ThreatModelsListResponse>(API_BASE, {
        params: workspaceId ? { workspace_id: workspaceId } : undefined,
      });
      return unwrap<ThreatModelsListResponse>(res);
    },
  });
}

export function useDeleteThreatModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (modelId: string) => {
      const res = await ptkClient.delete<{ status: string; id: string }>(`${API_BASE}/${modelId}`);
      return unwrap<{ status: string; id: string }>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threat-models'] });
    },
  });
}

export function useThreatModel(modelId: string, versionNum?: number) {
  return useQuery({
    queryKey: ['threat-model', modelId, versionNum],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await ptkClient.get<any>(`${API_BASE}/${modelId}`, {
        params: versionNum !== undefined ? { version_num: versionNum } : undefined,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return unwrap<any>(res);
    },
    enabled: Boolean(modelId),
  });
}

export function useThreatModelQuality(modelId: string, versionNum?: number) {
  return useQuery({
    queryKey: ['threat-model-quality', modelId, versionNum],
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await ptkClient.get<any>(`${API_BASE}/${modelId}/quality`, {
        params: versionNum !== undefined ? { version_num: versionNum } : undefined,
      });
      return unwrap<QualityReportResponse>(res);
    },
    enabled: Boolean(modelId),
  });
}

export function useGeneratePreview() {
  return useMutation({
    mutationFn: async (payload: GeneratePreviewRequest) => {
      const res = await ptkClient.post<GeneratePreviewResponse>(
        `${API_BASE}/generate/preview`,
        payload
      );
      return unwrap<GeneratePreviewResponse>(res);
    },
  });
}

export function useGenerateThreatModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: GeneratePreviewRequest) => {
      const res = await ptkClient.post<GenerateResponse>(
        `${API_BASE}/generate`,
        payload
      );
      return unwrap<GenerateResponse>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-models'] }),
  });
}

export function useImportPreview() {
  return useMutation({
    mutationFn: async (payload: ImportPreviewRequest) => {
      const res = await ptkClient.post<ImportPreviewResponse>(
        `${API_BASE}/import/preview`,
        payload
      );
      return unwrap<ImportPreviewResponse>(res);
    },
  });
}

export function useImportThreatModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ImportPreviewRequest) => {
      const res = await ptkClient.post<ImportResponse>(
        `${API_BASE}/import`,
        payload
      );
      return unwrap<ImportResponse>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-models'] }),
  });
}

export function useCreateFromTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: TemplateRequest) => {
      const res = await ptkClient.post<TemplateResponse>(
        `${API_BASE}/template`,
        payload
      );
      return unwrap<TemplateResponse>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-models'] }),
  });
}

export function useLinkTarget(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: LinkTargetRequest) => {
      const res = await ptkClient.patch<LinkTargetResponse>(
        `${API_BASE}/${modelId}`,
        payload
      );
      return unwrap<LinkTargetResponse>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threat-model', modelId] });
      qc.invalidateQueries({ queryKey: ['threat-models'] });
    },
  });
}

export function useUpdateCanvasPositions(modelId: string) {
  return useMutation({
    mutationFn: async (
      nodes: { id: string; position: { x: number; y: number }; locked_fields?: string[] }[]
    ) => {
      const res = await ptkClient.put(`${API_BASE}/${modelId}/canvas`, { nodes });
      return unwrap<Record<string, unknown>>(res);
    },
  });
}

export function useVerifyThreat(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      threatId,
      ...payload
    }: {
      threatId: string;
      environment: string;
      tool_tier: string;
      rate_limit_rps: number;
    }) => {
      const res = await ptkClient.post(
        `${API_BASE}/${modelId}/threats/${threatId}/verify`,
        payload
      );
      return unwrap<Record<string, unknown>>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export function useCreateComponent(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      component_type: 'process' | 'datastore' | 'gateway' | 'external_entity';
      boundary_id?: string;
      position: { x: number; y: number };
    }) => {
      const res = await ptkClient.post<{
        id: string;
        name: string;
        component_type: string;
        position: { x: number; y: number };
      }>(`${API_BASE}/${modelId}/components`, payload);
      return unwrap<{
        id: string;
        name: string;
        component_type: string;
        position: { x: number; y: number };
      }>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export function useDeleteComponent(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (componentId: string) => {
      const res = await ptkClient.delete<{ status: string; id: string }>(
        `${API_BASE}/${modelId}/components/${componentId}`
      );
      return unwrap<{ status: string; id: string }>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export function useUpdateComponent(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      componentId,
      payload,
    }: {
      componentId: string;
      payload: {
        name?: string;
        component_type?: 'process' | 'datastore' | 'gateway' | 'external_entity';
        boundary_id?: string;
        position?: { x: number; y: number };
        sensitivity_score?: number;
        technologies?: string[];
        clustered_endpoint_keys?: string[];
      };
    }) => {
      const res = await ptkClient.patch<any>(
        `${API_BASE}/${modelId}/components/${componentId}`,
        payload
      );
      return unwrap<any>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export function useCreateCustomThreat(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      component_id?: string;
      data_flow_id?: string;
      category: string;
      title: string;
      description: string;
      severity?: 'critical' | 'high' | 'medium' | 'low';
      cwe_id?: string;
      mitigation?: string;
    }) => {
      const res = await ptkClient.post<any>(`${API_BASE}/${modelId}/threats`, payload);
      return unwrap<any>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export function useUpdateThreat(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      threatId,
      payload,
    }: {
      threatId: string;
      payload: {
        title?: string;
        description?: string;
        severity?: 'critical' | 'high' | 'medium' | 'low';
        category?: string;
        cwe_id?: string;
        mitigation?: string;
        current_state?: string;
      };
    }) => {
      const res = await ptkClient.patch<any>(`${API_BASE}/${modelId}/threats/${threatId}`, payload);
      return unwrap<any>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export function useDeleteThreat(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (threatId: string) => {
      const res = await ptkClient.delete<{ status: string; id: string }>(
        `${API_BASE}/${modelId}/threats/${threatId}`
      );
      return unwrap<{ status: string; id: string }>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}

export interface CrownJewelItem {
  id: string;
  component_id: string;
  label: string;
  sensitivity_tier: number;
  rationale?: string | null;
  is_auto_promoted: boolean;
}

export interface AttackPathItem {
  id: string;
  crown_jewel_id: string;
  crown_jewel_name?: string;
  hop_components: string[];
  choke_point_ids: string[];
  ordered_threat_ids: string[];
  composite_score: number;
  is_blocked: boolean;
  blocking_control_ids?: string[];
}

export interface CreateDataFlowPayload {
  source_component_id: string;
  target_component_id: string;
  label?: string;
  protocol?: string;
  is_encrypted?: boolean;
  requires_auth?: boolean;
  data_classification?: 'public' | 'internal' | 'pii' | 'financial';
}

export function useCreateDataFlow(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateDataFlowPayload) => {
      const res = await ptkClient.post<Record<string, unknown>>(`${API_BASE}/${modelId}/flows`, payload);
      return unwrap<Record<string, unknown>>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threat-model', modelId] });
      qc.invalidateQueries({ queryKey: ['threat-models'] });
    },
  });
}

export function useDeleteDataFlow(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (flowId: string) => {
      const res = await ptkClient.delete<Record<string, unknown>>(`${API_BASE}/${modelId}/flows/${flowId}`);
      return unwrap<Record<string, unknown>>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threat-model', modelId] });
      qc.invalidateQueries({ queryKey: ['threat-models'] });
    },
  });
}

export interface PublishVersionResponse {
  published_version: number;
  new_draft_version_id: string;
  cloned_counts: {
    boundaries: number;
    components: number;
    data_flows: number;
    assumptions: number;
    threats: number;
    crown_jewels: number;
    attack_paths: number;
  };
}

export function usePublishThreatModel(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await ptkClient.post<PublishVersionResponse>(
        `${API_BASE}/${modelId}/publish`,
        {}
      );
      return unwrap<PublishVersionResponse>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threat-model', modelId] });
      qc.invalidateQueries({ queryKey: ['threat-models'] });
    },
  });
}

export function useRevalidateThreatModel(modelId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await ptkClient.post<RevalidateResponse>(
        `${API_BASE}/${modelId}/revalidate`,
        {}
      );
      return unwrap<RevalidateResponse>(res);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['threat-model', modelId] });
      qc.invalidateQueries({ queryKey: ['threat-models'] });
    },
  });
}
