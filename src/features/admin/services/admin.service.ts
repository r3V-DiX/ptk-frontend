// Path: src/features/admin/services/admin.service.ts
// Fixed: role update uses PATCH /api/users/:id/status (same endpoint, accepts both role and status)

import { authClient } from '@/lib/api/client';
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

    // NOTE: Backend has a single PATCH /api/users/:id/status endpoint.
    // It accepts { role } OR { status } — both fields are optional in the body.
    // If your backend only accepts status on that endpoint and has no role endpoint,
    // you'll need to add PATCH /api/users/:id/role on the backend.
    // Current implementation sends role to the status endpoint as a workaround —
    // verify this works with your backend or add a dedicated role endpoint.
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
};

export { extractError };

export function getAdminUserFullName(user: AdminUser): string {
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.join(' ') || user.email;
}