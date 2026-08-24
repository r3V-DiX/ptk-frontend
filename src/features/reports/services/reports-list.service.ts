/**
 * src/features/reports/services/reports-list.service.ts
 *
 * V2 Reports List + Summary service (Chunk 3 — Reports Dashboard Redesign
 * frontend data layer). Split out of reports.service.ts to keep that file
 * under the project's 350-line limit — this is a distinct data concern
 * (list/analytics reads) from that file's report generation/download
 * pipeline, so the split follows CLAUDE.md's "split by data concern"
 * strategy rather than an arbitrary line cut.
 *
 *   GET /api/v2/reports          — listReports()
 *   GET /api/v2/reports/summary  — getReportsSummary()
 *
 * Re-exported from reports.service.ts so existing/future imports from that
 * canonical path keep working (CLAUDE.md: "Keep index.ts re-exports so
 * imports don't break").
 */

import { ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import type {
  ReportListItem,
  ReportsListQuery,
  ReportsListResponse,
  ReportsSummary,
  ReportsSummaryRange,
} from '../types';
import { DEFAULT_REPORTS_LIST_QUERY, DEFAULT_REPORTS_SUMMARY_RANGE } from '../types';

/** Shape of the raw ApiResponse.paginated envelope, as returned by
 * GET /api/v2/reports, before normalization into ReportsListResponse. */
interface RawReportsListEnvelope {
  data?: ReportListItem[];
  meta?: {
    pagination?: {
      total?: number;
      limit?: number;
      offset?: number;
      has_more?: boolean;
    };
  };
}

function normalizeReportsListResponse(resData: any): ReportsListResponse {
  const rawList = resData?.items ?? resData?.data ?? (Array.isArray(resData) ? resData : []);
  const items: ReportListItem[] = Array.isArray(rawList) ? rawList : [];
  const metaPag = resData?.meta?.pagination;
  const total = metaPag?.total ?? resData?.total ?? items.length;
  const limit = metaPag?.limit ?? resData?.limit ?? DEFAULT_REPORTS_LIST_QUERY.limit;
  const offset = metaPag?.offset ?? resData?.offset ?? DEFAULT_REPORTS_LIST_QUERY.offset;
  const has_more = metaPag?.has_more ?? (offset + items.length < total);

  return {
    items,
    pagination: {
      total,
      limit,
      offset,
      has_more,
    },
  };
}

/**
 * List logical reports (one item per scan) for the active workspace.
 * GET /api/v2/reports
 *
 * Only defined, non-empty filters are sent — `undefined`/`null`/`''`
 * query values are omitted entirely rather than serialized, so the
 * backend never sees e.g. `q=` or `status=undefined`. `dateFrom`/`dateTo`
 * are translated to the backend's `date_from`/`date_to` query keys here,
 * at the request boundary — this is the one place camelCase-to-snake_case
 * translation happens in this service.
 */
export async function listReports(
  query: Partial<ReportsListQuery> = {}
): Promise<ReportsListResponse> {
  const {
    limit = DEFAULT_REPORTS_LIST_QUERY.limit,
    offset = DEFAULT_REPORTS_LIST_QUERY.offset,
    q,
    status,
    format,
    source,
    dateFrom,
    dateTo,
    sort = DEFAULT_REPORTS_LIST_QUERY.sort,
  } = query;

  const params: Record<string, string | number> = { limit, offset, sort };
  const trimmedQ = q?.trim();
  if (trimmedQ) params.q = trimmedQ;
  if (status) params.status = status;
  if (format) params.format = format;
  if (source) params.source = source;
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;

  const res = await ptkClient.get(API_ENDPOINTS.REPORTS_V2.LIST, { params });
  return normalizeReportsListResponse(res.data);
}

/**
 * Reports dashboard analytics — stat cards, reports-over-time, top
 * targets, severity breakdown. GET /api/v2/reports/summary
 *
 * All values except `reports_over_time` reflect the org's full READY-report
 * history regardless of `range` — only the trend array is range-scoped.
 * This function never computes any of these values client-side; the
 * backend is the sole source of truth (see the Chunk 2B report for why —
 * duplicate Report rows per scan make naive client-side aggregation unsafe).
 */
export async function getReportsSummary(
  range: ReportsSummaryRange = DEFAULT_REPORTS_SUMMARY_RANGE
): Promise<ReportsSummary> {
  const res = await ptkClient.get(API_ENDPOINTS.REPORTS_V2.SUMMARY, {
    params: { range },
  });
  return res.data?.data ?? (res.data as unknown as ReportsSummary);
}
