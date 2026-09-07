// Path: src/features/platform-admin/hooks/use-platform-firmware.ts
// TanStack Query & React hooks for Platform Admin Firmware & IoT Lab (FE-V2-PLATFORM-ADMIN-FIRMWARE)

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { platformAdminAPI } from '../services/platform-admin.service';
import { platformAdminKeys } from './use-platform-admin';
import type {
  PlatformFirmwareAuditListParams,
  PlatformFirmwareAssetListParams,
  PlatformFirmwareFindingListParams,
  PlatformFirmwareSBOMListParams,
} from '../types';

export function usePlatformFirmwareOverview() {
  return useQuery({
    queryKey: platformAdminKeys.firmwareOverview(),
    queryFn: () => platformAdminAPI.firmware.getOverview(),
    staleTime: 5_000,
    refetchOnWindowFocus: true,
  });
}

export function usePlatformFirmwareAudits(params?: PlatformFirmwareAuditListParams) {
  return useQuery({
    queryKey: platformAdminKeys.firmwareAudits((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.firmware.getAudits(params),
    staleTime: 5_000,
    refetchOnWindowFocus: true,
  });
}

export function usePlatformFirmwareAuditDetail(id: string) {
  return useQuery({
    queryKey: platformAdminKeys.firmwareAudit(id),
    queryFn: () => platformAdminAPI.firmware.getAuditDetail(id),
    enabled: Boolean(id),
  });
}

export function useCancelPlatformFirmwareAudit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.firmware.cancelAudit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

export function useRetryPlatformFirmwareAudit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.firmware.retryAudit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

export function usePlatformFirmwareAssets(params?: PlatformFirmwareAssetListParams) {
  return useQuery({
    queryKey: platformAdminKeys.firmwareAssets((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.firmware.getAssets(params),
    staleTime: 10_000,
  });
}

export function useDeletePlatformFirmwareAsset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => platformAdminAPI.firmware.deleteAsset(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}

export function usePlatformFirmwareFindings(params?: PlatformFirmwareFindingListParams) {
  return useQuery({
    queryKey: platformAdminKeys.firmwareFindings((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.firmware.getFindings(params),
    staleTime: 10_000,
  });
}

export function usePlatformFirmwareSBOM(params?: PlatformFirmwareSBOMListParams) {
  return useQuery({
    queryKey: platformAdminKeys.firmwareSBOM((params as Record<string, unknown>) ?? {}),
    queryFn: () => platformAdminAPI.firmware.getSBOM(params),
    staleTime: 10_000,
  });
}

export function usePlatformFirmwareSystemStatus() {
  return useQuery({
    queryKey: platformAdminKeys.firmwareSystem(),
    queryFn: () => platformAdminAPI.firmware.getSystemStatus(),
    staleTime: 15_000,
  });
}

export function useRunPlatformFirmwareJanitor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => platformAdminAPI.firmware.runJanitor(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: platformAdminKeys.all });
    },
  });
}
