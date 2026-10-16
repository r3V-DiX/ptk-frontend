// Path: src/features/scheduled-scans/hooks/use-scheduled-scans.ts
// TanStack Query & React hooks for V2 Scheduled Scans (FE-V2-SCHEDULED-SCANS-2)

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth-context';
import { scheduledScansAPI } from '../services/scheduled-scans.service';
import type {
  ScheduledScanV2,
  ScheduledScanListParams,
  CreateScheduledScanPayload,
  UpdateScheduledScanPayload,
} from '../types';

export const scheduledScanKeys = {
  all: ['scheduled-scans'] as const,
  lists: () => [...scheduledScanKeys.all, 'list'] as const,
  list: (workspaceContext: string, filters: Record<string, unknown> = {}) =>
    [...scheduledScanKeys.lists(), workspaceContext, filters] as const,
  details: () => [...scheduledScanKeys.all, 'detail'] as const,
  detail: (id: string) => [...scheduledScanKeys.details(), id] as const,
  histories: () => [...scheduledScanKeys.all, 'history'] as const,
  history: (id: string, params?: Record<string, unknown>) =>
    [...scheduledScanKeys.histories(), id, params ?? {}] as const,
  presets: () => [...scheduledScanKeys.all, 'presets'] as const,
};

/**
 * Fetch scheduled scans list partitioned by active workspace context.
 */
export function useScheduledScans(params?: ScheduledScanListParams) {
  const { user } = useAuth();
  const workspaceContext = user?.activeOrgId ?? 'personal';

  return useQuery({
    queryKey: scheduledScanKeys.list(workspaceContext, (params ?? {}) as Record<string, unknown>),
    queryFn: () => scheduledScansAPI.list(params),
    staleTime: 30_000,
  });
}

/**
 * Fetch a single scheduled scan by ID.
 */
export function useScheduledScan(id: string | null | undefined) {
  return useQuery({
    queryKey: scheduledScanKeys.detail(id ?? ''),
    queryFn: () => scheduledScansAPI.getById(id!),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

/**
 * Fetch execution history for a scheduled scan.
 */
export function useScheduledScanHistory(id: string | null | undefined, params?: { limit?: number; offset?: number }) {
  return useQuery({
    queryKey: scheduledScanKeys.history(id ?? '', params),
    queryFn: () => scheduledScansAPI.getHistory(id!, params),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

/**
 * Fetch cron schedule presets.
 */
export function useScheduledScanPresets() {
  return useQuery({
    queryKey: scheduledScanKeys.presets(),
    queryFn: () => scheduledScansAPI.getPresets(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

/**
 * Mutation: Create scheduled scan.
 */
export function useCreateScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateScheduledScanPayload) => scheduledScansAPI.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });
    },
  });
}

/**
 * Mutation: Update scheduled scan.
 */
export function useUpdateScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateScheduledScanPayload }) =>
      scheduledScansAPI.update(id, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });
    },
  });
}

/**
 * Mutation: Pause scheduled scan.
 */
export function usePauseScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => scheduledScansAPI.pause(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });
    },
  });
}

/**
 * Mutation: Resume scheduled scan.
 */
export function useResumeScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => scheduledScansAPI.resume(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });
    },
  });
}

/**
 * Mutation: Trigger immediate run-now execution.
 */
export function useRunScheduledScanNow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => scheduledScansAPI.runNow(id),
    onSuccess: (data, id) => {
      const scheduleId = data?.scheduled_scan_id || id;
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.detail(scheduleId) });
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.history(scheduleId) });
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });
      queryClient.invalidateQueries({ queryKey: ['scans'] });
    },
  });
}

/**
 * Mutation: Delete scheduled scan.
 */
export function useDeleteScheduledScan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => scheduledScansAPI.delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: scheduledScanKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: scheduledScanKeys.lists() });
    },
  });
}
