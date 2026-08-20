// Path: src/app/admin/users/page.tsx
// Authoritative Pentoolkit V2 Platform Users Directory & Governance (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import {
  Users,
  Search,
  Shield,
  ShieldCheck,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  Building2,
  ExternalLink,
  UserX,
  UserCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  usePlatformUsers,
  usePlatformOverview,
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
  const [activeMenuUserId, setActiveMenuUserId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const limit = 20;

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuUserId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const updateUrlParams = (newSearch: string, newStatus: string, newAdmin: boolean) => {
    const params = new URLSearchParams();
    if (newSearch.trim()) params.set('search', newSearch.trim());
    if (newStatus !== 'all') params.set('status', newStatus);
    if (newAdmin) params.set('is_platform_admin', 'true');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  // Real global platform counters
  const { data: overview, refetch: refetchOverview } = usePlatformOverview();

  // Paginated user directory query
  const {
    data: usersData,
    isLoading,
    error,
    refetch: refetchUsers,
    isRefetching,
  } = usePlatformUsers({
    search: search.trim() || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    is_platform_admin: adminOnly ? true : undefined,
    limit,
    offset: page * limit,
  });

  const updateStatusMutation = useUpdatePlatformUserStatus();
  const updateRoleMutation = useUpdatePlatformRole();

  const handleRefresh = async () => {
    await Promise.all([refetchUsers(), refetchOverview()]);
  };

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    user?: PlatformUser;
    action?: 'suspend' | 'activate' | 'promote' | 'demote';
  }>({ open: false });

  const handleCopyEmail = (e: React.MouseEvent, email: string) => {
    e.stopPropagation();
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
      refetchOverview();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action Failed', e?.response?.data?.message || e?.message || 'Failed to update user authority or status');
    }
  };

  const users = usersData?.items ?? [];
  const total = usersData?.total ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  // Global verified counters from backend
  const globalTotalUsers = overview?.metrics?.total_users ?? total;
  const globalActiveUsers = overview?.metrics?.active_users ?? 0;
  const globalSuspendedUsers = overview?.metrics?.suspended_users ?? 0;
  const globalPlatformAdmins = overview?.metrics?.platform_admins ?? 0;

  const startRecord = total > 0 ? page * limit + 1 : 0;
  const endRecord = Math.min((page + 1) * limit, total);

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── 1. Header ─────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
            Platform Users
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-2xl">
            Manage platform accounts, access status and administrative privileges.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading || isRefetching}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer self-start sm:self-auto disabled:opacity-60"
        >
          <RefreshCw size={13} strokeWidth={2.2} className={isLoading || isRefetching ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
          <span>Refresh Users</span>
        </button>
      </div>

      {/* ── 2. Summary Metrics Strip ─────────────────────────── */}
      <section aria-label="User Summary Metrics" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          {/* Total Users */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Total Users</span>
              <div className="size-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0">
                <Users size={16} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
              <CountUp target={globalTotalUsers} />
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">Registered platform accounts</span>
          </div>

          {/* Active Users */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Active</span>
              <div className="size-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 shrink-0">
                <UserCheck size={16} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
              <CountUp target={globalActiveUsers} />
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">Accounts with full access</span>
          </div>

          {/* Suspended Users */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Suspended</span>
              <div className="size-8 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shadow-md shadow-rose-500/25 shrink-0">
                <UserX size={16} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-rose-600 dark:text-rose-400 tabular-nums font-mono">
              <CountUp target={globalSuspendedUsers} />
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">Temporarily revoked access</span>
          </div>

          {/* Platform Admins */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Platform Admins</span>
              <div className="size-8 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-purple-500/25 shrink-0">
                <Shield size={16} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-purple-600 dark:text-purple-400 tabular-nums font-mono">
              <CountUp target={globalPlatformAdmins} />
            </div>
            <span className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">Users with platform-wide access</span>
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
            placeholder="Search by name or email..."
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
            aria-label="Filter by status"
            className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-primary)] transition font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active Only</option>
            <option value="SUSPENDED">Suspended Only</option>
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
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
              adminOnly
                ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 shadow-2xs'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            <ShieldCheck size={14} className={adminOnly ? 'text-purple-600 dark:text-purple-400' : 'text-[var(--text-muted)]'} />
            <span>Platform Admins only</span>
          </button>
        </div>
      </div>

      {/* ── 4. User Data Table ───────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4 sm:px-5">User</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Platform Role</th>
                <th className="py-3.5 px-4">Organizations</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4">Joined</th>
                <th className="py-3.5 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {isLoading ? (
                // Loading Skeleton Rows
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="py-4 px-4 sm:px-5">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-full bg-[var(--bg-elevated)]" />
                        <div className="space-y-1.5">
                          <div className="h-3.5 w-32 rounded bg-[var(--bg-elevated)]" />
                          <div className="h-2.5 w-44 rounded bg-[var(--bg-elevated)]" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4"><div className="h-5 w-16 rounded-full bg-[var(--bg-elevated)]" /></td>
                    <td className="py-4 px-4"><div className="h-5 w-24 rounded-full bg-[var(--bg-elevated)]" /></td>
                    <td className="py-4 px-4"><div className="h-4 w-8 rounded bg-[var(--bg-elevated)]" /></td>
                    <td className="py-4 px-4"><div className="h-3.5 w-20 rounded bg-[var(--bg-elevated)]" /></td>
                    <td className="py-4 px-4"><div className="h-3.5 w-20 rounded bg-[var(--bg-elevated)]" /></td>
                    <td className="py-4 px-4 sm:px-5 text-right"><div className="size-7 rounded bg-[var(--bg-elevated)] ml-auto" /></td>
                  </tr>
                ))
              ) : error ? (
                // API Error State
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center text-rose-500">
                    <AlertTriangle size={24} className="mx-auto mb-2 text-rose-500" />
                    <p className="font-semibold text-xs">Failed to load platform users</p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-1">{error instanceof Error ? error.message : 'Unknown network error'}</p>
                    <button
                      onClick={() => refetchUsers()}
                      className="mt-3 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
                    >
                      Try Again
                    </button>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                // Empty / No Results State
                <tr>
                  <td colSpan={7} className="py-16 px-6 text-center text-[var(--text-muted)]">
                    <Users size={32} className="mx-auto mb-2 text-[var(--text-muted)]/60" />
                    <p className="font-semibold text-xs text-[var(--text-primary)]">
                      {search || statusFilter !== 'all' || adminOnly ? 'No matching users found' : 'No users registered on the platform'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5 max-w-sm mx-auto">
                      {search || statusFilter !== 'all' || adminOnly
                        ? 'Try adjusting or clearing your search filters to find registered users.'
                        : 'New user accounts will appear here once registered.'}
                    </p>
                    {(search || statusFilter !== 'all' || adminOnly) && (
                      <button
                        onClick={() => {
                          setSearch('');
                          setStatusFilter('all');
                          setAdminOnly(false);
                          setPage(0);
                          updateUrlParams('', 'all', false);
                        }}
                        className="mt-3 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                      >
                        Clear Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isPlatformAdmin = user.is_platform_admin || user.platform_role === 'ADMIN' || user.role === 'ADMIN';
                  const isSuspended = user.status === 'SUSPENDED';
                  const displayName = user.full_name || `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() || user.email;
                  const initial = (user.first_name?.[0] || user.firstName?.[0] || displayName[0] || 'U').toUpperCase();
                  const isMenuOpen = activeMenuUserId === user.id;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => router.push(`/admin/users/${user.id}`)}
                      className="hover:bg-[var(--bg-elevated)]/40 transition-colors group cursor-pointer h-[56px]"
                    >
                      {/* 1. User Column */}
                      <td className="py-3 px-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          {/* Avatar */}
                          <div
                            className={`size-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isPlatformAdmin
                                ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white border-purple-400/40 shadow-md shadow-purple-500/25 ring-2 ring-purple-500/25'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-default)] shadow-2xs'
                            }`}
                          >
                            {initial}
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[13px] text-[var(--text-primary)] truncate max-w-[200px] group-hover:text-[var(--accent-primary)] transition">
                                {displayName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[11px] font-mono text-[var(--text-muted)] truncate max-w-[220px]">
                                {user.email}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleCopyEmail(e, user.email)}
                                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition p-0.5 rounded"
                                title="Copy Email"
                              >
                                {copiedEmail === user.email ? (
                                  <Check size={11} className="text-emerald-500" />
                                ) : (
                                  <Copy size={11} />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Status Column */}
                      <td className="py-3 px-4">
                        {isSuspended ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-rose-500/40 shadow-2xs">
                            <span className="size-1.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
                            Suspended
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-emerald-500/40 shadow-2xs">
                            <span className="size-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
                            Active
                          </span>
                        )}
                      </td>

                      {/* 3. Platform Role Column */}
                      <td className="py-3 px-4">
                        {isPlatformAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-purple-500/40 shadow-2xs">
                            <Shield size={12} className="text-purple-600 dark:text-purple-400" />
                            Platform Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                            User
                          </span>
                        )}
                      </td>

                      {/* 4. Organizations Column */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                          <Building2 size={12} className="text-[var(--text-muted)]" />
                          {user.organizations_count ?? 0}
                        </span>
                      </td>

                      {/* 5. Last Login Column */}
                      <td className="py-3 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap">
                        {user.last_login_at
                          ? new Date(user.last_login_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      {/* 6. Joined Date Column */}
                      <td className="py-3 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap">
                        {user.created_at
                          ? new Date(user.created_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      {/* 7. Actions Column (Compact Menu) */}
                      <td className="py-3 px-4 sm:px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="relative inline-block text-left" ref={isMenuOpen ? menuRef : null}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuUserId(isMenuOpen ? null : user.id);
                            }}
                            className="size-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-default)] transition"
                            title="Actions"
                          >
                            <MoreHorizontal size={16} />
                          </button>

                          {/* Dropdown Menu */}
                          {isMenuOpen && (
                            <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-lg py-1 text-left text-xs font-medium">
                              <Link
                                href={`/admin/users/${user.id}`}
                                onClick={() => setActiveMenuUserId(null)}
                                className="flex items-center gap-2 px-3.5 py-2 text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
                              >
                                <ExternalLink size={13} className="text-[var(--text-muted)]" />
                                <span>View Details</span>
                              </Link>

                              <div className="my-1 border-t border-[var(--border-subtle)]" />

                              {/* Suspend / Reactivate */}
                              {isSuspended ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuUserId(null);
                                    setConfirmDialog({ open: true, user, action: 'activate' });
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-emerald-600 dark:text-emerald-400 hover:bg-[var(--bg-elevated)] transition text-left cursor-pointer"
                                >
                                  <UserCheck size={13} />
                                  <span>Reactivate Account</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuUserId(null);
                                    setConfirmDialog({ open: true, user, action: 'suspend' });
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-[var(--bg-elevated)] transition text-left cursor-pointer"
                                >
                                  <UserX size={13} />
                                  <span>Suspend Account</span>
                                </button>
                              )}

                              {/* Promote / Demote Platform Admin */}
                              {isPlatformAdmin ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuUserId(null);
                                    setConfirmDialog({ open: true, user, action: 'demote' });
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-amber-600 dark:text-amber-400 hover:bg-[var(--bg-elevated)] transition text-left cursor-pointer"
                                >
                                  <ShieldAlert size={13} />
                                  <span>Revoke Admin</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuUserId(null);
                                    setConfirmDialog({ open: true, user, action: 'promote' });
                                  }}
                                  className="w-full flex items-center gap-2 px-3.5 py-2 text-purple-600 dark:text-purple-400 hover:bg-[var(--bg-elevated)] transition text-left cursor-pointer"
                                >
                                  <ShieldCheck size={13} />
                                  <span>Make Platform Admin</span>
                                </button>
                              )}
                            </div>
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
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 text-xs text-[var(--text-muted)] gap-3">
            <div>
              Showing <span className="font-semibold text-[var(--text-primary)] font-mono">{startRecord}</span>–
              <span className="font-semibold text-[var(--text-primary)] font-mono">{endRecord}</span> of{' '}
              <span className="font-semibold text-[var(--text-primary)] font-mono">{total}</span> users
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] disabled:opacity-40 hover:bg-[var(--bg-hover)] transition flex items-center gap-1 font-medium cursor-pointer"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <span className="text-[11px] font-mono px-2">
                Page {page + 1} of {totalPages}
              </span>
              <button
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] disabled:opacity-40 hover:bg-[var(--bg-hover)] transition flex items-center gap-1 font-medium cursor-pointer"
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
            ? `Are you sure you want to suspend "${confirmDialog.user?.email}"? All active sessions will be immediately terminated and the user will lose system access.`
            : confirmDialog.action === 'activate'
            ? `Reactivate account access for "${confirmDialog.user?.email}"? The user will need to log in again.`
            : confirmDialog.action === 'promote'
            ? `Elevate "${confirmDialog.user?.email}" to Platform Administrator? This grants platform-wide authority over all tenants, users, billing, and scanner fleets.`
            : `Revoke Platform Admin authority from "${confirmDialog.user?.email}"? The platform protects against removing the last active administrator.`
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
