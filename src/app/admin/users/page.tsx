// Path: src/app/admin/users/page.tsx
// Authoritative Pentoolkit V2 Platform Users Directory & Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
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
  Copy,
  Check,
  Building,
  Filter,
  UserPlus,
  Shield,
} from 'lucide-react';
import {
  usePlatformUsers,
  useUpdatePlatformUserStatus,
  useUpdatePlatformRole,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformUser } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';

function AdminUsersPageContent() {
  const { success, error: showError, info: showInfo } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [search, setSearch] = useState(searchParams?.get('search') || '');
  const [statusFilter, setStatusFilter] = useState<string>(searchParams?.get('status') || 'all');
  const [adminOnly, setAdminOnly] = useState(searchParams?.get('is_platform_admin') === 'true');
  const [page, setPage] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const limit = 20;

  const updateUrlParams = (newSearch: string, newStatus: string, newAdmin: boolean) => {
    const params = new URLSearchParams();
    if (newSearch.trim()) params.set('search', newSearch.trim());
    if (newStatus !== 'all') params.set('status', newStatus);
    if (newAdmin) params.set('is_platform_admin', 'true');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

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

  const handleCopyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    success('Email copied to clipboard');
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleExecuteAction = async () => {
    if (!confirmDialog.user || !confirmDialog.action) return;
    const user = confirmDialog.user;

    try {
      if (confirmDialog.action === 'suspend') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'SUSPENDED', reason: 'Administrative suspension via Platform Admin Console' },
        });
        showInfo(`User account "${user.email}" suspended`);
      } else if (confirmDialog.action === 'activate') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'ACTIVE', reason: 'Administrative reactivation via Platform Admin Console' },
        });
        success(`User account "${user.email}" reactivated`);
      } else if (confirmDialog.action === 'promote') {
        await updateRoleMutation.mutateAsync({
          userId: user.id,
          payload: { role: 'ADMIN', is_platform_admin: true, reason: 'Promoted to Platform Admin' },
        });
        success(`User "${user.email}" granted Platform Admin authority`);
      } else if (confirmDialog.action === 'demote') {
        await updateRoleMutation.mutateAsync({
          userId: user.id,
          payload: { role: 'USER', is_platform_admin: false, reason: 'Revoked Platform Admin authority' },
        });
        showInfo(`Platform Admin authority revoked from "${user.email}"`);
      }
      setConfirmDialog({ open: false });
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action Failed', e?.response?.data?.message || e?.message || 'Failed to update user authority or status');
    }
  };

  const users = usersData?.items ?? [];
  const total = usersData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  const totalAdmins = users.filter((u) => u.is_platform_admin || u.role === 'ADMIN').length;
  const totalActive = users.filter((u) => u.status === 'ACTIVE').length;
  const totalSuspended = users.filter((u) => u.status === 'SUSPENDED').length;

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Platform Users Header ────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="size-8 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] shadow-2xs">
              <Users size={18} strokeWidth={2.2} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
              Platform User Governance
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs">
              Identity Realm
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {total} Total Users
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
            Global account lifecycle management, platform administrator privilege assignment, and tenant access controls.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} strokeWidth={2.2} className={isLoading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          <span>Refresh Users</span>
        </button>
      </div>

      {/* ── 2. Quick KPI Strip (Divided 4-Cell) ─────────────── */}
      <section aria-labelledby="users-kpi-title" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <h2 id="users-kpi-title" className="sr-only">User Metrics</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Registered</span>
            <div className="mt-3 font-mono text-3xl font-black text-[var(--text-primary)]">
              <CountUp target={total} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Platform identities</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Active Status</span>
            <div className="mt-3 font-mono text-3xl font-black text-emerald-400">
              <CountUp target={totalActive} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Full platform access</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">Suspended</span>
            <div className="mt-3 font-mono text-3xl font-black text-rose-400">
              <CountUp target={totalSuspended} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Locked out</span>
          </div>

          <div className="p-5 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/40 transition-colors">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">Platform Admins</span>
            <div className="mt-3 font-mono text-3xl font-black text-indigo-400">
              <CountUp target={totalAdmins} />
            </div>
            <span className="mt-1 text-[10px] text-[var(--text-muted)]">Root authorities</span>
          </div>
        </div>
      </section>

      {/* ── 3. Filters & Search Bar ─────────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-88">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="admin-users-search"
            name="search"
            type="text"
            placeholder="Search by user name or email address..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              updateUrlParams(val, statusFilter, adminOnly);
              setPage(0);
            }}
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Status Dropdown */}
          <select
            id="admin-users-status-filter"
            name="statusFilter"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              updateUrlParams(search, val, adminOnly);
              setPage(0);
            }}
            aria-label="Filter by account status"
            className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-primary)] transition font-bold"
          >
            <option value="all">All Account Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
            <option value="INACTIVE">Inactive Only</option>
            <option value="PENDING">Pending Verification</option>
          </select>

          {/* Admin Only Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !adminOnly;
              setAdminOnly(next);
              setPage(0);
              updateUrlParams(search, statusFilter, next);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
              adminOnly
                ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)] shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <ShieldCheck size={14} className={adminOnly ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
            <span>Platform Admins Only</span>
          </button>
        </div>
      </div>

      {/* ── 4. Enhanced User Data Table ─────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/50 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="py-3.5 px-5">User & Identity</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4">Platform Authority</th>
                <th className="py-3.5 px-4">Registered Date</th>
                <th className="py-3.5 px-5 text-right">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-text-muted">
                    <RefreshCw size={24} className="animate-spin mx-auto mb-3 text-primary" />
                    <span className="font-medium text-xs">Loading platform users directory...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-rose-400">
                    <AlertTriangle size={24} className="mx-auto mb-2 text-rose-400" />
                    Failed to load users: {error instanceof Error ? error.message : 'Unknown error'}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-text-muted">
                    <Users size={28} className="mx-auto mb-2 text-text-muted/60" />
                    <p className="font-semibold text-xs text-text-primary">No users found</p>
                    <p className="text-[11px] text-text-muted mt-0.5">Try adjusting your search or filter parameters.</p>
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isPlatformAdmin = user.is_platform_admin || user.platform_role === 'ADMIN' || user.role === 'ADMIN';
                  const isSuspended = user.status === 'SUSPENDED';
                  const displayName = user.full_name || `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() || user.email;
                  const initial = (user.first_name?.[0] || user.firstName?.[0] || displayName[0] || 'U').toUpperCase();

                  return (
                    <tr key={user.id} className="hover:bg-surface-1/60 transition-colors group">
                      {/* User Column */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5">
                          {/* Stylized Avatar */}
                          <div
                            className={`size-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-sm border ${
                              isPlatformAdmin
                                ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white border-indigo-400/40 ring-2 ring-indigo-500/20'
                                : 'bg-surface-2 text-text-primary border-border/80'
                            }`}
                          >
                            {initial}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/admin/users/${user.id}`}
                                className="font-semibold text-text-primary hover:text-primary transition flex items-center gap-1 group-hover:underline"
                              >
                                <span className="truncate max-w-[220px]">{displayName}</span>
                              </Link>
                              {isPlatformAdmin && (
                                <span className="size-2 rounded-full bg-indigo-400" title="Platform Administrator" />
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[11px] font-mono text-text-muted truncate max-w-[240px]">
                                {user.email}
                              </span>
                              <button
                                onClick={() => handleCopyEmail(user.email)}
                                className="text-text-muted hover:text-text-primary transition p-0.5 rounded"
                                title="Copy Email"
                              >
                                {copiedEmail === user.email ? (
                                  <Check size={11} className="text-emerald-400" />
                                ) : (
                                  <Copy size={11} />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status Column */}
                      <td className="py-3.5 px-4">
                        {isSuspended ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 uppercase tracking-wide">
                            <span className="size-1.5 rounded-full bg-rose-400" />
                            Suspended
                          </span>
                        ) : user.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 uppercase tracking-wide">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-surface-2 text-text-muted border border-border uppercase tracking-wide">
                            {user.status}
                          </span>
                        )}
                      </td>

                      {/* Platform Authority Column */}
                      <td className="py-3.5 px-4">
                        {isPlatformAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 shadow-sm">
                            <ShieldCheck size={14} className="text-indigo-400" />
                            Platform Administrator
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-text-muted text-[11px] font-medium">
                            <span className="size-1.5 rounded-full bg-text-muted/60" />
                            Standard User
                          </span>
                        )}
                      </td>

                      {/* Registered Date Column */}
                      <td className="py-3.5 px-4 text-text-muted text-[11px] font-mono">
                        {new Date(user.created_at).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>

                      {/* Actions Column */}
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {/* Suspend / Reactivate Action */}
                          {isSuspended ? (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'activate' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 font-semibold transition shadow-sm active:scale-95"
                              title="Reactivate account access"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'suspend' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-semibold transition shadow-sm active:scale-95"
                              title="Suspend user account"
                            >
                              Suspend
                            </button>
                          )}

                          {/* Promote / Demote Platform Admin Action */}
                          {isPlatformAdmin ? (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'demote' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 font-semibold transition shadow-sm active:scale-95"
                              title="Revoke Platform Admin privileges"
                            >
                              Demote Admin
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmDialog({ open: true, user, action: 'promote' })}
                              className="px-2.5 py-1 text-xs rounded-md bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 font-semibold transition shadow-sm active:scale-95"
                              title="Grant Platform Admin privileges"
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

        {/* ── 5. Pagination Bar ───────────────────────────────── */}
        {total > limit && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 border-t border-border bg-surface-1/80 text-xs text-text-muted gap-3">
            <div>
              Showing <span className="font-semibold text-text-primary font-mono">{page * limit + 1}</span> to{' '}
              <span className="font-semibold text-text-primary font-mono">{Math.min((page + 1) * limit, total)}</span> of{' '}
              <span className="font-semibold text-text-primary font-mono">{total}</span> users
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1.5 rounded-md border border-border bg-card disabled:opacity-40 hover:bg-surface-2 transition flex items-center gap-1 font-medium"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-[11px] font-mono px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1.5 rounded-md border border-border bg-card disabled:opacity-40 hover:bg-surface-2 transition flex items-center gap-1 font-medium"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 6. Confirmation Modal ────────────────────────────── */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={
          confirmDialog.action === 'suspend'
            ? 'Suspend User Account'
            : confirmDialog.action === 'activate'
            ? 'Reactivate User Account'
            : confirmDialog.action === 'promote'
            ? 'Grant Platform Admin Authority'
            : 'Revoke Platform Admin Authority'
        }
        message={
          confirmDialog.action === 'suspend'
            ? `Are you sure you want to suspend "${confirmDialog.user?.email}"? This user will immediately lose access to all platform and organization features.`
            : confirmDialog.action === 'activate'
            ? `Reactivate account for "${confirmDialog.user?.email}"? The user will regain normal platform access.`
            : confirmDialog.action === 'promote'
            ? `Elevate "${confirmDialog.user?.email}" to Platform Administrator? This grants ROOT authority over all organizations, users, billing, and scanner fleet configurations.`
            : `Revoke Platform Admin authority from "${confirmDialog.user?.email}"? Note: The platform protects against removing the last active administrator.`
        }
        confirmLabel={
          confirmDialog.action === 'suspend'
            ? 'Suspend User'
            : confirmDialog.action === 'activate'
            ? 'Reactivate User'
            : confirmDialog.action === 'promote'
            ? 'Grant Admin Rights'
            : 'Revoke Admin'
        }
        danger={confirmDialog.action === 'suspend' || confirmDialog.action === 'demote'}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[var(--text-muted)]">Loading platform users…</div>}>
      <AdminUsersPageContent />
    </Suspense>
  );
}
