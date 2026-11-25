// Path: src/features/bulk-scans/services/bulk-scans.service.ts
// Authoritative V2 Bulk Scans service layer (FE-V2-BULK-SCANS-1)

import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import type { Finding } from '@/features/findings/services/findings.service';
import type {
    BulkScanItem,
    BulkScanDetail,
    BulkScanStatusData,
    BulkScanListParams,
    CreateBulkScanPayload,
    BulkScanCreateResponse,
    BulkScanCancelResponse,
    BulkScanDeleteResponse,
    BulkScanReportData,
    ChildScanSummary,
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

function announceBulkScanStarted(bulk: BulkScanCreateResponse): BulkScanCreateResponse {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ptk:bulk-scan-started', { detail: { bulk } }));
    }
    return bulk;
}

export const bulkScansAPI = {
    /**
     * List bulk scans for the active workspace context (paginated).
     * GET /api/v2/bulk-scans
     */
    async list(params?: BulkScanListParams): Promise<PaginatedResult<BulkScanItem>> {
        const res = await ptkClient.get(API.BULK_SCANS.LIST, { params });
        return normalizePaginated<BulkScanItem>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get detailed bulk scan metadata with progress and child scan slice.
     * GET /api/v2/bulk-scans/{id}
     */
    async getById(id: string, childLimit = 50): Promise<BulkScanDetail> {
        const res = await ptkClient.get(API.BULK_SCANS.GET(id), {
            params: { child_limit: childLimit },
        });
        const detail = normalizeSingle<BulkScanDetail>(res.data);
        // Ensure compatibility with older callers expecting detail.scans
        if (detail && !detail.scans && detail.child_scans) {
            detail.scans = detail.child_scans;
        }
        return detail;
    },

    /**
     * Lightweight status polling for a bulk scan.
     * GET /api/v2/bulk-scans/{id}/status
     */
    async getStatus(id: string): Promise<BulkScanStatusData> {
        const res = await ptkClient.get(API.BULK_SCANS.STATUS(id));
        return normalizeSingle<BulkScanStatusData>(res.data);
    },

    /**
     * Get paginated child scans belonging to this bulk scan.
     * GET /api/v2/bulk-scans/{id}/scans
     */
    async getScans(id: string, params?: { limit?: number; offset?: number; status?: string }): Promise<PaginatedResult<ChildScanSummary>> {
        const res = await ptkClient.get(API.BULK_SCANS.SCANS(id), { params });
        return normalizePaginated<ChildScanSummary>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get paginated findings aggregated across all child scans.
     * GET /api/v2/bulk-scans/{id}/findings
     */
    async getFindings(id: string, params?: { limit?: number; offset?: number; severity?: string }): Promise<PaginatedResult<Finding>> {
        const res = await ptkClient.get(`/api/v2/bulk-scans/${id}/findings`, { params });
        return normalizePaginated<Finding>(res.data, params?.limit ?? 50, params?.offset ?? 0);
    },

    /**
     * Get aggregated findings report grouped by target.
     * GET /api/v2/bulk-scans/{id}/report
     */
    async getReport(id: string): Promise<BulkScanReportData> {
        const res = await ptkClient.get(API.BULK_SCANS.REPORT(id));
        return normalizeSingle<BulkScanReportData>(res.data);
    },

    /**
     * Download or trigger report export in PDF, CSV, JSON, or HTML.
     * GET /api/v2/bulk-scans/{id}/export?format={format}
     */
    async export(id: string, format: 'pdf' | 'csv' | 'json' | 'html'): Promise<Blob | string> {
        const isBinaryOrFile = format === 'html' || format === 'csv' || format === 'json';
        const res = await ptkClient.get(API.BULK_SCANS.EXPORT(id, format), {
            responseType: isBinaryOrFile ? 'blob' : undefined,
            timeout: 120_000,
        });

        if (format === 'pdf') {
            const data = res.data;
            if (typeof data === 'string') return data;
            if (data?.data && typeof data.data === 'string') return data.data;
            if (data?.url) return data.url;
            if (data?.data?.url) return data.data.url;
            return typeof data === 'object' ? JSON.stringify(data) : String(data);
        }

        return res.data;
    },

    /**
     * Trigger file download in browser for exported report.
     * All formats (including PDF) are fetched as a blob and saved via an
     * anchor's `download` attribute — same pattern as the single-scan
     * report download flow — so the file downloads instead of opening in
     * a new tab.
     */
    async downloadExport(id: string, format: 'pdf' | 'csv' | 'json' | 'html'): Promise<void> {
        const res = await ptkClient.get(API.BULK_SCANS.EXPORT(id, format), {
            responseType: 'blob',
            timeout: 120_000,
        });

        const disposition = res.headers?.['content-disposition'] ?? '';
        const match = disposition.match(/filename="?([^";\s]+)"?/);
        const filename = match ? match[1] : `bulk_${id.slice(-8)}_export.${format}`;
        const contentType: string =
            (res.headers?.['content-type'] as string | undefined) ??
            (format === 'pdf' ? 'application/pdf' : format === 'html' ? 'text/html' : format === 'csv' ? 'text/csv' : 'application/json');

        const blob = res.data instanceof Blob ? res.data : new Blob([res.data], { type: contentType });
        const objUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(objUrl);
    },

    /**
     * Create and queue a new bulk scan from a JSON target list.
     * POST /api/v2/bulk-scans
     */
    async create(payload: CreateBulkScanPayload): Promise<BulkScanCreateResponse> {
        const res = await ptkClient.post(API.BULK_SCANS.CREATE, payload);
        return announceBulkScanStarted(normalizeSingle<BulkScanCreateResponse>(res.data));
    },

    /**
     * Create and queue a new bulk scan from an uploaded targets file.
     * POST /api/v2/bulk-scans/upload
     */
    async upload(
        file: File,
        tools: string[],
        options?: Record<string, any>,
        extra?: { parent_target?: string; parent_scan_id?: string; group_id?: string }
    ): Promise<BulkScanCreateResponse> {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('tools', JSON.stringify(tools));
        if (options && Object.keys(options).length > 0) {
            formData.append('options', JSON.stringify(options));
        }
        if (extra?.parent_target) formData.append('parent_target', extra.parent_target);
        if (extra?.parent_scan_id) formData.append('parent_scan_id', extra.parent_scan_id);
        if (extra?.group_id) formData.append('group_id', extra.group_id);

        const res = await ptkClient.post(API.BULK_SCANS.UPLOAD, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return announceBulkScanStarted(normalizeSingle<BulkScanCreateResponse>(res.data));
    },

    /**
     * Cancel an active bulk scan.
     * POST /api/v2/bulk-scans/{id}/cancel
     */
    async cancel(id: string): Promise<BulkScanCancelResponse> {
        const res = await ptkClient.post(API.BULK_SCANS.CANCEL(id));
        return normalizeSingle<BulkScanCancelResponse>(res.data);
    },

    /**
     * Delete a bulk scan and cascade-delete child scans.
     * DELETE /api/v2/bulk-scans/{id}
     */
    async delete(id: string): Promise<BulkScanDeleteResponse> {
        const res = await ptkClient.delete(API.BULK_SCANS.DELETE(id));
        return normalizeSingle<BulkScanDeleteResponse>(res.data);
    },
};
