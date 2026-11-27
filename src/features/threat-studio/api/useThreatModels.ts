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
  TemplateRequest,
  TemplateResponse,
} from '../types/threatStudio';

const API_BASE = '/api/v2/threat-models';

function unwrap<T>(res: any): T {
  return (res.data?.data ?? res.data) as T;
}

export function useThreatModels(workspaceId?: string) {
  return useQuery({
    queryKey: ['threat-models', workspaceId],
    queryFn: async () => {
      const res = await ptkClient.get<{ items: any[] }>(API_BASE, {
        params: workspaceId ? { workspace_id: workspaceId } : undefined,
      });
      return unwrap<{ items: any[] }>(res);
    },
  });
}

export function useThreatModel(modelId: string) {
  return useQuery({
    queryKey: ['threat-model', modelId],
    queryFn: async () => {
      const res = await ptkClient.get<any>(`${API_BASE}/${modelId}`);
      return unwrap<any>(res);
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
      return unwrap<any>(res);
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
      return unwrap<any>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['threat-model', modelId] }),
  });
}
