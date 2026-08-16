// Path: src/app/admin/users/page.tsx
// Authoritative Pentoolkit V2 Platform Users Directory & Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  ShieldCheck,
  ShieldAlert,
  UserX,
  UserCheck,
  MoreVertical,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import {
  usePlatformUsers,
  useUpdatePlatformUserStatus,
  useUpdatePlatformRole,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformUser } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';

export default function AdminUsersPage() {
  const { success, error: showError, info: showInfo } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [adminOnly, setAdminOnly] = useState(false);
  const [page, setPage] = useState(0);
  const limit = 20;

  const {
    data: usersData,
    isLoading,
    error,
    refetch,
  } = usePlatformUsers({
    search: search.trim() || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    is_platform_admin: adminOnly ? true : undefined,
    limit,
    offset: page * limit,
  });

  const updateStatusMutation = useUpdatePlatformUserStatus();
  const updateRoleMutation = useUpdatePlatformRole();

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    user?: PlatformUser;
    action?: 'suspend' | 'activate' | 'promote' | 'demote';
  }>({ open: false });

  const handleExecuteAction = async () => {
    if (!confirmDialog.user || !confirmDialog.action) return;
    const user = confirmDialog.user;

    try {
      if (confirmDialog.action === 'suspend') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'SUSPENDED', reason: 'Administrative suspension via Platform Admin Console' },
        });
        showInfo('User account suspended');
      } else if (confirmDialog.action === 'activate') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'ACTIVE', reason: 'Administrative reactivation via Platform Admin Console' },
        });
        success('User account reactivated');
      } else if (confirmDialog.action === 'promote') {
        await updateRoleMutation.mutateAsync({
          userId: user.id,
          payload: { role: 'ADMIN', is_platform_admin: true, reason: 'Promoted to Platform Admin' },
        });
        success('User granted Platform Admin authority');
      } else if (confirmDialog.action === 'demote') {
        await updateRoleMutation.mutateAsync({
          userId: user.id,
          payload: { role: 'USER', is_platform_admin: false, reason: 'Revoked Platform Admin authority' },
        });
        showInfo('Platform Admin authority revoked');
      }
      setConfirmDialog({ open: false });
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Action failed. Ensure operation does not violate security invariants.';
      showError(msg);
    }
  };

  const users = usersData?.items ?? [];
  const total = usersData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-text-primary">
              Platform User Governance
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded bg-surface-2 text-text-secondary border border-border">
              {total} Total Users
            </span>
          </div>
          <p className="text-sm text-text-muted mt-1">
            Global account lifecycle management, central platform admin privilege assignment, and status controls.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card hover:bg-surface-2 transition text-text-secondary self-start sm:self-auto"
        >
          <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* ── Filters & Search ──────────────────────────────── */}
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9 pr-4 py-1.5 text-xs bg-card border border-border rounded-md text-text-primary focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            className="px-3 py-1.5 text-xs bg-card border border-border rounded-md text-text-secondary focus:outline-none focus:border-primary"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
            <option value="PENDING">Pending</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer bg-card px-3 py-1.5 border border-border rounded-md hover:border-border-strong">
            <input
              type="checkbox"
              checked={adminOnly}
              onChange={(e) => {
                setAdminOnly(e.target.checked);
                setPage(0);
              }}
              className="rounded border-border text-primary focus:ring-0"
            />
            <span>Platform Admins Only</span>
          </label>
        </div>
      </div>

      {/* ── Table Container ───────────────────────────────── */}
      <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-1 border-b border-border text-text-secondary uppercase text-[10px] tracking-wider font-semibold">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4">Platform Realm Authority</th>
                <th className="py-3 px-4">Registered</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-text-muted">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2 text-primary" />
                    Loading platform users...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-rose-400">
                    Failed to load users: {(error as any)?.message}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-text-muted">
                    No users matching criteria found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isPlatformAdmin = user.is_platform_admin || user.role === 'ADMIN';
                  const isSuspended = user.status === 'SUSPENDED';

                  return (
                    <tr key={user.id} className="hover:bg-surface-1/50 transition-colors">
                      {/* User Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-full bg-surface-2 flex items-center justify-center font-semibold text-text-primary text-xs shrink-0">
                            {user.firstName?.[0] || user.email[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/users/${user.id}`}
                              className="font-medium text-text-primary hover:text-primary transition flex items-center gap-1"
                            >
                              <span>{`${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email}</span>
                              <ExternalLink size={10} className="text-text-muted" />
                            </Link>
                            <div className="text-[11px] text-text-muted truncate">{user.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {isSuspended ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wide">
                            Suspended
                          </span>
                        ) : user.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wide">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-surface-2 text-text-muted border border-border uppercase tracking-wide">
                            {user.status}
                          </span>
                        )}
                      </td>

                      {/* Platform Role */}
                      <td className="py-3 px-4">
                        {isPlatformAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                            <ShieldCheck size={13} className="text-indigo-400" />
                            Platform Administrator
                          </span>
                        ) : (
                          <span className="text-text-muted text-[11px]">Standard User</span>
                        )}
                      </td>

                      {/* Registered */}
                      <td className="py-3 px-4 text-text-muted text-[11px]">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {/* Suspend / Reactivate */}
                          {isSuspended ? (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'activate' })}
                              className="px-2 py-1 text-[11px] rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-medium transition"
                              title="Reactivate account"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'suspend' })}
                              className="px-2 py-1 text-[11px] rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium transition"
                              title="Suspend account"
                            >
                              Suspend
                            </button>
                          )}

                          {/* Promote / Demote Platform Admin */}
                          {isPlatformAdmin ? (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'demote' })}
                              className="px-2 py-1 text-[11px] rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-medium transition"
                              title="Demote from Platform Admin"
                            >
                              Demote Admin
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'promote' })}
                              className="px-2 py-1 text-[11px] rounded bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 font-medium transition"
                              title="Promote to Platform Admin"
                            >
                              Make Admin
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ──────────────────────────────────── */}
        {total > limit && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-surface-1 text-xs text-text-muted">
            <div>
              Showing <span className="font-medium text-text-primary">{page * limit + 1}</span> to{' '}
              <span className="font-medium text-text-primary">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-medium text-text-primary">{total}</span> users
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded border border-border disabled:opacity-40 hover:bg-surface-2 transition"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-[11px]">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1 rounded border border-border disabled:opacity-40 hover:bg-surface-2 transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Confirmation Dialog for Dangerous Actions ────── */}
      {confirmDialog.open && confirmDialog.user && (
        <ConfirmDialog
          open={confirmDialog.open}
          title={
            confirmDialog.action === 'suspend'
              ? `Suspend User Account: ${confirmDialog.user.email}`
              : confirmDialog.action === 'activate'
              ? `Reactivate User Account: ${confirmDialog.user.email}`
              : confirmDialog.action === 'promote'
              ? `Grant Platform Administrator Authority: ${confirmDialog.user.email}`
              : `Revoke Platform Administrator Authority: ${confirmDialog.user.email}`
          }
          message={
            confirmDialog.action === 'suspend'
              ? 'Suspending this user will terminate their active sessions and immediately block access across all organizations and API endpoints.'
              : confirmDialog.action === 'activate'
              ? 'Reactivating this account will restore full access to their associated organizations and workspaces.'
              : confirmDialog.action === 'promote'
              ? 'WARNING: Platform Administrators hold highest-level root governance over all organizations, scanner fleet, system telemetry, and users.'
              : 'WARNING: Revoking Platform Admin authority will strip access to this control plane. The backend strictly protects the last remaining Platform Admin from demotion.'
          }
          confirmLabel={
            confirmDialog.action === 'suspend'
              ? 'Suspend User'
              : confirmDialog.action === 'activate'
              ? 'Reactivate User'
              : confirmDialog.action === 'promote'
              ? 'Promote to Admin'
              : 'Revoke Admin Authority'
          }
          danger={confirmDialog.action === 'suspend' || confirmDialog.action === 'demote'}
          loading={updateStatusMutation.isPending || updateRoleMutation.isPending}
          onConfirm={handleExecuteAction}
          onCancel={() => setConfirmDialog({ open: false })}
        />
      )}
    </div>
  );
}
