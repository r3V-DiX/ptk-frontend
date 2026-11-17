// Path: src/features/scheduled-scans/services/scheduled-scans.service.ts
// Authoritative V2 Scheduled Scans service layer (FE-V2-SCHEDULED-SCANS-2)

import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import type {
  ScheduledScanV2,
  ScheduledScanHistoryItemV2,
  ScheduledScanPresetV2,
  CreateScheduledScanPayload,
  UpdateScheduledScanPayload,
  ScheduledScanListParams,
  ScheduledScanRunNowResponse,
  PaginatedResult,
} from '../types';

export * from '../types';

/**
 * Normalizes standard V2 ApiResponse.paginated envelope:
 * {
 *   success: true,
 *   data: T[],
 *   meta: { pagination: { total, limit, offset, has_more } }
 * }
 */
function normalizePaginated<T>(resData: any, defaultLimit = 50, defaultOffset = 0): PaginatedResult<T> {
  const rawList = resData?.data ?? resData?.items ?? (Array.isArray(resData) ? resData : []);
  const items: T[] = Array.isArray(rawList) ? rawList : [];
  const metaPag = resData?.meta?.pagination;
  const total = metaPag?.total ?? resData?.total ?? items.length;
  const limit = metaPag?.limit ?? resData?.limit ?? defaultLimit;
  const offset = metaPag?.offset ?? resData?.offset ?? defaultOffset;
  const has_more = metaPag?.has_more ?? (offset + items.length < total);

  return {
    items,
    total,
    limit,
    offset,
    has_more,
  };
}

/**
 * Normalizes standard V2 ApiResponse.ok envelope:
 * { success: true, data: T, message?: string }
 */
function normalizeSingle<T>(resData: any): T {
  if (resData && typeof resData === 'object' && 'data' in resData && resData.data !== undefined) {
    return resData.data as T;
  }
  return resData as T;
}

export const scheduledScansAPI = {
  /**
   * List scheduled scans in the active workspace.
   * GET /api/v2/scheduled-scans
   */
  async list(params?: ScheduledScanListParams): Promise<PaginatedResult<ScheduledScanV2>> {
    const res = await ptkClient.get(API.SCHEDULED_SCANS.LIST, { params });
    return normalizePaginated<ScheduledScanV2>(res.data, params?.limit ?? 50, params?.offset ?? 0);
  },

  /**
   * Get built-in cron schedule presets.
   * GET /api/v2/scheduled-scans/presets
   */
  async getPresets(): Promise<ScheduledScanPresetV2[]> {
    const res = await ptkClient.get(API.SCHEDULED_SCANS.PRESETS);
    const raw = normalizeSingle<any>(res.data);
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') {
      return Object.entries(raw).map(([key, val]: [string, any]) => ({
        key,
        label: val?.label ?? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        cron: val?.cron ?? '',
        description: val?.description ?? '',
      }));
    }
    return [];
  },

  /**
   * Get scheduled scan by ID in active workspace.
   * GET /api/v2/scheduled-scans/{id}
   */
  async getById(id: string): Promise<ScheduledScanV2> {
    const res = await ptkClient.get(API.SCHEDULED_SCANS.GET(id));
    return normalizeSingle<ScheduledScanV2>(res.data);
  },

  /**
   * Get execution history of a scheduled scan.
   * GET /api/v2/scheduled-scans/{id}/history
   */
  async getHistory(
    id: string,
    params?: { limit?: number; offset?: number }
  ): Promise<PaginatedResult<ScheduledScanHistoryItemV2>> {
    const res = await ptkClient.get(API.SCHEDULED_SCANS.HISTORY(id), { params });
    return normalizePaginated<ScheduledScanHistoryItemV2>(res.data, params?.limit ?? 20, params?.offset ?? 0);
  },

  /**
   * Create a new recurring scheduled scan.
   * POST /api/v2/scheduled-scans
   */
  async create(payload: CreateScheduledScanPayload): Promise<ScheduledScanV2> {
    const res = await ptkClient.post(API.SCHEDULED_SCANS.CREATE, payload);
    return normalizeSingle<ScheduledScanV2>(res.data);
  },

  /**
   * Update an existing scheduled scan.
   * PATCH /api/v2/scheduled-scans/{id}
   */
  async update(id: string, payload: UpdateScheduledScanPayload): Promise<ScheduledScanV2> {
    const res = await ptkClient.patch(API.SCHEDULED_SCANS.UPDATE(id), payload);
    return normalizeSingle<ScheduledScanV2>(res.data);
  },

  /**
   * Pause automatic execution of a scheduled scan.
   * POST /api/v2/scheduled-scans/{id}/pause
   */
  async pause(id: string): Promise<ScheduledScanV2> {
    const res = await ptkClient.post(API.SCHEDULED_SCANS.PAUSE(id));
    return normalizeSingle<ScheduledScanV2>(res.data);
  },

  /**
   * Resume automatic execution of a paused scheduled scan.
   * POST /api/v2/scheduled-scans/{id}/resume
   */
  async resume(id: string): Promise<ScheduledScanV2> {
    const res = await ptkClient.post(API.SCHEDULED_SCANS.RESUME(id));
    return normalizeSingle<ScheduledScanV2>(res.data);
  },

  /**
   * Trigger immediate execution of a scheduled scan.
   * POST /api/v2/scheduled-scans/{id}/run-now
   */
  async runNow(id: string): Promise<ScheduledScanRunNowResponse> {
    const res = await ptkClient.post(API.SCHEDULED_SCANS.RUN_NOW(id));
    return normalizeSingle<ScheduledScanRunNowResponse>(res.data);
  },

  /**
   * Delete a scheduled scan.
   * DELETE /api/v2/scheduled-scans/{id}
   */
  async delete(id: string): Promise<void> {
    await ptkClient.delete(API.SCHEDULED_SCANS.DELETE(id));
  },
};

export type ScheduleHintScope =
  | { scope: 'global' }
  | { scope: 'target' | 'group'; scope_id: string };

/**
 * Claim the one-time "Add Schedule" highlight for a scope. Resolves true for exactly one
 * caller per user+scope (across all devices); false afterwards. Throws on 401/403/404/429.
 * POST /api/v2/scheduled-scans/hint/claim
 */
export async function claimScheduleHint(scope: ScheduleHintScope): Promise<boolean> {
  const res = await ptkClient.post(API.SCHEDULED_SCANS.HINT_CLAIM, scope);
  return normalizeSingle<{ claimed?: boolean }>(res.data)?.claimed === true;
}
