// Path: src/app/admin/users/page.tsx
// Authoritative Pentoolkit V2 Platform Users Directory & Identity Governance Console (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import {
  usePlatformUsers,
  usePlatformOverview,
  useUpdatePlatformUserStatus,
  useUpdatePlatformRole,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type { PlatformUser, PlatformUserSortBy } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { UserHeader } from './_components/UserHeader';
import { UserSecurityAlertBanner } from './_components/UserSecurityAlertBanner';
import { UserKpiCards } from './_components/UserKpiCards';
import { UserGovernanceGrid } from './_components/UserGovernanceGrid';
import { UserFilterBar, type DateRangeValue } from './_components/UserFilterBar';
import { UserTable } from './_components/UserTable';
import { UserTechnicalDetails } from './_components/UserTechnicalDetails';
import { UserActionModals } from './_components/UserActionModals';

const VALID_SORT_BY: PlatformUserSortBy[] = [
  'last_active_desc',
  'last_active_asc',
  'joined_desc',
  'joined_asc',
];

function parseSortBy(raw: string | null | undefined): PlatformUserSortBy {
  return VALID_SORT_BY.includes(raw as PlatformUserSortBy)
    ? (raw as PlatformUserSortBy)
    : 'last_active_desc';
}

function AdminUsersPageContent() {
  const { success, error: showError, info: showInfo } = useToast();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [search, setSearch] = useState(searchParams?.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [statusFilter, setStatusFilter] = useState<string>(searchParams?.get('status') || 'all');
  const [adminOnly, setAdminOnly] = useState(searchParams?.get('is_platform_admin') === 'true');
  const [sortBy, setSortBy] = useState<PlatformUserSortBy>(() =>
    parseSortBy(searchParams?.get('sort_by')),
  );
  const [joinedRange, setJoinedRange] = useState<DateRangeValue>(() => ({
    from: searchParams?.get('joined_from') || '',
    to: searchParams?.get('joined_to') || '',
  }));
  const [lastActiveRange, setLastActiveRange] = useState<DateRangeValue>(() => ({
    from: searchParams?.get('last_active_from') || '',
    to: searchParams?.get('last_active_to') || '',
  }));
  const [page, setPage] = useState(0);
  const limit = 20;

  // Keep the URL shareable WITHOUT a Next.js navigation: router.replace() re-renders the route
  // (and can re-suspend it), which is what made the whole page flicker and drop input focus.
  const updateUrlParams = (
    newSearch: string,
    newStatus: string,
    newAdmin: boolean,
    newSortBy: PlatformUserSortBy = sortBy,
    newJoined: DateRangeValue = joinedRange,
    newLastActive: DateRangeValue = lastActiveRange,
  ) => {
    const params = new URLSearchParams();
    if (newSearch.trim()) params.set('search', newSearch.trim());
    if (newStatus !== 'all') params.set('status', newStatus);
    if (newAdmin) params.set('is_platform_admin', 'true');
    if (newSortBy !== 'last_active_desc') params.set('sort_by', newSortBy);
    if (newJoined.from) params.set('joined_from', newJoined.from);
    if (newJoined.to) params.set('joined_to', newJoined.to);
    if (newLastActive.from) params.set('last_active_from', newLastActive.from);
    if (newLastActive.to) params.set('last_active_to', newLastActive.to);
    const query = params.toString();
    window.history.replaceState(window.history.state, '', query ? `${pathname}?${query}` : pathname);
  };

  // Debounce search input by 300ms. Nothing happens (no timer, no URL write, no request) unless the
  // trimmed text actually differs from what the table is already showing.
  useEffect(() => {
    if (search.trim() === debouncedSearch.trim()) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0); // reset paging only when the new search is applied, not on every keystroke
      updateUrlParams(search, statusFilter, adminOnly);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, debouncedSearch]);

  // Real global platform counters
  const { data: overview, refetch: refetchOverview, dataUpdatedAt: overviewUpdatedAt } = usePlatformOverview();

  // Paginated user directory query
  const {
    data: usersData,
    isLoading,
    error,
    refetch: refetchUsers,
    isRefetching,
    isPlaceholderData,
    dataUpdatedAt: usersUpdatedAt,
  } = usePlatformUsers(
    {
      search: debouncedSearch.trim() || undefined,
      status: statusFilter !== 'all' ? statusFilter : undefined,
      is_platform_admin: adminOnly ? true : undefined,
      sort_by: sortBy,
      joined_from: joinedRange.from || undefined,
      joined_to: joinedRange.to || undefined,
      last_active_from: lastActiveRange.from || undefined,
      last_active_to: lastActiveRange.to || undefined,
      limit,
      offset: page * limit,
    },
    { keepPreviousData: true }
  );

  // Auto-polling (15s)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      refetchUsers();
      refetchOverview();
    }, 15_000);
    return () => clearInterval(interval);
  }, [autoRefresh, refetchUsers, refetchOverview]);

  const updateStatusMutation = useUpdatePlatformUserStatus();
  const updateRoleMutation = useUpdatePlatformRole();

  const handleRefresh = async () => {
    await Promise.all([refetchUsers(), refetchOverview()]);
    success('Platform users directory updated.');
  };

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    user?: PlatformUser;
    action?: 'suspend' | 'activate' | 'promote' | 'demote';
  }>({ open: false });

  const handleOpenConfirm = (user: PlatformUser, action: 'suspend' | 'activate' | 'promote' | 'demote') => {
    setConfirmDialog({ open: true, user, action });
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
      refetchUsers();
    } catch (err: unknown) {
      showError('Action Failed', extractApiError(err, 'Failed to update user authority or status'));
    }
  };

  const handleClearFilters = () => {
    const emptyRange: DateRangeValue = { from: '', to: '' };
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setAdminOnly(false);
    setSortBy('last_active_desc');
    setJoinedRange(emptyRange);
    setLastActiveRange(emptyRange);
    setPage(0);
    updateUrlParams('', 'all', false, 'last_active_desc', emptyRange, emptyRange);
  };

  const users = usersData?.items ?? [];
  const total = usersData?.total ?? 0;

  // Global verified counters from backend
  const globalTotalUsers = overview?.metrics?.total_users ?? total;
  const globalActiveUsers = overview?.metrics?.active_users ?? 0;
  const globalSuspendedUsers = overview?.metrics?.suspended_users ?? 0;
  const globalPlatformAdmins = overview?.metrics?.platform_admins ?? 0;

  const dataUpdatedAt = usersUpdatedAt || overviewUpdatedAt;
  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header ───────────────────────────────── */}
      <UserHeader
        globalTotalUsers={globalTotalUsers}
        globalPlatformAdmins={globalPlatformAdmins}
        globalSuspendedUsers={globalSuspendedUsers}
        autoRefresh={autoRefresh}
        onAutoRefreshToggle={setAutoRefresh}
        onRefresh={handleRefresh}
        isLoading={isLoading}
        isRefetching={isRefetching}
        updatedString={updatedString}
      />

      {/* ── 2. Directory Governance Notice Area ───────────────────────────── */}
      <UserSecurityAlertBanner
        suspendedCount={globalSuspendedUsers}
        onFilterSuspended={() => {
          setStatusFilter('SUSPENDED');
          updateUrlParams(search, 'SUSPENDED', adminOnly);
          setPage(0);
        }}
      />

      {/* ── 3. Four Bold KPI Telemetry Cards ─────────────────────────────── */}
      <UserKpiCards
        totalUsers={globalTotalUsers}
        activeUsers={globalActiveUsers}
        suspendedUsers={globalSuspendedUsers}
        platformAdmins={globalPlatformAdmins}
      />

      {/* ── 4. Search & Filters Bar ──────────────────────────────────────── */}
      <UserFilterBar
        search={search}
        statusFilter={statusFilter}
        adminOnly={adminOnly}
        sortBy={sortBy}
        joinedRange={joinedRange}
        lastActiveRange={lastActiveRange}
        totalUsers={total}
        onSearchChange={(val) => {
          setSearch(val);
        }}
        onStatusFilterChange={(val) => {
          setStatusFilter(val);
          updateUrlParams(search, val, adminOnly);
          setPage(0);
        }}
        onAdminOnlyToggle={() => {
          const next = !adminOnly;
          setAdminOnly(next);
          setPage(0);
          updateUrlParams(search, statusFilter, next);
        }}
        onSortByChange={(val) => {
          setSortBy(val);
          setPage(0);
          updateUrlParams(search, statusFilter, adminOnly, val);
        }}
        onJoinedRangeChange={(val) => {
          setJoinedRange(val);
          setPage(0);
          updateUrlParams(search, statusFilter, adminOnly, sortBy, val);
        }}
        onLastActiveRangeChange={(val) => {
          setLastActiveRange(val);
          setPage(0);
          updateUrlParams(search, statusFilter, adminOnly, sortBy, joinedRange, val);
        }}
        onClearFilters={handleClearFilters}
      />

      {/* ── 5. Interactive Users Table ───────────────────────────────────── */}
      <UserTable
        users={users}
        total={total}
        page={page}
        limit={limit}
        isLoading={isLoading}
        isRefreshing={isPlaceholderData}
        error={error}
        hasActiveFilters={Boolean(
          search.trim() ||
            statusFilter !== 'all' ||
            adminOnly ||
            sortBy !== 'last_active_desc' ||
            joinedRange.from ||
            joinedRange.to ||
            lastActiveRange.from ||
            lastActiveRange.to,
        )}
        onPageChange={setPage}
        onRefetch={refetchUsers}
        onOpenConfirm={handleOpenConfirm}
        onClearFilters={handleClearFilters}
      />

      {/* ── 6. Access Level Distribution & Auth Subsystems Grid ──────────── */}
      <UserGovernanceGrid
        totalUsers={globalTotalUsers}
        activeUsers={globalActiveUsers}
        suspendedUsers={globalSuspendedUsers}
        platformAdmins={globalPlatformAdmins}
      />

      {/* ── 7. Collapsible Technical Details ─────────────────────────────── */}
      <UserTechnicalDetails />

      {/* ── 8. Confirmation Action Modal ─────────────────────────────────── */}
      <UserActionModals
        confirmDialog={confirmDialog}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-[#64748B] flex items-center justify-center gap-2">
          <RefreshCw size={16} className="animate-spin text-[#5B4BDB]" />
          <span>Loading platform users directory…</span>
        </div>
      }
    >
      <AdminUsersPageContent />
    </Suspense>
  );
}
