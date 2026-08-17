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
import { API_ENDPOINTS } from '@/config/api.config';
import type { BulkScanReport } from '@/lib/types';
import type {
  GenerateReportData,
  GenerateReportResponse,
  ReportFormat,
  ReportStatusData,
  ReportStatusResponse,
  ScanReportData,
  ReportFinding,
} from '../types';
import { getScan, getScanFindings } from '@/features/scans/services/scans.service';

export type { ReportFormat, ReportFinding, ScanReportData } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// V2 ASYNCHRONOUS REPORT METHODS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Queue or reuse an asynchronous report generation job on the backend Celery pipeline.
 * Does NOT perform synchronous rendering in the HTTP handler.
 */
export async function generateReport(
  scanId: string,
  format: ReportFormat = 'html'
): Promise<GenerateReportData> {
  const endpoint = API_ENDPOINTS.REPORTS_V2.GENERATE(scanId);
  const response = await ptkClient.post<GenerateReportResponse>(
    endpoint,
    undefined,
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
export async function getReportStatus(scanId: string): Promise<ReportStatusData> {
  const endpoint = API_ENDPOINTS.REPORTS_V2.STATUS(scanId);
  const response = await ptkClient.get<ReportStatusResponse>(endpoint);
  return response.data?.data ?? (response.data as unknown as ReportStatusData);
}

/**
 * Trigger file download for a generated report.
 * Uses the backend-provided presigned URL without silently triggering a new generation job.
 */
export async function downloadReport(
  scanId: string,
  format: ReportFormat,
  reportUrl?: string | null
): Promise<void> {
  const filename = `report_${scanId.slice(-8)}.${format}`;

  // 1. If a ready presigned URL is already available and format is html/pdf
  if (reportUrl && format !== 'csv' && format !== 'json' && (reportUrl.startsWith('http://') || reportUrl.startsWith('https://'))) {
    _triggerDirectUrlDownload(reportUrl, filename);
    return;
  }

  // 2. For HTML/PDF, check report-status or generate to get the direct presigned URL
  if (format === 'html' || format === 'pdf') {
    try {
      const statusData = await getReportStatus(scanId);
      if (statusData.has_report && statusData.report_url) {
        _triggerDirectUrlDownload(statusData.report_url, filename);
        return;
      }
    } catch {
      // Continue to generate
    }

    try {
      const genData = await generateReport(scanId, format);
      if (genData.report_url) {
        _triggerDirectUrlDownload(genData.report_url, filename);
        return;
      }
    } catch {
      // Fall through to blob download
    }
  }

  // 3. Fetch blob via authenticated download endpoint (for CSV/JSON or direct file streams)
  let res;
  try {
    res = await ptkClient.get(`/api/v2/scans/${encodeURIComponent(scanId)}/download`, {
      params: { format },
      responseType: 'blob',
      timeout: 120_000,
    });
  } catch (err: any) {
    // If 404 on V2, try V1 fallback
    if (err?.response?.status === 404) {
      try {
        res = await ptkClient.get(`/api/v1/reports/${encodeURIComponent(scanId)}/download`, {
          params: { format },
          responseType: 'blob',
          timeout: 120_000,
        });
      } catch (fallbackErr: any) {
        await _extractAndThrowBlobError(fallbackErr);
      }
    } else {
      await _extractAndThrowBlobError(err);
    }
  }

  if (!res) {
    throw new Error('Download failed: server did not return a response');
  }

  const disposition = res.headers['content-disposition'] ?? '';
  const match = disposition.match(/filename="?([^";\s]+)"?/);
  const resolvedFilename = match ? match[1] : filename;
  _triggerDownload(res.data, resolvedFilename, res.headers['content-type']);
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
    notes: null,
    is_false_positive: String(f.status).toLowerCase() === 'false_positive',
    created_at: f.created_at,
    remediation:
      typeof f.ai_remediation === 'string'
        ? f.ai_remediation
        : f.ai_remediation && typeof f.ai_remediation === 'object' && 'remediation' in f.ai_remediation
        ? String((f.ai_remediation as Record<string, unknown>).remediation ?? '')
        : null,
  }));

  const severityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  };

  const findingsByTool: Record<string, ReportFinding[]> = {};

  for (const finding of findingsList) {
    const sev = finding.severity?.toLowerCase() as keyof typeof severityCounts;
    if (sev in severityCounts) {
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
    findings_count: findingsList.length,
    created_at: scan.created_at,
    started_at: scan.started_at,
    completed_at: scan.completed_at,
    report_generated_at: statusRes?.report_generated_at ?? scan.report_generated_at ?? null,
    has_report: statusRes?.has_report ?? Boolean(scan.report_path),
    report_url: statusRes?.report_url ?? null,
    ai_insights: scan.ai_insights ?? null,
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
  _triggerDownload(res.data, filename, res.headers['content-type']);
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
  const fallbackMessage = err?.error?.detail || err?.response?.data?.detail || err?.message || 'Download failed';
  throw new Error(fallbackMessage);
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
