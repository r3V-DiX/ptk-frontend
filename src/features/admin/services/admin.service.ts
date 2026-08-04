// Path: src/features/admin/services/admin.service.ts

import { authClient, ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';

// ─── Tool / Privacy / Feature types ──────────────────────────────────────────

export interface AdminToolConfig {
    tool_id: string;
    is_enabled: boolean;
    is_healthy: boolean;
    requires_binary: boolean;
    binary_present: boolean | null;
    resolved_path: string | null;
    binary_path_override: string | null;
    last_run_at: string | null;
    last_error: string | null;
    run_count: number;
    updated_at: string | null;
}

export interface AdminPrivacyRequest {
    id: string;
    user_id: string;
    email: string | null;
    request_type: string;
    status: string;
    notes: string | null;
    admin_notes: string | null;
    created_at: string;
    completed_at: string | null;
    deletion_scheduled_at: string | null;
    warning_sent_at: string | null;
}

export interface AdminConsentStats {
    total_consents: number;
    active_consents: number;
    withdrawals: number;
    pending_requests: number;
    total_requests: number;
}

export interface AdminUserFeatures {
    user_id: string;
    features_enabled: string[];
}

// ─── User types ───────────────────────────────────────────────────────────────

export interface AdminUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: 'USER' | 'ADMIN';
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';
    isEmailVerified: boolean;
    isGoogleLinked?: boolean;
    isMicrosoftLinked?: boolean;
    profileImage?: string | null;
    createdAt: string;
    updatedAt?: string;
}

// ─── Scan types ───────────────────────────────────────────────────────────────

export interface AdminScan {
    id: string;
    user_id: string;
    target: string;
    status: string;
    tools: string[];
    preset: string | null;
    findings_count: number;
    started_at: string | null;
    completed_at: string | null;
    created_at: string | null;
    duration_seconds: number | null;
}

export interface AdminScheduledScan {
    id: string;
    user_id: string;
    label: string | null;
    target: string | null;
    tools: string[];
    preset_key: string | null;
    cron_expression: string;
    is_active: boolean;
    next_run_at: string | null;
    last_run_at: string | null;
    run_count: number;
    created_at: string | null;
}

// ─── Stats types ──────────────────────────────────────────────────────────────

export interface DashboardStats {
    users: {
        total: number;
        active: number;
        admins: number;
        new_today: number;
        new_this_week: number;
    };
    scans: {
        total: number;
        running: number;
        completed: number;
        failed: number;
        today: number;
        this_week: number;
    };
    auth_events_24h: {
        logins: number;
        failures: number;
        oauth: number;
    };
    recent_users: AdminUser[];
}

// ─── System log types ─────────────────────────────────────────────────────────

export type SystemLogStatus = 'SUCCESS' | 'FAILED';
export type SystemLogType   = 'AUTH' | 'UPDATE';

export interface SystemLog {
    id: string;
    event: string;
    success: boolean;
    userId: string | null;
    email: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
    userName: string | null;
    type: SystemLogType;
    status: SystemLogStatus;
    description: string;
}

export interface SystemLogStats {
    total: number;
    success: number;
    failed: number;
}

export interface SystemLogsResponse {
    items: SystemLog[];
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
    stats: SystemLogStats;
}

// ─── Audit log types ──────────────────────────────────────────────────────────

export interface AuditLog {
    id: string;
    category: string;
    action: string;
    level: string;
    message: string;
    user_id: string | null;
    user_email: string | null;
    path: string | null;
    method: string | null;
    status_code: number | null;
    detail: Record<string, unknown> | null;
    created_at: string;
}

export interface AuditLogsResponse {
    items: AuditLog[];
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function extractError(err: unknown): string {
    const e = err as any;
    if (Array.isArray(e?.response?.data?.detail))
        return e.response.data.detail.map((d: any) => d.msg).join(', ');
    if (typeof e?.response?.data?.detail === 'string') return e.response.data.detail;
    if (typeof e?.error?.message === 'string') return e.error.message;
    if (e instanceof Error) return e.message;
    return 'Something went wrong';
}

function normaliseUsers(data: unknown): AdminUser[] {
    if (Array.isArray(data)) return data as AdminUser[];
    if (data && typeof data === 'object') {
        const obj = data as Record<string, unknown>;
        for (const key of ['users', 'data', 'items', 'results']) {
            if (Array.isArray(obj[key])) return obj[key] as AdminUser[];
        }
    }
    return [];
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const adminService = {
    // ── Users ────────────────────────────────────────────────────────────────

    async listUsers(skip = 0, limit = 100): Promise<AdminUser[]> {
        const res = await authClient.get(API_ENDPOINTS.USERS.LIST, { params: { skip, limit } });
        return normaliseUsers(res.data?.data ?? res.data);
    },

    async listUsersPaginated(params: { skip?: number; limit?: number; search?: string; status?: string; role?: string } = {}): Promise<{ items: AdminUser[]; total: number; limit: number; offset: number }> {
        const { skip = 0, limit = 50, search, status, role } = params;
        const queryParams: Record<string, string | number> = { skip, limit };
        if (search)  queryParams.search = search;
        if (status)  queryParams.status = status;
        if (role)    queryParams.role   = role;
        const res = await authClient.get(API_ENDPOINTS.USERS.LIST, { params: queryParams });
        const envelope = res.data;
        const items = normaliseUsers(envelope?.data ?? envelope);
        const meta  = envelope?.meta?.pagination ?? {};
        return {
            items,
            total:  meta.total  ?? items.length,
            limit:  meta.limit  ?? limit,
            offset: meta.offset ?? skip,
        };
    },

    async updateRole(userId: string, newRole: 'USER' | 'ADMIN'): Promise<AdminUser> {
        const res = await authClient.patch(API_ENDPOINTS.USERS.UPDATE_ROLE(userId), { role: newRole });
        return res.data?.data ?? res.data;
    },

    async updateStatus(userId: string, status: AdminUser['status']): Promise<AdminUser> {
        const res = await authClient.patch(API_ENDPOINTS.USERS.UPDATE_STATUS(userId), { status });
        return res.data?.data ?? res.data;
    },

    // ── Dashboard stats ──────────────────────────────────────────────────────

    async getDashboardStats(): Promise<DashboardStats> {
        const res = await ptkClient.get('/api/v1/admin/dashboard/stats');
        return res.data;
    },

    // ── Scans ────────────────────────────────────────────────────────────────

    async listScans(params: { skip?: number; limit?: number; search?: string; status?: string; user_id?: string } = {}): Promise<{ total: number; items: AdminScan[] }> {
        const res = await ptkClient.get('/api/v1/admin/scans/', { params });
        return res.data;
    },

    async listScheduledScans(params: { skip?: number; limit?: number; search?: string; active?: boolean; user_id?: string } = {}): Promise<{ total: number; items: AdminScheduledScan[] }> {
        const res = await ptkClient.get('/api/v1/admin/scheduled-scans/', { params });
        return res.data;
    },

    async toggleScheduledScan(scheduleId: string): Promise<AdminScheduledScan> {
        const res = await ptkClient.patch(`/api/v1/admin/scheduled-scans/${scheduleId}/toggle`);
        return res.data;
    },

    // ── System logs ───────────────────────────────────────────────────────────

    async getSystemLogs(params: {
        event_type?: string;
        status?: string;
        user_id?: string;
        search?: string;
        date_from?: string;
        date_to?: string;
        limit?: number;
        offset?: number;
    } = {}): Promise<SystemLogsResponse> {
        const res = await ptkClient.get('/api/v1/admin/system-logs', { params });
        const data = res.data as any;
        return {
            items:    data.items    ?? [],
            total:    data.total    ?? 0,
            limit:    data.limit    ?? 50,
            offset:   data.offset   ?? 0,
            has_more: data.has_more ?? false,
            stats:    data.stats    ?? { total: 0, success: 0, failed: 0 },
        };
    },

    async exportSystemLogs(params: {
        format: 'csv' | 'json';
        event_type?: string;
        status?: string;
        search?: string;
        date_from?: string;
        date_to?: string;
    }): Promise<Blob> {
        const res = await ptkClient.get('/api/v1/admin/system-logs/export', {
            params,
            responseType: 'blob',
        });
        return res.data;
    },

    // ── Audit logs ────────────────────────────────────────────────────────────

    async getAuditLogs(params: {
        category?: string;
        level?: string;
        user_id?: string;
        search?: string;
        date_from?: string;
        date_to?: string;
        limit?: number;
        offset?: number;
    } = {}): Promise<AuditLogsResponse> {
        const res = await ptkClient.get('/api/v1/admin/logs', { params });
        const data = res.data as any;
        return {
            items:    data.items    ?? [],
            total:    data.total    ?? 0,
            limit:    data.limit    ?? 50,
            offset:   data.offset   ?? 0,
            has_more: data.has_more ?? false,
        };
    },

    async purgeAuditLogs(olderThanDays: number): Promise<{ deleted_count: number; older_than_days: number; cutoff: string }> {
        const res = await ptkClient.delete('/api/v1/admin/logs', { params: { older_than_days: olderThanDays } });
        return res.data;
    },

    // ── Tools ─────────────────────────────────────────────────────────────────

    async listTools(): Promise<AdminToolConfig[]> {
        const res = await ptkClient.get('/api/v1/admin/tools/');
        return Array.isArray(res.data) ? res.data : res.data?.data ?? [];
    },

    async updateTool(toolId: string, data: { is_enabled?: boolean; binary_path_override?: string }): Promise<AdminToolConfig> {
        const res = await ptkClient.patch(`/api/v1/admin/tools/${toolId}`, data);
        return res.data?.data ?? res.data;
    },

    async testTool(toolId: string): Promise<{ tool_id: string; healthy: boolean; path: string; error: string | null }> {
        const res = await ptkClient.post(`/api/v1/admin/tools/${toolId}/test`);
        return res.data?.data ?? res.data;
    },

    // ── Privacy ───────────────────────────────────────────────────────────────

    async listPrivacyRequests(params: { status?: string; request_type?: string; skip?: number; limit?: number } = {}): Promise<{ total: number; items: AdminPrivacyRequest[] }> {
        const res = await ptkClient.get('/api/v1/admin/privacy/requests', { params });
        // ptkClient interceptor flattens paginated response to {items, total, ...}
        const d = res.data as any;
        return { total: d?.total ?? 0, items: d?.items ?? [] };
    },

    async updatePrivacyRequest(id: string, data: { status?: string; admin_notes?: string }): Promise<AdminPrivacyRequest> {
        const res = await ptkClient.patch(`/api/v1/admin/privacy/requests/${id}`, data);
        return res.data as AdminPrivacyRequest;
    },

    async getConsentStats(): Promise<AdminConsentStats> {
        const res = await ptkClient.get('/api/v1/admin/privacy/consent/stats');
        return res.data as AdminConsentStats;
    },

    // ── Features ──────────────────────────────────────────────────────────────

    async listUserFeatures(): Promise<AdminUserFeatures[]> {
        const res = await ptkClient.get('/api/v1/admin/users/');
        return Array.isArray(res.data) ? res.data : res.data?.data ?? [];
    },

    async setUserFeatures(userId: string, features: string[]): Promise<AdminUserFeatures> {
        const res = await ptkClient.post(`/api/v1/admin/users/${userId}/features`, { features });
        return res.data?.data ?? res.data;
    },
};

export { extractError };

export function getAdminUserFullName(user: AdminUser): string {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.join(' ') || user.email;
}
