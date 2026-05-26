// Path: src/features/admin/services/admin.service.ts

import { authClient, ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';

export interface AdminUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: 'USER' | 'ADMIN';
    status: 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';
    isEmailVerified: boolean;
    profileImage?: string | null;
    createdAt: string;
    updatedAt?: string;
}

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

export interface AdminStats {
    total_scans: number;
    running_scans: number;
    completed_scans: number;
    failed_scans: number;
    total_scheduled: number;
    active_scheduled: number;
    unique_users: number;
}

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

export const adminService = {
    async listUsers(skip = 0, limit = 100): Promise<AdminUser[]> {
        const res = await authClient.get(API_ENDPOINTS.USERS.LIST, { params: { skip, limit } });
        return normaliseUsers(res.data?.data ?? res.data);
    },

    async updateRole(userId: string, newRole: 'USER' | 'ADMIN'): Promise<AdminUser> {
        const res = await authClient.patch(API_ENDPOINTS.USERS.UPDATE_STATUS(userId), { role: newRole });
        return res.data?.data ?? res.data;
    },

    async updateStatus(userId: string, status: AdminUser['status']): Promise<AdminUser> {
        const res = await authClient.patch(API_ENDPOINTS.USERS.UPDATE_STATUS(userId), { status });
        return res.data?.data ?? res.data;
    },

    async deleteUser(userId: string): Promise<void> {
        await authClient.delete(API_ENDPOINTS.USERS.DELETE(userId));
    },

    async getStats(): Promise<AdminStats> {
        const res = await ptkClient.get('/api/v1/admin/stats/');
        return res.data;
    },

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
};

export { extractError };

export function getAdminUserFullName(user: AdminUser): string {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.join(' ') || user.email;
}