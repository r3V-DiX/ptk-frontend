// Path: src/features/scans/services/scans.service.ts
// Authoritative V2 Scans service layer (FE-V2-SCANS-1)

import { ptkClient as apiClient } from '@/lib/api/client';
import {
    getTool,
    getToolDefaults,
} from '@/lib/config/tools';

export type { ToolOptionsMap as ScanOptions } from '@/lib/config/tools';
import type { ToolOptionsMap as ScanOptions } from '@/lib/config/tools';
import type { Finding } from '@/features/findings/services/findings.service';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateScanRequest {
    target:                  string;
    tools?:                  string[];
    preset?:                 string;
    target_id?:              string;
    options?:                ScanOptions;
    skip_unavailable_tools?: boolean;
}

export interface CreateAdaptiveScanRequest {
    target:     string;
    target_id?: string;
}

export interface ScanFinding {
    id?:          string;
    title:        string;
    description:  string;
    severity:     'critical' | 'high' | 'medium' | 'low' | 'info';
    evidence?:    string;
    tool?:        string;
    [key: string]: unknown;
}

export interface ScanResultEntry {
    metadata: {
        tool: string;
        target: string;
        started?: string;
        finished?: string;
        duration?: number;
        success: boolean;
        error?: string | null;
    };
    findings: ScanFinding[];
    raw?: string;
}

export interface ScanResults {
    [toolId: string]: ScanResultEntry[];
}

export interface ScanCapabilities {
    can_cancel:     boolean;
    can_delete:     boolean;
    can_retry:      boolean;
    can_report:     boolean;
    can_retest:     boolean;
    is_terminal:    boolean;
    is_active:      boolean;
}

export interface ScanLinks {
    self:            string;
    status:          string;
    findings:        string;
    report?:         string;
    report_status?:  string;
    insights?:       string;
    diff?:           string;
    compliance?:     string;
}

export interface Scan {
    id:                  string;
    scan_id?:            string; // backward-compatibility alias
    target:              string;
    tools:               string[];
    tools_used?:         string[]; // backward-compatibility alias
    preset?:             string | null;
    options?:            ScanOptions;
    status:              'queued' | 'initializing' | 'running' | 'cancelling' | 'cancelled' | 'completed' | 'failed' | 'timeout';
    bulk_scan_id?:       string | null;
    target_id?:          string | null;
    schedule_id?:        string | null;
    engagement_id?:      string | null;
    scan_mode?:          string | null;
    progress?: {
        percent:         number;
        current_tool:    string | null;
        completed_tools: number;
        total_tools:     number;
        tool_statuses?:  Record<string, { status: string; percent?: number; started_at?: string; completed_at?: string; error?: string }>;
    };
    capabilities?:       ScanCapabilities;
    links?:              ScanLinks;
    tool_statuses?:      Record<string, { status: string; percent?: number; started_at?: string; completed_at?: string; error?: string }>;
    created_at:          string | null;
    started_at:          string | null;
    completed_at:        string | null;
    findings_count:      number;
    duration_seconds?:   number | null;
    error:               string | null;
    tool_errors?:        Record<string, string> | null;
    report_path?:        string | null;
    report_generated_at?:string | null;
    ai_insights?:        unknown | null;
    skipped_tools?:      Array<{ tool: string; reason: string; status: string }>;
    warnings?:           string[];
}

export interface ScanListItem {
    id:             string;
    target:         string;
    tools:          string[];
    status:         Scan['status'];
    created_at:     string;
    findings_count: number;
}

export interface PaginatedScans {
    items:    Scan[];
    total:    number;
    limit:    number;
    offset:   number;
    has_more: boolean;
}

export interface ScanStatusResponse {
    id?:                  string;
    scan_id?:             string;
    target?:              string;
    status:               Scan['status'];
    progress?:            Scan['progress'];
    tool_statuses?:       Scan['tool_statuses'];
    capabilities?:        ScanCapabilities;
    error?:               string | null;
    report_generated_at?: string | null;
    findings_count?:      number;
}

export interface ScanPreset {
    id:                string;
    label?:            string;
    name?:             string;
    icon?:             string;
    description:       string;
    tools:             string[];
    estimated_minutes: number | null;
    tool_category?:    'fast' | 'medium' | 'slow' | null;
    best_for?:         string;
    recommended_for?:  string;
    max_targets?:      number | null;
}

export interface ScanStatsSummary {
    scans: {
        total:       number;
        completed:   number;
        failed:      number;
        queued:      number;
        running:      number;
        active:      number;
    };
    findings: {
        total:       number;
        critical:    number;
        high:        number;
        medium:      number;
        low:         number;
        info:        number;
    };
}

export interface ToolOptionChoice {
    value: string;
    label: string;
    desc: string;
    time: string;
    requires_root?: boolean;
}

export interface ToolOptionDefinition {
    type: 'select' | 'toggle' | 'number';
    label: string;
    desc: string;
    choices?: ToolOptionChoice[];
    default?: unknown;
    min?: number;
    max?: number;
}

export interface ToolSchema {
    id: string;
    name: string;
    category: string;
    description: string;
    options: Record<string, ToolOptionDefinition>;
}

// ─────────────────────────────────────────────────────────────────────────────
// VALIDATION HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function validateScanOptions(
    tools: string[],
    options: ScanOptions,
): string[] {
    const errors: string[] = [];
    for (const toolId of tools) {
        const tool = getTool(toolId);
        if (!tool) continue;
        const toolOpts = options[toolId] ?? {};
        for (const [key, value] of Object.entries(toolOpts)) {
            const field = tool.fields?.find(f => f.key === key);
            if (!field) { errors.push(`[${toolId}] Unknown option: ${key}`); continue; }
            if (field.type === 'select') {
                const valid = field.choices.some(c => c.value === value);
                if (!valid) errors.push(`[${toolId}] Invalid value for ${key}: "${value}"`);
            }
            if (field.type === 'number') {
                const num = Number(value);
                if (isNaN(num)) errors.push(`[${toolId}] ${key} must be a number`);
                else if (field.min !== undefined && num < field.min) errors.push(`[${toolId}] ${key} must be >= ${field.min}`);
                else if (field.max !== undefined && num > field.max) errors.push(`[${toolId}] ${key} must be <= ${field.max}`);
            }
        }
    }
    return errors;
}

// ─────────────────────────────────────────────────────────────────────────────
// API FUNCTIONS (V2-NATIVE)
// ─────────────────────────────────────────────────────────────────────────────

export async function createScan(payload: CreateScanRequest): Promise<Scan> {
    const response = await apiClient.post('/api/v2/scans', payload);
    const data = response.data?.data ?? response.data;
    const scan: Scan = {
        ...data,
        id: data.id ?? data.scan_id,
        status: (data.status as string)?.toLowerCase() ?? data.status,
    };
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ptk:scan-started', { detail: { scan } }));
    }
    return scan;
}

export async function createAdaptiveScan(payload: CreateAdaptiveScanRequest): Promise<Scan> {
    const response = await apiClient.post('/api/v2/scans/adaptive', payload);
    const data = response.data?.data ?? response.data;
    const scan: Scan = {
        ...data,
        id: data.id ?? data.scan_id,
        status: (data.status as string)?.toLowerCase() ?? data.status,
    };
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ptk:scan-started', { detail: { scan } }));
    }
    return scan;
}

export async function getScan(scanId: string): Promise<Scan> {
    const response = await apiClient.get(`/api/v2/scans/${scanId}`);
    const data = response.data?.data ?? response.data;
    return {
        ...data,
        id: data.id ?? data.scan_id ?? scanId,
        status: (data.status as string)?.toLowerCase() ?? data.status,
    };
}

export async function getScanStatus(scanId: string): Promise<ScanStatusResponse> {
    const response = await apiClient.get(`/api/v2/scans/${scanId}/status`);
    const data = response.data?.data ?? response.data;
    return {
        ...data,
        status: (data.status as string)?.toLowerCase() as Scan['status'],
    };
}

export async function listScans(params?: {
    offset?:        number;
    limit?:         number;
    status?:        string;
    target?:        string;
    target_id?:     string;
    engagement_id?: string;
    unlinked?:      boolean;
    preset?:        string;
    sort_by?:       string;
    sort_order?:    'asc' | 'desc';
}): Promise<PaginatedScans> {
    const response = await apiClient.get('/api/v2/scans', { params });
    const raw = response.data;
    const items: Scan[] = (Array.isArray(raw?.data) ? raw.data : raw?.data?.items ?? raw?.items ?? []).map((s: any) => ({
        ...s,
        id: s.id ?? s.scan_id,
        status: (s.status as string)?.toLowerCase() ?? s.status,
    }));
    const total: number = raw?.meta?.pagination?.total ?? raw?.data?.total ?? raw?.total ?? items.length;
    const limit: number = raw?.meta?.pagination?.limit ?? raw?.data?.limit ?? raw?.limit ?? (params?.limit ?? 50);
    const offset: number = raw?.meta?.pagination?.offset ?? raw?.data?.offset ?? raw?.offset ?? (params?.offset ?? 0);
    const has_more: boolean = raw?.meta?.pagination?.has_more ?? (offset + items.length < total);

    return { items, total, limit, offset, has_more };
}

export async function getScanFindings(
    scanId: string,
    params?: { limit?: number; offset?: number; severity?: string; status?: string },
): Promise<{ items: Finding[]; total: number }> {
    const response = await apiClient.get(`/api/v2/scans/${scanId}/findings`, { params });
    const raw = response.data;
    const items: Finding[] = Array.isArray(raw?.data) ? raw.data : raw?.data?.items ?? raw?.items ?? raw?.findings ?? [];
    const total: number = raw?.meta?.pagination?.total ?? raw?.data?.total ?? raw?.total ?? items.length;
    return { items, total };
}

export async function cancelScan(scanId: string): Promise<{ scan_id: string; previous_status: string; current_status: string; cancelled_by: string; revoke_failed: boolean }> {
    const response = await apiClient.post(`/api/v2/scans/${scanId}/cancel`);
    return response.data?.data ?? response.data;
}

export async function deleteScan(scanId: string): Promise<void> {
    await apiClient.delete(`/api/v2/scans/${scanId}`);
}

export async function generateScanReport(scanId: string): Promise<{ scan_id: string; report_url: string; generated_at: string | null }> {
    const response = await apiClient.post(`/api/v2/scans/${scanId}/generate-report`);
    return response.data?.data ?? response.data;
}

export async function getScanReportStatus(scanId: string): Promise<{
    scan_id: string;
    has_report: boolean;
    report_url: string | null;
    report_generated_at: string | null;
    findings_modified_after_report: boolean;
}> {
    const response = await apiClient.get(`/api/v2/scans/${scanId}/report-status`);
    return response.data?.data ?? response.data;
}

export async function getScanInsights(scanId: string): Promise<{
    status: 'ready' | 'pending' | 'unavailable' | 'not_ready';
    insights?: unknown;
    reason?: string;
    scan_status?: string;
}> {
    const response = await apiClient.get(`/api/v2/scans/${scanId}/insights`);
    return response.data?.data ?? response.data;
}

export async function regenerateScanInsights(scanId: string): Promise<{
    status: string;
    risk?: string;
}> {
    const response = await apiClient.post(`/api/v2/scans/${scanId}/regenerate-insights`);
    return response.data?.data ?? response.data;
}

export async function getScanPresets(): Promise<ScanPreset[]> {
    const response = await apiClient.get('/api/v2/scans/presets');
    const data = response.data?.data ?? response.data;
    return Array.isArray(data) ? data : data?.presets ?? [];
}

export async function getScanStatsSummary(): Promise<ScanStatsSummary> {
    const response = await apiClient.get('/api/v2/scans/stats/summary');
    return response.data?.data ?? response.data;
}

export async function getScanToolsSchema(): Promise<ToolSchema[]> {
    const response = await apiClient.get<any>('/api/v2/tools');
    const raw = response.data;
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.tools)) return raw.tools;
    if (raw && Array.isArray(raw.data?.tools)) return raw.data.tools;
    return [];
}

export async function getToolSchema(toolId: string): Promise<ToolSchema | null> {
    try {
        const response = await apiClient.get<any>(`/api/v2/tools/${toolId}`);
        const raw = response.data;
        return (raw?.data ?? raw) as ToolSchema;
    } catch {
        return null;
    }
}

export async function pollScanUntilComplete(
    scanId: string,
    onUpdate?: (scan: Scan) => void,
    intervalMs = 3000,
    timeoutMs = 10 * 60 * 1000,
): Promise<Scan> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        const scan = await getScan(scanId);
        onUpdate?.(scan);
        if (scan.status === 'completed' || scan.status === 'failed' || scan.status === 'cancelled') return scan;
        await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
    throw new Error(`Scan ${scanId} did not complete within ${timeoutMs / 1000}s`);
}

// ─────────────────────────────────────────────────────────────────────────────
// SEVERITY HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export type Severity = ScanFinding['severity'];

export const SEVERITY_ORDER: Severity[] = ['critical', 'high', 'medium', 'low', 'info'];

export const SEVERITY_COLORS: Record<Severity, string> = {
    critical: 'var(--sev-critical)',
    high:     'var(--sev-high)',
    medium:   'var(--sev-medium)',
    low:      'var(--sev-low)',
    info:     'var(--sev-info)',
};

export const SEVERITY_LABELS: Record<Severity, string> = {
    critical: 'Critical',
    high:     'High',
    medium:   'Medium',
    low:      'Low',
    info:     'Info',
};

export function countBySeverity(results: ScanResults): Record<Severity, number> {
    const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    for (const toolResults of Object.values(results)) {
        for (const entry of toolResults) {
            for (const finding of entry.findings) {
                const sev = finding.severity as Severity;
                if (sev in counts) counts[sev]++;
            }
        }
    }
    return counts;
}

export function getHighestSeverity(results: ScanResults): Severity | null {
    const counts = countBySeverity(results);
    for (const sev of SEVERITY_ORDER) {
        if (counts[sev] > 0) return sev;
    }
    return null;
}

export async function getComplianceSummary(scanId: string) {
    const res = await apiClient.get(`/api/v2/scans/${scanId}/compliance`);
    return res.data?.data ?? res.data;
}

export interface ScanLogsResponse {
    scan_id: string;
    status: string;
    current_tool?: string;
    progress_percent?: number;
    tools?: string[];
    tool_statuses?: Record<string, string>;
    raw_outputs?: Record<string, string>;
    tool_errors?: Record<string, string>;
    tool?: string;
    output?: string;
    error?: string;
    has_output?: boolean;
}

export async function getScanLogs(scanId: string, tool?: string): Promise<ScanLogsResponse> {
    const response = await apiClient.get(`/api/v2/scans/${scanId}/logs`, {
        params: tool ? { tool } : undefined,
    });
    return response.data?.data ?? response.data;
}

export async function getScanDiff(scanId: string) {
    const res = await apiClient.get(`/api/v2/scans/${scanId}/diff`);
    return (res.data?.data ?? res.data) as import('@/lib/types').ScanDiff;
}

export async function getComplianceTrend(scanId: string, limit = 8) {
    const res = await apiClient.get(`/api/v2/scans/${scanId}/compliance-trend`, { params: { limit } });
    return (res.data?.data ?? res.data) as import('@/lib/types').ComplianceTrendPoint[];
}

export function flattenFindings(results: ScanResults): Array<ScanFinding & { tool: string }> {
    const flat: Array<ScanFinding & { tool: string }> = [];
    for (const [toolId, toolResults] of Object.entries(results)) {
        for (const entry of toolResults) {
            for (const finding of entry.findings) {
                flat.push({ ...finding, tool: toolId });
            }
        }
    }
    flat.sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
    return flat;
}

export async function toggleFindingExclusion(
    findingId: string,
    excluded:  boolean,
): Promise<void> {
    await apiClient.patch(`/api/v2/findings/${findingId}/exclude`, { excluded });
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTED SINGLETON (scansAPI)
// ─────────────────────────────────────────────────────────────────────────────

export const scansAPI = {
    list:                listScans,
    getById:             getScan,
    getStatus:           getScanStatus,
    getLogs:             getScanLogs,
    getFindings:         getScanFindings,
    getPresets:          getScanPresets,
    getStatsSummary:     getScanStatsSummary,
    getDiff:             getScanDiff,
    getCompliance:       getComplianceSummary,
    getComplianceTrend:  getComplianceTrend,
    create:              createScan,
    createAdaptive:      createAdaptiveScan,
    cancel:              cancelScan,
    delete:              deleteScan,
    generateReport:      generateScanReport,
    getReportStatus:     getScanReportStatus,
    getInsights:         getScanInsights,
    regenerateInsights:  regenerateScanInsights,
};