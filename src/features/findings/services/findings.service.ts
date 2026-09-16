import { ptkClient, getApiBaseUrl } from '@/lib/api/client';
import { sessionStore } from '@/lib/store/sessionStore';
import { orgStore } from '@/lib/store/orgStore';
import type {
    Finding,
    FindingComment,
    FindingRetest,
    PaginatedFindings,
    PaginatedFindingComments,
    PaginatedFindingRetests,
    ScanOrigin,
} from '@/lib/types';

export type { Finding };

export interface FindingsFilters {
    severity?:    string;
    status?:      string;
    tool?:        string;
    target?:      string;
    scan_id?:     string;
    search?:      string;
    scan_origin?: ScanOrigin;
    date_from?:   string;
    date_to?:     string;
    sort_by?:     string;
    sort_order?:  'asc' | 'desc';
    offset?:      number;
    limit?:       number;
}

export interface FindingsSummary {
    total: number;
    by_severity: {
        critical: number;
        high: number;
        medium: number;
        low: number;
        info: number;
    };
    by_status: {
        open: number;
        fixed: number;
        accepted_risk: number;
        false_positive: number;
    };
    top_targets: { target: string; count: number }[];
    needs_attention: number;
}

export interface UpdateFindingPayload {
    status?: Finding['status'];
    notes?:  string;
}

// ── Assignment types ──────────────────────────────────────────────────────────

export interface AssignFindingPayload {
    assigned_to_id: string | null;  // null = unassign
}

// ── Comment types ─────────────────────────────────────────────────────────────

export interface CreateCommentPayload {
    comment: string;
}

export interface UpdateCommentPayload {
    comment: string;
}

// ── Retest types ──────────────────────────────────────────────────────────────

export interface RequestRetestPayload {
    notes?: string;
}

export interface AssignRetestPayload {
    assigned_to_id: string;
}

export interface CompleteRetestPayload {
    result: 'PASS' | 'FAIL' | 'PARTIAL' | 'NOT_REPRODUCIBLE';
    notes?: string;
}

export interface CancelRetestPayload {
    notes?: string;
}

// ── Remediation types ─────────────────────────────────────────────────────────

export interface RemediationResult {
    what_it_means?: string;
    steps?:         string[];
    verify?:        string;
    docker_note?:   string | null;
    generated_at:   string;
    model:          string;
    // legacy flat-text shape (pre-structured; kept for backwards compat with cached results)
    text?:          string;
}

export interface RemediationResponse {
    finding_id:  string;
    remediation: RemediationResult;
    cached:      boolean;
}

// ─────────────────────────────────────────────────────────────────────────────

export const findingsAPI = {

    list: async (filters?: FindingsFilters): Promise<PaginatedFindings> => {
        const params = new URLSearchParams();
        if (filters?.severity)    params.append('severity',    filters.severity);
        if (filters?.status)      params.append('status',      filters.status);
        if (filters?.tool)        params.append('tool',        filters.tool);
        if (filters?.target)      params.append('target',      filters.target);
        if (filters?.scan_id)     params.append('scan_id',     filters.scan_id);
        if (filters?.search)      params.append('search',      filters.search);
        if (filters?.scan_origin) params.append('scan_origin', filters.scan_origin);
        if (filters?.date_from)   params.append('date_from',   filters.date_from);
        if (filters?.date_to)     params.append('date_to',     filters.date_to);
        if (filters?.sort_by)     params.append('sort_by',     filters.sort_by);
        if (filters?.sort_order)  params.append('sort_order',  filters.sort_order);
        if (filters?.offset !== undefined) params.append('offset', String(filters.offset));
        if (filters?.limit  !== undefined) params.append('limit',  String(filters.limit));

        const query = params.toString() ? `?${params.toString()}` : '';
        const res   = await ptkClient.get(`/api/v2/findings${query}`);
        // ptkClient interceptor flattens { success, data, meta.pagination }
        // into { items: Finding[], total, limit, offset } before this runs.
        return res.data as unknown as PaginatedFindings;
    },

    getByScan: async (scanId: string): Promise<Finding[]> => {
        const res  = await ptkClient.get(`/api/v2/findings?scan_id=${encodeURIComponent(scanId)}&limit=100`);
        const body = res.data;
        // Handle both array and envelope responses
        if (Array.isArray(body))       return body;
        if (Array.isArray(body?.data)) return body.data;
        if (Array.isArray(body?.items)) return body.items;
        return body?.findings ?? [];
    },

    getById: async (id: string): Promise<Finding> => {
        const res = await ptkClient.get(`/api/v2/findings/${id}`);
        return res.data?.finding ?? res.data;
    },

    getSummary: async (): Promise<FindingsSummary> => {
        const res = await ptkClient.get('/api/v2/findings/summary');
        return res.data as FindingsSummary;
    },

    getTools: async (): Promise<string[]> => {
        const res = await ptkClient.get('/api/v2/findings/tools');
        return (Array.isArray(res.data) ? res.data : []) as string[];
    },

    update: async (id: string, payload: UpdateFindingPayload): Promise<Finding> => {
        const res = await ptkClient.patch(`/api/v2/findings/${id}`, payload);
        return res.data?.finding ?? res.data;
    },

    markFalsePositive: async (
        id:              string,
        isFalsePositive: boolean,
        reason?:         string,
    ): Promise<Finding> => {
        const res = await ptkClient.patch(`/api/v2/findings/${id}/false-positive`, {
            is_false_positive: isFalsePositive,
            reason: reason ?? null,
        });
        return res.data?.finding ?? res.data?.data ?? res.data;
    },

    getRemediation: async (findingId: string): Promise<RemediationResult> => {
        const res = await ptkClient.post(`/api/v2/findings/${findingId}/remediation`);
        const payload = res.data?.data ?? res.data;
        return payload?.remediation ?? payload;
    },

    streamRemediation: async (
        findingId: string,
        callbacks: {
            onToken?: (token: string) => void;
            onComplete?: (remediation: RemediationResult, cached: boolean) => void;
            onError?: (error: string) => void;
        },
        signal?: AbortSignal,
        options?: { force?: boolean }
    ): Promise<void> => {
        const baseUrl = getApiBaseUrl();
        const token = sessionStore.getBearerToken();
        const orgId = sessionStore.getActiveOrgId() || orgStore.getOrgId();

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (orgId && orgId !== 'personal') {
            headers['X-Org-ID'] = orgId;
            headers['X-Organization-ID'] = orgId;
        } else {
            headers['X-Org-ID'] = 'personal';
        }

        const query = options?.force ? '?force=true' : '';

        try {
            const response = await fetch(`${baseUrl}/api/v2/findings/${encodeURIComponent(findingId)}/remediation/stream${query}`, {
                method: 'POST',
                headers,
                credentials: 'include',
                signal,
            });

            if (!response.ok) {
                let errMsg = 'Failed to generate remediation';
                try {
                    const errJson = await response.json();
                    errMsg = errJson?.detail || errJson?.error?.message || errJson?.message || errMsg;
                } catch {
                    errMsg = `HTTP ${response.status} error`;
                }
                callbacks.onError?.(errMsg);
                return;
            }

            const reader = response.body?.getReader();
            if (!reader) {
                callbacks.onError?.('Streaming response body unavailable');
                return;
            }

            const decoder = new TextDecoder('utf-8');
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (trimmed.startsWith('data:')) {
                        const jsonStr = trimmed.slice(5).trim();
                        if (!jsonStr) continue;
                        try {
                            const event = JSON.parse(jsonStr);
                            if (event.type === 'token' && event.content) {
                                callbacks.onToken?.(event.content);
                            } else if (event.type === 'done' && event.remediation) {
                                callbacks.onComplete?.(event.remediation, Boolean(event.cached));
                            } else if (event.type === 'error' && event.message) {
                                callbacks.onError?.(event.message);
                            }
                        } catch {
                            // Incomplete chunk
                        }
                    }
                }
            }
        } catch (err: unknown) {
            if ((err as Error)?.name === 'AbortError') {
                return;
            }
            callbacks.onError?.((err as Error)?.message || 'Stream read error');
        }
    },

    getInsight: async (findingId: string): Promise<FindingInsight> => {
        const res = await ptkClient.get(`/api/v2/findings/${findingId}/insight`);
        return (res.data?.data ?? res.data) as FindingInsight;
    },

    getCorrelation: async (force = false): Promise<CorrelationResponse> => {
        const res = await ptkClient.get(`/api/v2/findings/correlation${force ? '?force=true' : ''}`);
        return (res.data?.data ?? res.data) as CorrelationResponse;
    },

    // ── Assignment ────────────────────────────────────────────────────────────
    // PATCH /api/v2/findings/{id}/assign
    // Pass assigned_to_id: null to unassign.
    // Returns the updated Finding (same shape as getById).
    assignFinding: async (id: string, payload: AssignFindingPayload): Promise<Finding> => {
        const res = await ptkClient.patch(`/api/v2/findings/${id}/assign`, payload);
        return res.data?.finding ?? res.data?.data ?? res.data;
    },

    // ── Comments ──────────────────────────────────────────────────────────────
    // GET /api/v2/findings/{id}/comments
    // Paginated; backend default limit 50.
    listComments: async (
        findingId: string,
        params?: { limit?: number; offset?: number },
    ): Promise<PaginatedFindingComments> => {
        const q = new URLSearchParams();
        if (params?.limit  !== undefined) q.append('limit',  String(params.limit));
        if (params?.offset !== undefined) q.append('offset', String(params.offset));
        const query = q.toString() ? `?${q.toString()}` : '';
        const res = await ptkClient.get(`/api/v2/findings/${findingId}/comments${query}`);
        if (res.data?.data !== undefined) {
            return {
                items: Array.isArray(res.data.data) ? res.data.data : [],
                total: res.data.meta?.pagination?.total ?? (Array.isArray(res.data.data) ? res.data.data.length : 0),
                limit: res.data.meta?.pagination?.limit ?? params?.limit ?? 50,
                offset: res.data.meta?.pagination?.offset ?? params?.offset ?? 0,
            } as PaginatedFindingComments;
        }
        return res.data as PaginatedFindingComments;
    },

    // POST /api/v2/findings/{id}/comments
    // Body: { comment: string }
    // Returns the new FindingComment (unwrapped from ok() envelope).
    addComment: async (findingId: string, payload: CreateCommentPayload): Promise<FindingComment> => {
        const res = await ptkClient.post(`/api/v2/findings/${findingId}/comments`, payload);
        return res.data?.comment ?? res.data?.data ?? res.data;
    },

    // PATCH /api/v2/findings/comments/{id}
    // Body: { comment: string }
    // Returns the updated FindingComment. Author-only.
    editComment: async (commentId: string, payload: UpdateCommentPayload): Promise<FindingComment> => {
        const res = await ptkClient.patch(`/api/v2/findings/comments/${commentId}`, payload);
        return res.data?.comment ?? res.data?.data ?? res.data;
    },

    // DELETE /api/v2/findings/comments/{id}
    // Soft-delete. Returns { comment_id, deleted: true }.
    deleteComment: async (commentId: string): Promise<{ comment_id: string; deleted: boolean }> => {
        const res = await ptkClient.delete(`/api/v2/findings/comments/${commentId}`);
        return res.data?.data ?? res.data;
    },

    // ── Retests ───────────────────────────────────────────────────────────────
    // GET /api/v2/findings/{id}/retests
    listRetests: async (
        findingId: string,
        params?: { limit?: number; offset?: number },
    ): Promise<PaginatedFindingRetests> => {
        const q = new URLSearchParams();
        if (params?.limit  !== undefined) q.append('limit',  String(params.limit));
        if (params?.offset !== undefined) q.append('offset', String(params.offset));
        const query = q.toString() ? `?${q.toString()}` : '';
        const res = await ptkClient.get(`/api/v2/findings/${findingId}/retests${query}`);
        if (res.data?.data !== undefined) {
            return {
                items: Array.isArray(res.data.data) ? res.data.data : [],
                total: res.data.meta?.pagination?.total ?? (Array.isArray(res.data.data) ? res.data.data.length : 0),
                limit: res.data.meta?.pagination?.limit ?? params?.limit ?? 50,
                offset: res.data.meta?.pagination?.offset ?? params?.offset ?? 0,
            } as PaginatedFindingRetests;
        }
        return res.data as PaginatedFindingRetests;
    },

    // POST /api/v2/findings/{id}/retests
    // Body: { notes?: string }
    // Creates a PENDING retest. Returns the new FindingRetest record.
    requestRetest: async (findingId: string, payload?: RequestRetestPayload): Promise<FindingRetest> => {
        const res = await ptkClient.post(`/api/v2/findings/${findingId}/retests`, payload ?? {});
        return res.data?.retest ?? res.data?.data ?? res.data;
    },

    // PATCH /api/v2/findings/retests/{id}/assign
    // Body: { assigned_to_id: string }
    // Transitions PENDING → ASSIGNED.
    assignRetest: async (retestId: string, payload: AssignRetestPayload): Promise<FindingRetest> => {
        const res = await ptkClient.patch(`/api/v2/findings/retests/${retestId}/assign`, payload);
        return res.data?.retest ?? res.data?.data ?? res.data;
    },

    // POST /api/v2/findings/retests/{id}/start
    // No body. Transitions ASSIGNED → IN_PROGRESS.
    startRetest: async (retestId: string): Promise<FindingRetest> => {
        const res = await ptkClient.post(`/api/v2/findings/retests/${retestId}/start`);
        return res.data?.retest ?? res.data?.data ?? res.data;
    },

    // POST /api/v2/findings/retests/{id}/complete
    // Body: { result: FindingRetestResult, notes?: string }
    // Transitions IN_PROGRESS → COMPLETED.
    completeRetest: async (retestId: string, payload: CompleteRetestPayload): Promise<FindingRetest> => {
        const res = await ptkClient.post(`/api/v2/findings/retests/${retestId}/complete`, payload);
        return res.data?.retest ?? res.data?.data ?? res.data;
    },

    // POST /api/v2/findings/retests/{id}/cancel
    // Body: { notes?: string }
    // Transitions any ACTIVE state → CANCELLED.
    cancelRetest: async (retestId: string, payload?: CancelRetestPayload): Promise<FindingRetest> => {
        const res = await ptkClient.post(`/api/v2/findings/retests/${retestId}/cancel`, payload ?? {});
        return res.data?.retest ?? res.data?.data ?? res.data;
    },
};

// ── Insight types ─────────────────────────────────────────────────────────────

export interface FindingInsight {
    summary:           string;
    impact:            string;
    technical_context: string;
    cached:            boolean;
}

// ── Correlation types ──────────────────────────────────────────────────────────

export interface SystemicIssue {
    title:          string;
    affected_count: number;
    severity:       string;
    impact:         string;
    fix:            string;
}

export interface CorrelationResponse {
    available:       boolean;
    reason?:         string;
    headline?:       string;
    systemic_issues?: SystemicIssue[];
    root_cause?:     string | null;
    priority_fix?:   string | null;
    positive_note?:  string | null;
    pattern_count?:  number;
    target_count?:   number;
    generated_at?:   string;
    cached?:         boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getOriginLabel(finding: Finding): string {
    const origin = finding.origin || finding.scan_origin || finding.scan_info?.scan_origin;
    const parent = finding.scan_info?.parent_target;
    if (origin === 'bulk')      return parent ? `Bulk · ${parent}` : 'Bulk scan';
    if (origin === 'scheduled') return 'Scheduled scan';
    return 'Manual scan';
}

export function getOriginColor(origin: ScanOrigin | undefined): string {
    if (origin === 'bulk')      return 'var(--accent)';
    if (origin === 'scheduled') return 'var(--warning)';
    return 'var(--text-muted)';
}

export function formatDate(dateStr: string | null | undefined, short = false): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return short ? d.toLocaleDateString() : d.toLocaleString();
}

export function getHost(finding: Finding): string {
    return finding.target || finding.scan_info?.target || '—';
}

export function extractCVE(evidence: string | null | undefined): string | null {
    if (!evidence) return null;
    const match = evidence.match(/CVE[:\s-]+(\d{4}-\d+)/i);
    return match ? `CVE-${match[1]}` : null;
}