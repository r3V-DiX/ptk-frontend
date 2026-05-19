import { ptkClient } from '@/lib/api/client';
import type { BulkScanReport } from '@/lib/types';

export type ExportFormat = 'pdf' | 'csv';

export interface ReportFinding {
    id:                    string;  // UUID string — was number
    tool:                  string;
    severity:              string;
    title:                 string;
    description:           string;
    evidence:              string;
    status:                string;
    notes:                 string | null;
    is_false_positive:     boolean;
    created_at:            string | null;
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
    ai_insights?:       unknown | null;
    severity_counts: {
        critical: number;
        high:     number;
        medium:   number;
        low:      number;
        info:     number;
    };
    findings_by_tool:  Record<string, ReportFinding[]>;
    findings:          ReportFinding[];
    tool_raw_outputs?: Record<string, string>;
}

export interface ReportUrlResponse {
    scan_id:             string;
    report_url:          string | null;
    report_generated_at: string | null;
    expires_in_seconds:  number;
}

export async function getScanReport(scanId: string, includeRaw = false): Promise<ScanReportData> {
    const res = await ptkClient.get(`/api/v1/reports/${scanId}`, {
        params: includeRaw ? { include_raw: true } : undefined,
    });
    return res.data?.data ?? res.data;
}

export async function getReportUrl(scanId: string): Promise<ReportUrlResponse> {
    const res = await ptkClient.get(`/api/v1/reports/${scanId}/url`);
    const data = res.data?.data ?? res.data;
    return {
        scan_id:             scanId,
        report_url:          data.report_url ?? null,
        report_generated_at: data.report_generated_at ?? null,
        expires_in_seconds:  0,
    };
}
export async function getBulkReport(bulkScanId: string): Promise<BulkScanReport> {
    const res = await ptkClient.get(`/api/v1/bulk-scans/${bulkScanId}/report`);
    return res.data;
}

export async function exportScan(scanId: string, format: ExportFormat): Promise<void> {
    if (format === 'pdf') {
        const res = await ptkClient.get(`/api/v1/reports/${scanId}/export`, {
            params: { format: 'pdf' },
        });
        const url = res.data?.data?.report_url ?? res.data?.report_url;
        if (url) window.open(url, '_blank', 'noopener,noreferrer');
        return;
    }
    const res = await ptkClient.get(`/api/v1/reports/${scanId}/export`, {
        params: { format },
        responseType: 'blob',
    });
    const disposition = res.headers['content-disposition'] ?? '';
    const match = disposition.match(/filename="?([^";\s]+)"?/);
    const filename = match ? match[1] : `scan_${scanId.slice(-8)}_report.${format}`;
    _triggerDownload(res.data, filename, res.headers['content-type']);
}

export async function exportBulkScan(
    bulkScanId: string,
    format: 'csv' | 'html',
): Promise<void> {
    const res = await ptkClient.get(`/api/v1/bulk-scans/${bulkScanId}/export`, {
        params: { format },
        responseType: format === 'csv' ? 'blob' : 'text',
    });
    const disposition = res.headers['content-disposition'] ?? '';
    const match = disposition.match(/filename="?([^";\s]+)"?/);
    const filename = match
        ? match[1]
        : `bulk_${bulkScanId.slice(-8)}_report.${format}`;
    _triggerDownload(res.data, filename, res.headers['content-type']);
}

export async function viewHtmlReport(scanId: string): Promise<boolean> {
    const { report_url } = await getReportUrl(scanId);
    if (report_url) {
        window.open(report_url, '_blank', 'noopener,noreferrer');
        return true;
    }
    return false;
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