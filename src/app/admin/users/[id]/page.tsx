// Path: src/app/admin/users/[id]/page.tsx
// Authoritative Pentoolkit V2 Platform User Detail & Security Telemetry Console (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle, RefreshCw } from 'lucide-react';
import {
  usePlatformUser,
  usePlatformUserSessions,
  usePlatformUserLoginHistory,
  usePlatformUserScans,
  useRevokePlatformUserSession,
  useRevokeAllPlatformUserSessions,
  useUpdatePlatformUserStatus,
  useUpdatePlatformRole,
} from '@/features/platform-admin/hooks/use-platform-admin';
import type {
  PlatformUserSession,
  PlatformUserAuthLog,
  PlatformUserRecentScan,
} from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

import { LOGS_PER_PAGE, SCANS_PER_PAGE } from './_components/utils';
import { UserDetailHeader } from './_components/UserDetailHeader';
import { UserDetailHero } from './_components/UserDetailHero';
import { UserDetailMetrics } from './_components/UserDetailMetrics';
import { UserDetailTabsNav, type UserDetailTab } from './_components/UserDetailTabsNav';
import { UserDetailOrganizationsTab } from './_components/UserDetailOrganizationsTab';
import { UserDetailSessionsTab } from './_components/UserDetailSessionsTab';
import { UserDetailAuthLogsTab } from './_components/UserDetailAuthLogsTab';
import { UserDetailScansTab } from './_components/UserDetailScansTab';
import { UserDetailAccountMetaTab } from './_components/UserDetailAccountMetaTab';
import { UserDetailConfirmModal, type UserDetailAction } from './_components/UserDetailConfirmModal';

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;

  const { success, error: showError, info: showInfo } = useToast();

  // Queries
  const {
    data: user,
    isLoading,
    error,
    refetch: refetchUser,
    isRefetching,
  } = usePlatformUser(userId);

  const {
    data: sessions,
    isLoading: isSessionsLoading,
    refetch: refetchSessions,
  } = usePlatformUserSessions(userId);

  // Tabs & filters state
  const [activeTab, setActiveTab] = useState<UserDetailTab>('organizations');
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'failed' | 'security'>('all');
  const [logPage, setLogPage] = useState<number>(1);
  const [scanFilter, setScanFilter] = useState<'ALL' | 'COMPLETED' | 'RUNNING' | 'FAILED' | 'QUEUED'>('ALL');
  const [scanPage, setScanPage] = useState<number>(1);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Paginated Auth Logs query
  const logOffset = (logPage - 1) * LOGS_PER_PAGE;
  const {
    data: authLogsData,
    isLoading: isLogsLoading,
    isError: isLogsError,
    refetch: refetchLogs,
  } = usePlatformUserLoginHistory(userId, {
    status: logFilter,
    limit: LOGS_PER_PAGE,
    offset: logOffset,
  });

  // Paginated Scans query
  const scanOffset = (scanPage - 1) * SCANS_PER_PAGE;
  const {
    data: scansData,
    isLoading: isScansLoading,
    isError: isScansError,
    refetch: refetchScans,
  } = usePlatformUserScans(userId, {
    status: scanFilter !== 'ALL' ? scanFilter.toLowerCase() : undefined,
    limit: SCANS_PER_PAGE,
    offset: scanOffset,
  });

  // Mutations
  const updateStatusMutation = useUpdatePlatformUserStatus();
  const updateRoleMutation = useUpdatePlatformRole();
  const revokeSessionMutation = useRevokePlatformUserSession();
  const revokeAllSessionsMutation = useRevokeAllPlatformUserSessions();

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action?: UserDetailAction;
    sessionId?: string;
  }>({ open: false });

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    success(`${field} copied to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleRefreshAll = () => {
    refetchUser();
    refetchSessions();
    refetchLogs();
    refetchScans();
  };

  const handleLogFilterChange = (newFilter: 'all' | 'success' | 'failed' | 'security') => {
    setLogFilter(newFilter);
    setLogPage(1);
  };

  const handleScanFilterChange = (newFilter: 'ALL' | 'COMPLETED' | 'RUNNING' | 'FAILED' | 'QUEUED') => {
    setScanFilter(newFilter);
    setScanPage(1);
  };

  const handleExecuteAction = async () => {
    if (!user || !confirmDialog.action) return;

    try {
      if (confirmDialog.action === 'suspend') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'SUSPENDED', reason: 'Administrative suspension via User Detail Console' },
        });
        showInfo(`User account "${user.email}" suspended and all sessions terminated`);
      } else if (confirmDialog.action === 'activate') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'ACTIVE', reason: 'Administrative reactivation via User Detail Console' },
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
      } else if (confirmDialog.action === 'revoke_session' && confirmDialog.sessionId) {
        await revokeSessionMutation.mutateAsync({
          userId: user.id,
          sessionId: confirmDialog.sessionId,
        });
        success(`Session "${confirmDialog.sessionId}" successfully revoked`);
      } else if (confirmDialog.action === 'revoke_all_sessions') {
        const res = await revokeAllSessionsMutation.mutateAsync({
          userId: user.id,
        });
        success(`Successfully revoked ${res.revoked_count} active session(s)`);
      }
      setConfirmDialog({ open: false });
      handleRefreshAll();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action Failed', e?.response?.data?.message || e?.message || 'Failed to execute requested action');
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw size={28} className="animate-spin text-[var(--accent-primary)]" />
        <span className="font-bold text-xs text-[var(--text-muted)]">
          Loading user profile and security telemetry...
        </span>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="w-full space-y-4 pb-16">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
        >
          <ArrowLeft size={14} /> Back to Users Directory
        </Link>
        <div className="p-8 rounded-2xl bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] text-sm space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-bold text-base text-[#991B1B]">
            <AlertTriangle size={18} className="text-[#DC2626]" /> Failed to load user details
          </div>
          <p className="text-xs text-[#64748B]">
            {(error as Error)?.message || `User '${userId}' not found.`}
          </p>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  const activeSessionsList: PlatformUserSession[] = sessions ?? user.sessions ?? [];
  const activeSessionsCount = activeSessionsList.length;
  const totalScans = user.usage?.scans_count ?? 0;
  const totalScheduledScans = user.usage?.scheduled_scans_count ?? 0;
  const memberships = user.memberships ?? [];
  const authLogsList: PlatformUserAuthLog[] = authLogsData?.items ?? user.auth_logs ?? [];
  const totalLogsCount = authLogsData?.total ?? authLogsList.length;
  const scansList: PlatformUserRecentScan[] = scansData?.items ?? user.recent_scans ?? [];
  const totalScansCount =
    scansData?.total ?? user.usage?.scans_count ?? user.recent_scans?.length ?? scansList.length;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── Top Breadcrumb & Action Header ──────────────────── */}
      <UserDetailHeader
        user={user}
        isRefetching={isRefetching}
        isLoading={isLoading}
        isPendingStatus={updateStatusMutation.isPending}
        isPendingRole={updateRoleMutation.isPending}
        onRefresh={handleRefreshAll}
        onOpenConfirm={(action) => setConfirmDialog({ open: true, action })}
      />

      {/* ── 1. User Identity & Governance Hero Card ─────────── */}
      <UserDetailHero
        user={user}
        copiedField={copiedField}
        onCopy={handleCopy}
      />

      {/* ── 2. Real Telemetry & Usage Metrics Grid ───────────── */}
      <UserDetailMetrics
        membershipsCount={memberships.length}
        totalScans={totalScans}
        totalScheduledScans={totalScheduledScans}
        activeSessionsCount={activeSessionsCount}
      />

      {/* ── 3. Segmented Tabs Navigation ────────────────────── */}
      <UserDetailTabsNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        membershipsCount={memberships.length}
        activeSessionsCount={activeSessionsCount}
        logsCount={totalLogsCount}
        scansCount={totalScansCount}
      />

      {/* ── 4. Tab Content Panels ───────────────────────────── */}
      {activeTab === 'organizations' && (
        <UserDetailOrganizationsTab memberships={memberships} />
      )}

      {activeTab === 'sessions' && (
        <UserDetailSessionsTab
          sessions={activeSessionsList}
          isLoading={isSessionsLoading}
          isPendingRevokeAll={revokeAllSessionsMutation.isPending}
          isPendingRevokeSingle={revokeSessionMutation.isPending}
          onRevokeSession={(sessionId) =>
            setConfirmDialog({ open: true, action: 'revoke_session', sessionId })
          }
          onRevokeAllSessions={() =>
            setConfirmDialog({ open: true, action: 'revoke_all_sessions' })
          }
        />
      )}

      {activeTab === 'logs' && (
        <UserDetailAuthLogsTab
          authLogsList={authLogsList}
          totalLogs={totalLogsCount}
          logFilter={logFilter}
          logPage={logPage}
          logsPerPage={LOGS_PER_PAGE}
          isLoading={isLogsLoading}
          isError={isLogsError}
          onFilterChange={handleLogFilterChange}
          onPageChange={setLogPage}
          onRefetch={refetchLogs}
        />
      )}

      {activeTab === 'scans' && (
        <UserDetailScansTab
          scansList={scansList}
          totalScansCount={totalScansCount}
          scanFilter={scanFilter}
          scanPage={scanPage}
          scansPerPage={SCANS_PER_PAGE}
          isLoading={isScansLoading}
          isError={isScansError}
          onFilterChange={handleScanFilterChange}
          onPageChange={setScanPage}
          onRefetch={refetchScans}
        />
      )}

      {activeTab === 'meta' && (
        <UserDetailAccountMetaTab user={user} />
      )}

      {/* ── Confirmation Modal ───────────────────────────────── */}
      <UserDetailConfirmModal
        confirmDialog={confirmDialog}
        userEmail={user.email}
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}
