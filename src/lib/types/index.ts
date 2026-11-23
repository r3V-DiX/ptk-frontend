// src/lib/types/index.ts
// Shared types used across features

// ── Scan Origin ───────────────────────────────────────────────────────────────
export type ScanOrigin = 'manual' | 'bulk' | 'scheduled';

// ── Scan Status ───────────────────────────────────────────────────────────────
// All states the backend can return (see app/models/scan.py ScanStatus enum).
// Backend returns UPPERCASE — use-scan-polling normalises to lowercase via .toLowerCase().
export type ScanStatus =
  | 'queued'
  | 'initializing'
  | 'running'
  | 'merging'
  | 'cancelling'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'timeout';

// ── Finding Severity ──────────────────────────────────────────────────────────
export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

// ── Finding Status ────────────────────────────────────────────────────────────
export type FindingStatus = 'open' | 'fixed' | 'accepted_risk' | 'false_positive';

// ── Bulk Scan Status ──────────────────────────────────────────────────────────
export type BulkScanStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

// ── Scan Info (attached to every finding) ────────────────────────────────────
export interface ScanInfo {
    scan_id:       string;
    target:        string;
    bulk_scan_id:  string | null;
    parent_target: string | null;
    scan_origin:   ScanOrigin;
    is_scheduled:  boolean;
    tools:         string[];
    scan_date:     string | null;
    status:        ScanStatus;
}

// ── Finding Assignment ────────────────────────────────────────────────────────
// Serialized from finding.to_dict() → assigned_to / assigned_by blocks.
export interface FindingAssignee {
    id:    string;
    name:  string;
    email: string;
}

export interface FindingAssigner {
    id:   string;
    name: string;
}

// ── Finding ───────────────────────────────────────────────────────────────────
export interface Finding {
    id:                    string;
    scan_id:               string;
    tool:                  string;
    severity:              FindingSeverity;
    title:                 string;
    description:           string | null;
    evidence:              string | null;
    meta_info:             Record<string, unknown> | null;
    status:                FindingStatus;
    notes:                 string | null;
    is_false_positive:     boolean;
    false_positive_reason: string | null;
    created_at:            string;
    updated_at:            string | null;
    first_seen:            string | null;
    last_seen:             string | null;
    occurrence_count:      number;
    target?:               string;
    origin?:               ScanOrigin;
    scan_origin?:          ScanOrigin;
    is_scheduled?:         boolean;
    compliance_tags_count?: number;
    scan_info:             ScanInfo;
    ai_remediation?: {
        // Structured shape (current — from AI remediation service)
        what_it_means?: string;
        steps?:         string[];
        verify?:        string;
        docker_note?:   string | null;
        // Legacy flat shape (pre-structured; may exist in older cached results)
        text?:          string;
        // Always present in both shapes
        generated_at:   string;
        model:          string;
    } | null;
    excluded?: boolean;
    // Both forms are returned by backend to_dict()
    excluded_from_report?: boolean;
    include_in_report?:    boolean;
    cwe_id?:           string | null;
    owasp_category?:   string | null;
    cvss_score?:       number | null;
    cvss_vector?:      string | null;
    cve_ids?:          string[] | null;
    compliance_tags?:  ComplianceTag[];
    // Severity override (set by triage rules or manual override)
    severity_override?:  string | null;
    severity_rule_id?:   string | null;
    effective_severity?: FindingSeverity;
    // Dedup/recurrence tracking
    reopen_count?:  number;
    reopened_at?:   string | null;
    // Internal notes visible to testers only
    tester_notes?:   string | null;
    // Engagement context (optional link for reporting)
    engagement_id?:  string | null;
    // Legacy flat retest fields on Finding (NOT authoritative — see FindingRetest for history)
    retested_at?:    string | null;
    retest_result?:  string | null;
    retested_by?:    string | null;
    // Assignment
    assigned_to?:    FindingAssignee | null;
    assigned_by?:    FindingAssigner | null;
    assigned_at?:    string | null;
}

// ── Finding Comment ───────────────────────────────────────────────────────────
// Serialized from FindingComment.to_dict(user=...) in finding_comment.py

export interface FindingCommentAuthor {
    id:    string;
    name:  string | null;
    email: string | null;
}

export interface FindingComment {
    id:         string;
    finding_id: string;
    comment:    string;
    user:       FindingCommentAuthor;
    edited:     boolean;
    created_at: string | null;
    updated_at: string | null;
}

// ── Finding Retest ────────────────────────────────────────────────────────────
// Serialized from FindingRetest.to_dict() in finding_retest.py
// Status machine: PENDING → ASSIGNED → IN_PROGRESS → COMPLETED | CANCELLED
// Result (set only on COMPLETED): PASS | FAIL | PARTIAL | NOT_REPRODUCIBLE

export type FindingRetestStatus =
    | 'PENDING'
    | 'ASSIGNED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'CANCELLED';

export type FindingRetestResult =
    | 'PASS'
    | 'FAIL'
    | 'PARTIAL'
    | 'NOT_REPRODUCIBLE';

export interface FindingRetest {
    id:           string;
    finding_id:   string;
    status:       FindingRetestStatus;
    result:       FindingRetestResult | null;
    notes:        string | null;
    // Plain user ID strings (not objects — users live in shared-service DB)
    requested_by: string;
    assigned_to:  string | null;
    retested_by:  string | null;
    requested_at: string | null;
    assigned_at:  string | null;
    started_at:   string | null;
    completed_at: string | null;
    created_at:   string | null;
    updated_at:   string | null;
}

// ── Paginated Finding Comments ────────────────────────────────────────────────
export interface PaginatedFindingComments {
    items:    FindingComment[];
    total:    number;
    limit:    number;
    offset:   number;
    has_more?: boolean;
}

// ── Paginated Finding Retests ─────────────────────────────────────────────────
export interface PaginatedFindingRetests {
    items:    FindingRetest[];
    total:    number;
    limit:    number;
    offset:   number;
    has_more?: boolean;
}

// ── Compliance ────────────────────────────────────────────────────────────────
export interface ComplianceTag {
    framework: string;
    name:      string;
    short:     string;
    color:     string;
    req:       string;
    title:     string;
}

export interface ComplianceRequirement {
    req:          string;
    title:        string;
    finding_count: number;
    finding_ids:  string[];
}

export interface ComplianceFrameworkSummary {
    name:            string;
    short:           string;
    color:           string;
    unique_findings: number;
    requirements:    ComplianceRequirement[];
}

export interface ComplianceTrendPoint {
    scan_id:      string;
    completed_at: string | null;
    pct:          number;
    affected:     number;
    total:        number;
    is_current:   boolean;
}

export interface ComplianceAiInsight {
    bullets:   [string, string, string];
    fix_first: string;
}

export interface ComplianceSummary {
    total_affected_findings: number;
    total_findings:          number;
    ai_insight?:             ComplianceAiInsight;
    owasp?:                  ComplianceFrameworkSummary;
    pci:                     ComplianceFrameworkSummary;
    iso:                     ComplianceFrameworkSummary;
    soc2:                    ComplianceFrameworkSummary;
}

// ── Scan ──────────────────────────────────────────────────────────────────────
export interface Scan {
    id:           string;
    target:       string;
    tools:        string[];
    status:       ScanStatus;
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
    tool_statuses?:      Record<string, string> | null;
    report_path:         string | null;
    report_generated_at: string | null;
}

// ── Bulk Scan ─────────────────────────────────────────────────────────────────
export interface BulkScan {
    id:                string;
    status:            BulkScanStatus;
    tools:             string[];
    targets?:          string[];
    total_targets:     number;
    completed_targets: number;
    failed_targets:    number;
    progress_percent:  number;
    total_findings:    number;
    parent_target:     string | null;
    parent_scan_id:    string | null;
    task_id:           string | null;
    created_at:        string | null;
    started_at:        string | null;
    completed_at:      string | null;
    error:             string | null;
}

// ── Child Scan Summary ────────────────────────────────────────────────────────
export interface ChildScan {
    id:              string;
    bulk_scan_id:    string;
    target:          string;
    status:          ScanStatus;
    findings_count:  number;
    error:           string | null;
    started_at:      string | null;
    completed_at:    string | null;
    tool_statuses?:  Record<string, string> | null;
    tools?:          string[];
    tool_errors?:    Record<string, string> | null;
    duration_seconds?: number | null;
    scan_id?:        string;
}

// ── Bulk Scan Report ──────────────────────────────────────────────────────────
export interface BulkScanReport {
    bulk_scan_id:        string;
    parent_target:       string | null;
    tools:               string[];
    total_findings:      number;
    severity_summary:    Record<FindingSeverity, number>;
    targets:             string[];
    findings_by_target:  Record<string, Finding[]>;
    findings_flat:       Finding[];
    completed_at:        string | null;
    generated_at:        string;
}

// ── Paginated responses ───────────────────────────────────────────────────────

// ptkClient interceptor flattens paginated responses to this shape:
// { items: Finding[], total: number, limit: number, offset: number, has_more: boolean }
export interface PaginatedFindings {
    items:     Finding[];
    total:     number;
    limit:     number;
    offset:    number;
    has_more?: boolean;
}

export interface PaginatedScans {
    total:  number;
    limit:  number;
    offset: number;
    scans:  Scan[];
}

// ── Scan Diff ─────────────────────────────────────────────────────────────────
export interface ScanDiff {
    has_previous:   boolean;
    scan_id:        string;
    prev_scan_id:   string | null;
    prev_scan_date: string | null;
    new:            Finding[];
    fixed:          Finding[];
    recurring:      Finding[];
    summary: {
        new:       number;
        fixed:     number;
        recurring: number;
    };
}

export interface PaginatedBulkScans {
    total:       number;
    limit:       number;
    offset:      number;
    bulk_scans:  BulkScan[];
}