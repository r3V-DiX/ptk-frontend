// Path: src/features/scans/services/scans.service.ts
// Moved from src/lib/api/scans.ts
// CHANGE: import ptkClient (replaces apiClient — same PTK backend, port 8000)

import { ptkClient as apiClient } from '@/lib/api/client';
// aliased as apiClient so all existing call-sites below stay unchanged
import {
    getTool,
    getToolDefaults,
} from '@/lib/config/tools';

export type { ToolOptionsMap as ScanOptions } from '@/lib/config/tools';
import type { ToolOptionsMap as ScanOptions } from '@/lib/config/tools';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateScanRequest {
    target: string;
    tools: string[];
    options?: ScanOptions;
}

export interface ScanFinding {
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
    evidence?: string;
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

export interface Scan {
    id:           string;
    target:       string;
    tools:        string[];
    options?:     ScanOptions;
    status:       'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
    bulk_scan_id: string | null;
    progress: {
        percent:         number;
        current_tool:    string | null;
        completed_tools: number;
        total_tools:     number;
    };
    created_at:          string | null;
    started_at:          string | null;
    completed_at:        string | null;
    findings_count:      number;
    error:               string | null;
    tool_errors:         Record<string, string> | null;
    report_path:         string | null;
    report_generated_at: string | null;
}

export interface ScanListItem {
    id: string;
    target: string;
    tools: string[];
    status: Scan['status'];
    created_at: string;
    findings_count: number;
}

export interface PaginatedScans {
    items:    Scan[];
    total:    number;
    limit:    number;
    offset:   number;
    has_more: boolean;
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
    default: string | boolean | number;
    label?: string;
    desc?: string;
    choices?: ToolOptionChoice[];
    min?: number;
    max?: number;
}

export interface ToolSchema {
    tool_id: string;
    label: string;
    options: Record<string, ToolOptionDefinition>;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export function buildScanOptions(
    selectedTools: string[],
    userOptions: ScanOptions,
    includeDefaults = false,
): ScanOptions {
    const result: ScanOptions = {};
    for (const toolId of selectedTools) {
        const toolUserOpts = (userOptions as Record<string, Record<string, unknown>>)[toolId];
        if (includeDefaults) {
            const defaults = getToolDefaults(toolId);
            const merged = { ...defaults, ...(toolUserOpts ?? {}) };
            if (Object.keys(merged).length > 0) {
                (result as Record<string, unknown>)[toolId] = merged;
            }
        } else {
            if (toolUserOpts && Object.keys(toolUserOpts).length > 0) {
                (result as Record<string, unknown>)[toolId] = toolUserOpts;
            }
        }
    }
    return result;
}

export function validateScanOptions(tools: string[], options: ScanOptions): string[] {
    const errors: string[] = [];
    for (const toolId of tools) {
        const tool = getTool(toolId);
        const toolOpts = (options as Record<string, Record<string, unknown>>)[toolId];
        if (!tool || !toolOpts) continue;
        for (const [key, value] of Object.entries(toolOpts)) {
            const field = tool.fields.find(f => f.key === key);
            if (!field) { errors.push(`[${toolId}] Unknown option: ${key}`); continue; }
            if (field.type === 'select') {
                const valid = field.choices.some(c => c.value === value);
                if (!valid) errors.push(`[${toolId}] Invalid value for ${key}: "${value}"`);
            }
            if (field.type === 'number') {
                const num = Number(value);
                if (isNaN(num)) errors.push(`[${toolId}] ${key} must be a number`);
                else if (num < field.min) errors.push(`[${toolId}] ${key} must be >= ${field.min}`);
                else if (num > field.max) errors.push(`[${toolId}] ${key} must be <= ${field.max}`);
            }
        }
    }
    return errors;
}

// ─────────────────────────────────────────────────────────────────────────────
// API FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

export async function createScan(payload: CreateScanRequest): Promise<Scan> {
    const response = await apiClient.post<Scan>('/api/v1/scans', payload);
    return response.data;
}

export async function getScan(scanId: string): Promise<Scan> {
    const response = await apiClient.get<Scan>(`/api/v1/scans/${scanId}`);
    return response.data;
}

export async function listScans(params?: {
    offset?:        number;
    limit?:         number;
    status?:        Scan['status'];
    target?:        string;
    engagement_id?: string;
    unlinked?:      boolean;
}): Promise<PaginatedScans> {
    const response = await apiClient.get<PaginatedScans>('/api/v1/scans', { params });
    return response.data;
}

export async function deleteScan(scanId: string): Promise<void> {
    await apiClient.delete(`/api/v1/scans/${scanId}`);
}

export async function getScanToolsSchema(): Promise<ToolSchema[]> {
    const response = await apiClient.get<ToolSchema[]>('/api/v1/tools');
    return response.data;
}

export async function getToolSchema(toolId: string): Promise<ToolSchema | null> {
    try {
        const response = await apiClient.get<ToolSchema>(`/api/v1/tools/${toolId}`);
        return response.data;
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
        if (scan.status === 'completed' || scan.status === 'failed') return scan;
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
    high: 'var(--sev-high)',
    medium: 'var(--sev-medium)',
    low: 'var(--sev-low)',
    info: 'var(--sev-info)',
};

export const SEVERITY_LABELS: Record<Severity, string> = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    info: 'Info',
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
    const res = await apiClient.get(`/api/v1/scans/${scanId}/compliance`);
    return res.data?.data ?? res.data;
}

export async function getScanDiff(scanId: string) {
    const res = await apiClient.get(`/api/v1/scans/${scanId}/diff`);
    return (res.data?.data ?? res.data) as import('@/lib/types').ScanDiff;
}

export async function getComplianceTrend(scanId: string, limit = 8) {
    const res = await apiClient.get(`/api/v1/scans/${scanId}/compliance-trend`, { params: { limit } });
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
    await apiClient.patch(`/api/v1/findings/${findingId}/exclude`, { excluded });
}