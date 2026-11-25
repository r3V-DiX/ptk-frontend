// Path: src/features/bulk-scans/types.ts
// Authoritative V2 Bulk Scans domain types (FE-V2-BULK-SCANS-1)

import type { Finding } from '@/features/findings/services/findings.service';

export type BulkScanStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface BulkScanItem {
    id: string;
    user_id?: string;
    org_id?: string;
    org_name?: string | null;
    is_personal?: boolean;
    org_mismatch?: boolean;
    created_by?: string;
    status: BulkScanStatus | string;
    total_targets: number;
    completed_targets: number;
    failed_targets: number;
    remaining_targets: number;
    progress_percent: number;
    total_findings: number;
    tools: string[];
    targets?: string[];
    options?: Record<string, any>;
    target_source?: string;
    parent_target?: string | null;
    parent_scan_id?: string | null;
    created_at: string;
    started_at?: string | null;
    completed_at?: string | null;
    task_id?: string | null;
    schedule_id?: string | null;
    schedule_label?: string | null;
    schedule_target?: string | null;
}

export interface ChildScanSummary {
    id: string;
    bulk_scan_id: string;
    target: string;
    status: string;
    findings_count: number;
    error?: string | null;
    started_at?: string | null;
    completed_at?: string | null;
    duration_seconds?: number | null;
    tools: string[];
    preset?: string | null;
    /** Live execution detail returned with each child, so no per-child request is needed. */
    progress_percent?: number;
    current_tool?: string | null;
    tool_statuses?: Record<string, unknown> | null;
    /** AI Finding Consolidation state. null/undefined = not recorded (older scans). */
    ai_consolidation?: AiConsolidationState | null;
}

export type AiConsolidationState = 'pending' | 'running' | 'done' | 'skipped' | 'failed' | 'timeout';

export interface BulkScanDetail extends BulkScanItem {
    child_scans_total: number;
    child_scans: ChildScanSummary[];
    scans?: ChildScanSummary[]; // Backward compatibility alias
}

export interface BulkScanStatusData {
    id: string;
    status: BulkScanStatus | string;
    total_targets: number;
    completed_targets: number;
    failed_targets: number;
    remaining_targets: number;
    progress_percent: number;
    total_findings: number;
    error?: string | null;
}

export interface BulkScanListParams {
    limit?: number;
    offset?: number;
    status?: string;
}

export interface CreateBulkScanPayload {
    targets: string[];
    tools: string[];
    options?: Record<string, any>;
    parent_target?: string;
    parent_scan_id?: string;
    group_id?: string;
}

export interface BulkScanCreateResponse {
    id: string;
    bulk_scan_id?: string;
    status: string;
    total_targets: number;
    tools: string[];
    created_at: string;
    parent_target?: string | null;
    parent_scan_id?: string | null;
    message: string;
    task_id?: string;
    estimate?: Record<string, any>;
}

export interface BulkScanCancelResponse {
    bulk_scan_id: string;
    status: string;
    children_cancelled: number;
    warning?: string | null;
}

export interface BulkScanDeleteResponse {
    deleted: boolean;
    bulk_scan_id: string;
    scans_deleted: number;
}

export interface BulkScanReportSeveritySummary {
    critical?: number;
    high?: number;
    medium?: number;
    low?: number;
    info?: number;
}

export interface BulkScanReportTargetFinding {
    id: string;
    title: string;
    severity: string;
    tool: string;
    status: string;
    cve_ids?: string[];
    cwe_id?: string | null;
    description?: string | null;
    remediation?: string | null;
    ai_remediation?: any;
}

export interface BulkScanReportTargetItem {
    target: string;
    scan_id: string;
    status: string;
    findings_count: number;
    findings: BulkScanReportTargetFinding[];
}

export interface BulkScanReportData {
    bulk_scan_id: string;
    status: string;
    created_at: string;
    completed_at?: string | null;
    total_targets: number;
    total_findings: number;
    severity_summary: BulkScanReportSeveritySummary;
    targets: BulkScanReportTargetItem[];
    child_scans?: ChildScanSummary[];
}

export interface PaginatedResult<T> {
    items: T[];
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
}
