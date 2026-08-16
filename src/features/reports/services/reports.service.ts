import { ptkClient } from '@/lib/api/client';
import type { BulkScanReport } from '@/lib/types';

export type ReportFormat = 'html' | 'pdf' | 'csv';

export interface ReportFinding {
    id:                string;
    tool:              string;
    severity:          string;
    title:             string;
    description:       string;
    evidence:          string;
    status:            string;
    notes:             string | null;
    is_false_positive: boolean;
    created_at:        string | null;
}

export interface ScanReportData {
    scan_id:             string;
    target:              string;
    tools:               string[];
    status:              string;
    findings_count:      number;
    created_at:          string | null;
    started_at:          string | null;
    completed_at:        string | null;
    report_generated_at: string | null;
    has_report:          boolean;
    ai_insights?:        unknown | null;
    severity_counts: {
        critical: number; high: number; medium: number; low: number; info: number;
    };
    findings_by_tool: Record<string, ReportFinding[]>;
    findings:         ReportFinding[];
    tool_raw_outputs?: Record<string, string>;
}

// ─────────────────────────────────────────────────────────────────────────────
// DOWNLOAD  — one function, any format
// ─────────────────────────────────────────────────────────────────────────────

export async function downloadReport(scanId: string, format: ReportFormat): Promise<void> {
    const res = await ptkClient.get(`/api/v1/reports/${scanId}/download`, {
        params:       { format },
        responseType: 'blob',
        timeout:      120_000,
    });

    const disposition = res.headers['content-disposition'] ?? '';
    const match       = disposition.match(/filename="?([^";\s]+)"?/);
    const ext         = format === 'html' ? 'html' : format === 'pdf' ? 'pdf' : 'csv';
    const filename    = match ? match[1] : `report_${scanId.slice(-8)}.${ext}`;

    _triggerDownload(res.data, filename, res.headers['content-type']);
}

// ─────────────────────────────────────────────────────────────────────────────
// JSON report data (for interactive dashboard view — not a file download)
// ─────────────────────────────────────────────────────────────────────────────

export async function getScanReport(scanId: string, includeRaw = false): Promise<ScanReportData> {
    const res = await ptkClient.get(`/api/v1/reports/${scanId}`, {
        params: includeRaw ? { include_raw: true } : undefined,
    });
    return res.data?.data ?? res.data;
}

// ─────────────────────────────────────────────────────────────────────────────
// BULK reports
// ─────────────────────────────────────────────────────────────────────────────

export async function getBulkReport(bulkScanId: string): Promise<BulkScanReport> {
    const res = await ptkClient.get(`/api/v2/bulk-scans/${bulkScanId}/report`);
    return res.data?.data ?? res.data;
}

export async function downloadBulkReport(bulkScanId: string, format: 'csv' | 'html'): Promise<void> {
    const res = await ptkClient.get(`/api/v2/bulk-scans/${bulkScanId}/export`, {
        params:       { format },
        responseType: 'blob',
        timeout:      120_000,
    });
    const disposition = res.headers['content-disposition'] ?? '';
    const match       = disposition.match(/filename="?([^";\s]+)"?/);
    const filename    = match ? match[1] : `bulk_${bulkScanId.slice(-8)}_report.${format}`;
    _triggerDownload(res.data, filename, res.headers['content-type']);
}

// ─────────────────────────────────────────────────────────────────────────────
// INTERNAL
// ─────────────────────────────────────────────────────────────────────────────

function _triggerDownload(blob: Blob, filename: string, contentType?: string) {
    const url = window.URL.createObjectURL(new Blob([blob], { type: contentType }));
    const a   = document.createElement('a');
    a.href     = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}
