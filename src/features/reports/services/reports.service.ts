/**
 * src/features/reports/services/reports.service.ts
 *
 * Authoritative V2 Reports Service (FE-V2-REPORTS-1).
 * Interacts exclusively with V2 asynchronous reporting pipeline:
 *   - POST /api/v2/scans/{scan_id}/generate-report
 *   - GET  /api/v2/scans/{scan_id}/report-status
 *
 * Zero active dependencies on legacy /api/v1/reports/* endpoints.
 */

import { ptkClient } from '@/lib/api/client';
import { extractApiError } from '@/lib/utils/api-error';
import { API_ENDPOINTS } from '@/config/api.config';
import type { BulkScanReport } from '@/lib/types';
import type {
  GenerateReportData,
  GenerateReportOptions,
  GenerateReportResponse,
  ReportFormat,
  ReportStatusData,
  ReportStatusResponse,
  ScanReportData,
  ReportFinding,
} from '../types';
import { getScan, getScanFindings } from '@/features/scans/services/scans.service';

export type { ReportFormat, ReportFinding, ScanReportData, GenerateReportOptions } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// V2 ASYNCHRONOUS REPORT METHODS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Queue or reuse an asynchronous report generation job on the backend Celery pipeline.
 * Supports customizable options (template, min_severity, include_evidence, client_name).
 * Does NOT perform synchronous rendering in the HTTP handler.
 */
export async function generateReport(
  scanId: string,
  format: ReportFormat = 'html',
  options?: GenerateReportOptions
): Promise<GenerateReportData> {
  const endpoint = API_ENDPOINTS.REPORTS_V2.GENERATE(scanId);
  const body = options ? { format, ...options } : undefined;
  const response = await ptkClient.post<GenerateReportResponse>(
    endpoint,
    body,
    {
      params: { format },
    }
  );
  return response.data?.data ?? (response.data as unknown as GenerateReportData);
}

/**
 * Retrieve server-authoritative report lifecycle status.
 * Returns safe state (QUEUED, RUNNING, READY, FAILED, BLOCKED) and presigned URL when ready.
 */
export async function getReportStatus(scanId: string, format?: string): Promise<ReportStatusData> {
  const endpoint = API_ENDPOINTS.REPORTS_V2.STATUS(scanId);
  const response = await ptkClient.get<ReportStatusResponse>(endpoint, {
    params: format ? { format } : undefined,
  });
  return response.data?.data ?? (response.data as unknown as ReportStatusData);
}

export interface ReportProgressEvent {
  type: 'progress';
  stage: 'queued' | 'validating' | 'snapshot' | 'rendering' | 'uploading' | 'done' | 'failed' | 'none';
  percent: number;
  message: string;
  report_id?: string;
  org_id?: string;
  ts?: string;
}

export interface StreamReportProgressCallbacks {
  onProgress: (event: ReportProgressEvent) => void;
  onDone: () => void;
  onError: (message: string) => void;
}

/**
 * Open a real-time SSE stream for report generation progress.
 *
 * Emits progress events as the Celery worker moves through:
 *   queued → validating → snapshot → rendering → uploading → done
 *
 * The stream closes automatically when a `done` or `failed` stage is received,
 * the caller aborts via `signal`, or the server sends no more events.
 *
 * Falls back silently — if the stream is unavailable, `onError` is called and
 * the caller can fall back to polling via `useReportStatus`.
 */
export function streamReportProgress(
  scanId: string,
  callbacks: StreamReportProgressCallbacks,
  signal?: AbortSignal
): void {
  const url = API_ENDPOINTS.REPORTS_V2.PROGRESS(scanId);

  Promise.all([
    import('@/lib/store/sessionStore'),
    import('@/lib/store/orgStore'),
  ]).then(([{ sessionStore }, { orgStore }]) => {
    const token = sessionStore.getBearerToken() ?? null;
    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
      'Cache-Control': 'no-cache',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const orgId = orgStore.getOrgId() ?? null;
    if (orgId) headers['X-Org-ID'] = orgId;

    fetch(url, { method: 'GET', headers, signal })
      .then(async (res) => {
        if (!res.ok || !res.body) {
          callbacks.onError(`Report progress stream unavailable (HTTP ${res.status})`);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const process = async (): Promise<void> => {
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              callbacks.onDone();
              return;
            }

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const event: ReportProgressEvent = JSON.parse(line.slice(6));
                  callbacks.onProgress(event);
                  if (event.stage === 'done') {
                    callbacks.onDone();
                    reader.cancel();
                    return;
                  }
                  if (event.stage === 'failed') {
                    callbacks.onError(event.message ?? 'Report generation failed.');
                    reader.cancel();
                    return;
                  }
                } catch {
                  // Skip malformed frames
                }
              }
            }
          }
        };

        process().catch((err) => {
          if (err?.name === 'AbortError') return;
          callbacks.onError(err?.message ?? 'Report progress stream error');
        });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        callbacks.onError(err?.message ?? 'Could not connect to report progress stream');
      });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// V2 REPORTS LIST + SUMMARY (Chunk 2A/2B backend)
// Implemented in reports-list.service.ts (kept separate to stay under the
// 350-line file-size limit) and re-exported here so this remains the one
// canonical import path for the reports feature's services.
// ─────────────────────────────────────────────────────────────────────────────

export { listReports, getReportsSummary } from './reports-list.service';

function _urlMatchesFormat(url: string, format: string): boolean {
  if (!url) return false;
  const targetFmt = format.toLowerCase().trim();
  try {
    const parsed = new URL(url, 'https://dummy.local');
    const paramFmt = parsed.searchParams.get('format');
    if (paramFmt && paramFmt.toLowerCase() === targetFmt) return true;
    return parsed.pathname.toLowerCase().endsWith(`.${targetFmt}`);
  } catch {
    const clean = url.split('?')[0].toLowerCase();
    return clean.endsWith(`.${targetFmt}`);
  }
}

/**
 * Sanitize target domain and generate canonical report filename.
 * Pattern: pentoolkit-{sanitized_domain}-technical-assessment-{date}.{ext}
 */
export function sanitizeReportFilename(
  target?: string | null,
  format: string = 'html',
  dateStr?: string | null,
  scanId?: string | null
): string {
  const cleanFormat = (format || 'html').toLowerCase().replace(/^\./, '').replace(/[^a-z0-9]/g, '') || 'html';

  let cleanDomain = '';
  if (target && typeof target === 'string') {
    let raw = target.trim();
    if (raw.includes('://')) {
      try {
        const u = new URL(raw);
        raw = u.hostname || u.host || raw;
      } catch {
        raw = raw.replace(/^[a-z]+:\/\//i, '').replace(/[:/?#].*$/, '');
      }
    } else {
      raw = raw.replace(/:\d+(?:[/?#].*)?$/, '');
      if (raw.includes('/')) {
        const parts = raw.split('/');
        if (parts[0].includes('.') && !parts[0].includes('..')) {
          raw = parts[0];
        }
      }
    }
    raw = raw.toLowerCase();
    cleanDomain = raw.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (cleanDomain.length > 80) {
      cleanDomain = cleanDomain.slice(0, 80).replace(/-+$/, '');
    }
  }
  if (!cleanDomain) {
    cleanDomain = scanId && scanId.length >= 8 ? `scan-${scanId.slice(-8).replace(/[^a-z0-9]+/g, '-')}` : 'target';
  }

  let validDate = '';
  if (dateStr && typeof dateStr === 'string') {
    const match = dateStr.match(/^\d{4}-\d{2}-\d{2}/);
    if (match) validDate = match[0];
  }
  if (!validDate) {
    validDate = new Date().toISOString().slice(0, 10);
  }

  return `pentoolkit-${cleanDomain}-technical-assessment-${validDate}.${cleanFormat}`;
}

export function parseFilenameFromDisposition(disposition?: string, fallback = ''): string {
  if (!disposition) return fallback;
  const utf8Match = disposition.match(/filename\*=(?:UTF-8|utf-8)''([^;\s]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      // fallback
    }
  }
  const quotedMatch = disposition.match(/filename="([^"]+)"/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim();
  }
  const unquotedMatch = disposition.match(/filename=([^;\s]+)/i);
  if (unquotedMatch?.[1]) {
    return unquotedMatch[1].trim();
  }
  return fallback;
}

async function _downloadBlobAndSave(scanId: string, format: ReportFormat, filename: string): Promise<void> {
  let res;
  try {
    res = await ptkClient.get(`/api/v2/scans/${encodeURIComponent(scanId)}/download`, {
      params: { format },
      responseType: 'blob',
      timeout: 120_000,
    });
  } catch (err: any) {
    await _extractAndThrowBlobError(err);
  }

  if (!res) {
    throw new Error('Download failed: server did not return a response');
  }

  const rawDisp = typeof res.headers?.get === 'function'
    ? res.headers.get('content-disposition')
    : res.headers?.['content-disposition'];
  const disposition = typeof rawDisp === 'string' ? rawDisp : '';
  const resolvedFilename = parseFilenameFromDisposition(disposition, filename);
  const rawCt = res.headers['content-type'];
  _triggerDownload(res.data, resolvedFilename, typeof rawCt === 'string' ? rawCt : undefined);
}

/**
 * Trigger file download for a generated report.
 * Uses the backend-provided presigned URL without silently triggering a new generation job.
 */
export async function downloadReport(
  scanId: string,
  format: ReportFormat,
  reportUrl?: string | null,
  target?: string | null,
  date?: string | null
): Promise<void> {
  if (scanId?.startsWith('bulk_') || scanId?.startsWith('bulk:')) {
    const cleanId = scanId.replace(/^bulk:/, '');
    const bulkFmt = format === 'csv' ? 'csv' : 'html';
    return downloadBulkReport(cleanId, bulkFmt);
  }

  let filename = sanitizeReportFilename(target, format, date, scanId);

  // 1. If a ready report URL matching the exact format is already passed in
  if (
    reportUrl &&
    format !== 'csv' &&
    format !== 'json' &&
    _urlMatchesFormat(reportUrl, format)
  ) {
    if (reportUrl.startsWith('http://') || reportUrl.startsWith('https://')) {
      _triggerDirectUrlDownload(reportUrl, filename);
    } else {
      await _downloadBlobAndSave(scanId, format, filename);
    }
    return;
  }

  // 2. Direct CSV/JSON exports: stream immediately from the server via blob
  if (format === 'csv' || format === 'json') {
    await _downloadBlobAndSave(scanId, format, filename);
    return;
  }

  // 3. For HTML / PDF / DOCX: Check if already ready in the specific format
  try {
    const initialStatus = await getReportStatus(scanId, format);
    if ((initialStatus as any)?.filename) {
      filename = (initialStatus as any).filename;
    }
    if (initialStatus.has_report && initialStatus.report_url && _urlMatchesFormat(initialStatus.report_url, format)) {
      if (initialStatus.report_url.startsWith('http://') || initialStatus.report_url.startsWith('https://')) {
        _triggerDirectUrlDownload(initialStatus.report_url, filename);
      } else {
        await _downloadBlobAndSave(scanId, format, filename);
      }
      return;
    }
  } catch {
    // Continue to trigger generation
  }

  // Trigger or reuse queue job for the specified format
  const genData = await generateReport(scanId, format);
  if ((genData as any)?.filename) {
    filename = (genData as any).filename;
  }
  if (genData.report_url && genData.status === 'READY' && _urlMatchesFormat(genData.report_url, format)) {
    if (genData.report_url.startsWith('http://') || genData.report_url.startsWith('https://')) {
      _triggerDirectUrlDownload(genData.report_url, filename);
    } else {
      await _downloadBlobAndSave(scanId, format, filename);
    }
    return;
  }

  // Poll for job completion
  const MAX_POLLS = 20;
  const POLL_INTERVAL_MS = 2000;

  for (let i = 0; i < MAX_POLLS; i++) {
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    try {
      const pollStatus = await getReportStatus(scanId, format);
      if ((pollStatus as any)?.filename) {
        filename = (pollStatus as any).filename;
      }
      const s = (pollStatus.status || '').toUpperCase();
      if (s === 'READY' && pollStatus.report_url && _urlMatchesFormat(pollStatus.report_url, format)) {
        if (pollStatus.report_url.startsWith('http://') || pollStatus.report_url.startsWith('https://')) {
          _triggerDirectUrlDownload(pollStatus.report_url, filename);
        } else {
          await _downloadBlobAndSave(scanId, format, filename);
        }
        return;
      }
      if (s === 'FAILED') {
        throw new Error('Report generation failed. Please retry.');
      }
      if (s === 'BLOCKED') {
        throw new Error('Report generation was blocked by policy or entitlement limit.');
      }
    } catch (pollErr: any) {
      if (pollErr.message?.includes('failed') || pollErr.message?.includes('blocked')) {
        throw pollErr;
      }
    }
  }

  throw new Error(`Report generation is currently in progress (${genData.status || 'QUEUED'}). Please check back in a few moments.`);
}

function _triggerDirectUrlDownload(url: string, filename: string): void {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * Retrieve full scan report data for dashboard view using authoritative V2 scan & finding APIs.
 * Eliminates legacy /api/v1/reports/{id} calls.
 */
export async function getScanReport(scanId: string): Promise<ScanReportData> {
  const [scan, findingsRes, statusRes] = await Promise.all([
    getScan(scanId),
    getScanFindings(scanId, { limit: 500 }),
    getReportStatus(scanId).catch(() => null),
  ]);

  const findingsList: ReportFinding[] = (findingsRes.items ?? []).map((f) => ({
    id: f.id,
    tool: f.tool,
    severity: String(f.severity),
    title: f.title,
    description: f.description ?? '',
    evidence: f.evidence ?? '',
    status: String(f.status),
    notes: (f as any).notes ?? null,
    is_false_positive: String(f.status).toLowerCase() === 'false_positive',
    created_at: f.created_at,
    cvss_score: (f as any).cvss_score ?? null,
    cvss_vector: (f as any).cvss_vector ?? null,
    cwe_id: (f as any).cwe_id ?? null,
    owasp_category: (f as any).owasp_category ?? null,
    cve_ids: Array.isArray((f as any).cve_ids) ? (f as any).cve_ids : [],
    occurrence_count: (f as any).occurrence_count ?? 1,
    first_seen: (f as any).first_seen ?? f.created_at,
    last_seen: (f as any).last_seen ?? f.created_at,
    remediation:
      typeof f.ai_remediation === 'string'
        ? f.ai_remediation
        : f.ai_remediation && typeof f.ai_remediation === 'object' && 'remediation' in f.ai_remediation
        ? String((f.ai_remediation as Record<string, unknown>).remediation ?? '')
        : null,
  }));

  const scanSev = (scan as any).findings_by_severity;
  const severityCounts = {
    critical: typeof scanSev?.critical === 'number' ? scanSev.critical : 0,
    high: typeof scanSev?.high === 'number' ? scanSev.high : 0,
    medium: typeof scanSev?.medium === 'number' ? scanSev.medium : 0,
    low: typeof scanSev?.low === 'number' ? scanSev.low : 0,
    info: typeof scanSev?.info === 'number' ? scanSev.info : 0,
  };

  const findingsByTool: Record<string, ReportFinding[]> = {};
  const useComputedSev = !scanSev || Object.values(severityCounts).every((v) => v === 0);

  for (const finding of findingsList) {
    const sev = finding.severity?.toLowerCase() as keyof typeof severityCounts;
    if (useComputedSev && sev in severityCounts) {
      severityCounts[sev] += 1;
    }
    const tool = finding.tool || 'unknown';
    if (!findingsByTool[tool]) {
      findingsByTool[tool] = [];
    }
    findingsByTool[tool].push(finding);
  }

  const toolRawOutputs = (scan as any).tool_raw_outputs || {};

  return {
    scan_id: scan.id,
    target: scan.target,
    tools: scan.tools ?? [],
    status: scan.status,
    preset: (scan as any).preset ?? null,
    scan_mode: (scan as any).scan_mode ?? null,
    findings_count: (scan as any).findings_count ?? findingsRes.total ?? findingsList.length,
    created_at: scan.created_at,
    started_at: scan.started_at,
    completed_at: scan.completed_at,
    report_generated_at: statusRes?.report_generated_at ?? scan.report_generated_at ?? null,
    has_report: statusRes?.has_report ?? Boolean(scan.report_path),
    report_url: statusRes?.report_url ?? null,
    ai_insights: scan.ai_insights ?? null,
    compliance_insight: (scan as any).compliance_insight ?? null,
    severity_counts: severityCounts,
    findings_by_tool: findingsByTool,
    findings: findingsList,
    tool_raw_outputs: toolRawOutputs,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// BULK REPORTS (V2)
// ─────────────────────────────────────────────────────────────────────────────

export async function getBulkReport(bulkScanId: string): Promise<BulkScanReport> {
  const res = await ptkClient.get(`/api/v2/bulk-scans/${encodeURIComponent(bulkScanId)}/report`);
  return res.data?.data ?? res.data;
}

export async function downloadBulkReport(bulkScanId: string, format: 'csv' | 'html'): Promise<void> {
  const res = await ptkClient.get(`/api/v2/bulk-scans/${encodeURIComponent(bulkScanId)}/export`, {
    params: { format },
    responseType: 'blob',
    timeout: 120_000,
  });
  const disposition = res.headers['content-disposition'] ?? '';
  const match = disposition.match(/filename="?([^";\s]+)"?/);
  const filename = match ? match[1] : `bulk_${bulkScanId.slice(-8)}_report.${format}`;
  _triggerDownload(res.data, filename, res.headers['content-type'] as string | undefined);
}

async function _extractAndThrowBlobError(err: any): Promise<never> {
  if (err?.response?.data instanceof Blob) {
    try {
      const text = await err.response.data.text();
      const parsed = JSON.parse(text);
      const detail = parsed?.error?.detail || parsed?.detail || parsed?.message;
      if (detail) {
        throw new Error(detail);
      }
    } catch (parseErr) {
      if (parseErr instanceof Error && parseErr.message && !parseErr.message.includes('JSON')) {
        throw parseErr;
      }
    }
  }
  throw new Error(extractApiError(err, 'Download failed'));
}

function _triggerDownload(blob: Blob, filename: string, contentType?: string) {
  const url = window.URL.createObjectURL(new Blob([blob], { type: contentType }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────────────────────
// SHORT SHAREABLE LINKS (V2)
// ─────────────────────────────────────────────────────────────────────────────

export interface ReportShareItem {
  id: string;
  token: string;
  short_url: string;
  format: string;
  is_active: boolean;
  is_password_protected: boolean;
  views_count: number;
  expires_at: string | null;
  last_accessed_at: string | null;
  created_at: string | null;
  created_by?: string;
}

export interface ReportShareAccessLogItem {
  id: string;
  share_id: string;
  token: string;
  scan_id: string;
  org_id: string;
  ip_address: string;
  user_agent: string | null;
  referer: string | null;
  status_code: number;
  status_text: string | null;
  created_at: string | null;
}

export async function createReportShareLink(
  scanId: string,
  options: {
    format?: 'html' | 'pdf';
    expiresInDays?: number;
    password?: string;
  } = {}
): Promise<{
  token: string;
  short_url: string;
  format: string;
  is_password_protected: boolean;
  expires_at: string | null;
}> {
  const res = await ptkClient.post(`/api/v2/scans/${encodeURIComponent(scanId)}/share`, {
    format: options.format || 'html',
    expires_in_days: options.expiresInDays ?? 7,
    password: options.password || undefined,
  });
  // ptkClient automatically unwraps response.data = { ...body.data }
  const data = res.data?.data ?? res.data;
  return data;
}

export async function getScanReportShares(scanId: string): Promise<ReportShareItem[]> {
  const res = await ptkClient.get(`/api/v2/scans/${encodeURIComponent(scanId)}/shares`);
  // Handle both auto-unwrapped { shares: [...] } and raw Axios response { data: { data: { shares: [...] } } }
  const shares = res.data?.shares ?? res.data?.data?.shares ?? (Array.isArray(res.data) ? res.data : []);
  return shares;
}

export async function revokeReportShareLink(token: string, permanent: boolean = false): Promise<void> {
  await ptkClient.delete(`/api/v2/reports/share/${encodeURIComponent(token)}`, {
    params: permanent ? { permanent: true } : undefined,
  });
}

export async function getScanShareAccessLogs(
  scanId: string,
  token?: string
): Promise<{ logs: ReportShareAccessLogItem[]; total_count: number }> {
  const params: Record<string, string> = {};
  if (token) params.token = token;
  const res = await ptkClient.get(`/api/v2/scans/${encodeURIComponent(scanId)}/shares/logs`, {
    params,
  });
  const data = res.data?.data ?? res.data;
  return {
    logs: data?.logs ?? [],
    total_count: data?.total_count ?? (data?.logs?.length || 0),
  };
}

export async function getSingleShareAccessLogs(
  token: string
): Promise<{ token: string; views_count: number; logs: ReportShareAccessLogItem[] }> {
  const res = await ptkClient.get(`/api/v2/reports/share/${encodeURIComponent(token)}/logs`);
  const data = res.data?.data ?? res.data;
  return {
    token: data?.token ?? token,
    views_count: data?.views_count ?? 0,
    logs: data?.logs ?? [],
  };
}

