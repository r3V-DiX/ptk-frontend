// Path: src/features/admin/hooks/use-admin-users.ts
// Moved from src/lib/hooks/useAdminUsers.ts — updated imports and user shape

'use client';
import { useState, useEffect, useCallback } from 'react';
import { adminService, AdminUser } from '@/features/admin/services/admin.service';

interface UseAdminUsersReturn {
    users: AdminUser[];
    loading: boolean;
    error: string | null;
    refetch: () => Promise<void>;
    updateUserRole: (userId: string, newRole: 'USER' | 'ADMIN') => Promise<{ success: boolean; error?: string }>;
    updateUserStatus: (userId: string, status: AdminUser['status']) => Promise<{ success: boolean; error?: string }>;
    deleteUser: (userId: string) => Promise<{ success: boolean; error?: string }>;
}

function extractMsg(err: unknown): string {
    const e = err as any;
    if (Array.isArray(e?.response?.data?.detail))
        return e.response.data.detail.map((d: any) => d.msg).join(', ');
    if (typeof e?.response?.data?.detail === 'string') return e.response.data.detail;
    if (typeof e?.error?.message === 'string') return e.error.message;
    if (e instanceof Error) return e.message;
    return 'Something went wrong';
}

export function useAdminUsers(): UseAdminUsersReturn {
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetch = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await adminService.listUsers();
            setUsers(data);
        } catch (err) {
            setError(extractMsg(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetch(); }, [fetch]);

    const updateUserRole = async (userId: string, newRole: 'USER' | 'ADMIN') => {
        try {
            await adminService.updateRole(userId, newRole);
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
            return { success: true };
        } catch (err) {
            return { success: false, error: extractMsg(err) };
        }
    };

    const updateUserStatus = async (userId: string, status: AdminUser['status']) => {
        try {
            await adminService.updateStatus(userId, status);
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u));
            return { success: true };
        } catch (err) {
            return { success: false, error: extractMsg(err) };
        }
    };

    const deleteUser = async (userId: string) => {
        try {
            await adminService.deleteUser(userId);
            setUsers(prev => prev.filter(u => u.id !== userId));
            return { success: true };
        } catch (err) {
            return { success: false, error: extractMsg(err) };
        }
    };

    return { users, loading, error, refetch: fetch, updateUserRole, updateUserStatus, deleteUser };
}