// Path: src/app/admin/users/[id]/page.tsx
// Authoritative Pentoolkit V2 Platform User Detail & Security Telemetry Console (FE-V2-PLATFORM-ADMIN-3)

'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Calendar,
  Mail,
  User as UserIcon,
  Phone,
  Check,
  Copy,
  Clock,
  Laptop,
  History,
  Activity,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  UserX,
  UserCheck,
  CheckCircle2,
  XCircle,
  Radio,
  Lock,
  LogOut,
  Trash2,
  Globe,
  Smartphone,
  Server,
  Filter,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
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
import type { PlatformUserSession, PlatformUserAuthLog, PlatformUserRecentScan } from '@/features/platform-admin/types';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';
import { formatOrgName } from '@/lib/utils/string';

const LOGS_PER_PAGE = 20;
const SCANS_PER_PAGE = 10;

function formatAuthEvent(event?: string): string {
  if (!event) return 'Unknown Event';
  const MAP: Record<string, string> = {
    LOGIN_SUCCESS: 'Login Success',
    LOGIN_FAILED: 'Login Failed',
    OAUTH_SUCCESS: 'OAuth Login Success',
    OAUTH_FAILED: 'OAuth Login Failed',
    OAUTH_INITIATED: 'OAuth Initiated',
    SESSION_CREATED: 'Session Created',
    SESSION_EXPIRED: 'Session Expired',
    SESSION_INVALID: 'Session Invalid',
    SESSION_FINGERPRINT_MISMATCH: 'Session Fingerprint Mismatch',
    LOGOUT: 'Logout',
    LOGOUT_ALL: 'All Sessions Revoked',
    ACCOUNT_LOCKED: 'Account Locked',
    ACCOUNT_SUSPENDED: 'Account Suspended',
    REGISTER_SUCCESS: 'Registration Success',
    REGISTER_FAILED: 'Registration Failed',
    OTP_REQUESTED: 'OTP Requested',
    OTP_VERIFIED: 'OTP Verified',
    OTP_FAILED: 'OTP Failed',
    OTP_EXPIRED: 'OTP Expired',
    OTP_MAX_ATTEMPTS: 'OTP Max Attempts',
    OTP_RATE_LIMITED: 'OTP Rate Limited',
    PASSWORD_CHANGED: 'Password Changed',
    PASSWORD_RESET_REQUESTED: 'Password Reset Requested',
  };
  if (MAP[event]) return MAP[event];
  return event
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function formatAuthMetadata(metadata?: Record<string, any> | string | null): string | null {
  if (!metadata) return null;
  let parsed: Record<string, any> = {};
  if (typeof metadata === 'string') {
    try {
      parsed = JSON.parse(metadata);
    } catch {
      return metadata;
    }
  } else if (typeof metadata === 'object') {
    parsed = metadata;
  }
  const entries = Object.entries(parsed).filter(
    ([k, v]) => v !== null && v !== undefined && v !== '' && k !== 'ip_address' && k !== 'user_agent'
  );
  if (entries.length === 0) return null;

  return entries
    .map(([k, v]) => {
      const keyLabel = k.replace(/_/g, ' ');
      return `${keyLabel}: ${typeof v === 'object' ? JSON.stringify(v) : v}`;
    })
    .join(' • ');
}

function formatLogTimestamp(isoString?: string | null): { formatted: string; full: string } {
  if (!isoString) return { formatted: '—', full: 'No timestamp' };
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return { formatted: '—', full: isoString };

    const datePart = d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    return {
      formatted: `${datePart} · ${timePart}`,
      full: `${d.toLocaleString()} (${isoString})`,
    };
  } catch {
    return { formatted: '—', full: isoString };
  }
}

function formatScanStatus(status?: string): { label: string; badgeClass: string; dotClass: string } {
  const s = (status || '').toUpperCase();
  if (s === 'COMPLETED') {
    return {
      label: 'Completed',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
      dotClass: 'bg-emerald-500',
    };
  }
  if (s === 'RUNNING') {
    return {
      label: 'Running',
      badgeClass: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30 animate-pulse',
      dotClass: 'bg-blue-500 animate-ping',
    };
  }
  if (s === 'QUEUED' || s === 'INITIALIZING') {
    return {
      label: s === 'INITIALIZING' ? 'Initializing' : 'Queued',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30',
      dotClass: 'bg-amber-500',
    };
  }
  if (s === 'FAILED' || s === 'TIMEOUT') {
    return {
      label: s === 'TIMEOUT' ? 'Timed Out' : 'Failed',
      badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
      dotClass: 'bg-rose-500',
    };
  }
  if (s === 'CANCELLED' || s === 'CANCELLING' || s === 'ABORTED') {
    return {
      label: 'Cancelled',
      badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]',
      dotClass: 'bg-gray-400',
    };
  }
  return {
    label: s || 'Unknown',
    badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]',
    dotClass: 'bg-gray-400',
  };
}

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;

  const { data: user, isLoading, error, refetch: refetchUser, isRefetching } = usePlatformUser(userId);
  const { data: sessions, isLoading: isSessionsLoading, refetch: refetchSessions } = usePlatformUserSessions(userId);

  const [activeTab, setActiveTab] = useState<'organizations' | 'sessions' | 'logs' | 'scans' | 'meta'>('organizations');
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'failed' | 'security'>('all');
  const [logPage, setLogPage] = useState<number>(1);

  const [scanFilter, setScanFilter] = useState<'ALL' | 'COMPLETED' | 'RUNNING' | 'FAILED' | 'QUEUED'>('ALL');
  const [scanPage, setScanPage] = useState<number>(1);
  const [copiedField, setCopiedField] = useState<string | null>(null);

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

  const handleFilterChange = (newFilter: 'all' | 'success' | 'failed' | 'security') => {
    setLogFilter(newFilter);
    setLogPage(1);
  };

  const handleScanFilterChange = (newFilter: 'ALL' | 'COMPLETED' | 'RUNNING' | 'FAILED' | 'QUEUED') => {
    setScanFilter(newFilter);
    setScanPage(1);
  };

  const { success, error: showError, info: showInfo } = useToast();
  const updateStatusMutation = useUpdatePlatformUserStatus();
  const updateRoleMutation = useUpdatePlatformRole();
  const revokeSessionMutation = useRevokePlatformUserSession();
  const revokeAllSessionsMutation = useRevokeAllPlatformUserSessions();

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action?: 'suspend' | 'activate' | 'promote' | 'demote' | 'revoke_session' | 'revoke_all_sessions';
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
        <span className="font-bold text-xs text-[var(--text-muted)]">Loading user profile and security telemetry...</span>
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
        <div className="p-8 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-sm space-y-3 shadow-xs">
          <div className="flex items-center gap-2 font-bold text-base">
            <AlertTriangle size={18} /> Failed to load user details
          </div>
          <p className="text-xs text-[var(--text-muted)]">{(error as Error)?.message || `User '${userId}' not found.`}</p>
          <button
            onClick={handleRefreshAll}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
          >
            Retry Loading
          </button>
        </div>
      </div>
    );
  }

  const isPlatformAdmin = user.is_platform_admin || user.role === 'ADMIN' || user.platform_role === 'ADMIN';
  const isSuspended = user.status === 'SUSPENDED';
  const displayName = user.full_name || `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() || user.email;
  const initial = (user.first_name?.[0] || user.firstName?.[0] || displayName[0] || 'U').toUpperCase();

  const activeSessionsList: PlatformUserSession[] = sessions ?? user.sessions ?? [];
  const activeSessionsCount = activeSessionsList.length;
  const totalScans = user.usage?.scans_count ?? 0;
  const totalScheduledScans = user.usage?.scheduled_scans_count ?? 0;
  const memberships = user.memberships ?? [];
  const authLogsList: PlatformUserAuthLog[] = authLogsData?.items ?? user.auth_logs ?? [];
  const scansList: PlatformUserRecentScan[] = scansData?.items ?? user.recent_scans ?? [];
  const totalScansCount = scansData?.total ?? user.usage?.scans_count ?? user.recent_scans?.length ?? scansList.length;
  const totalScanPages = Math.max(1, Math.ceil(totalScansCount / SCANS_PER_PAGE));
  const scanStart = totalScansCount === 0 ? 0 : (scanPage - 1) * SCANS_PER_PAGE + 1;
  const scanEnd = Math.min(totalScansCount, scanPage * SCANS_PER_PAGE);

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── Top Breadcrumb & Action Header ──────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition self-start"
        >
          <div className="size-7 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center shadow-2xs">
            <ArrowLeft size={14} />
          </div>
          <span>Platform Users</span>
          <span className="text-[var(--border-strong)]">/</span>
          <span className="text-[var(--text-primary)] font-mono font-bold truncate max-w-[240px]">{user.email}</span>
        </Link>

        {/* High-Contrast Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Refresh Button */}
          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isLoading || isRefetching}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] transition text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-60"
            title="Refresh user data"
          >
            <RefreshCw size={13} strokeWidth={2.2} className={isRefetching ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
            <span>Refresh</span>
          </button>

          {/* Suspend / Reactivate Action */}
          {isSuspended ? (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'activate' })}
              disabled={updateStatusMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-500/20 transition cursor-pointer disabled:opacity-60"
            >
              <UserCheck size={14} strokeWidth={2.5} />
              <span>Reactivate User</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'suspend' })}
              disabled={updateStatusMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white shadow-md shadow-rose-500/20 transition cursor-pointer disabled:opacity-60"
            >
              <UserX size={14} strokeWidth={2.5} />
              <span>Suspend Account</span>
            </button>
          )}

          {/* Platform Admin Elevation / Demotion */}
          {isPlatformAdmin ? (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'demote' })}
              disabled={updateRoleMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-card)] border-2 border-purple-500/40 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 transition shadow-2xs cursor-pointer disabled:opacity-60"
            >
              <ShieldAlert size={14} strokeWidth={2.5} />
              <span>Revoke Admin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'promote' })}
              disabled={updateRoleMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-500/20 transition cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck size={14} strokeWidth={2.5} />
              <span>Make Platform Admin</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 1. User Identity & Governance Hero Card ─────────── */}
      <section className="rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-purple-500/5 via-blue-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Avatar Pill */}
            <div className="relative size-16 sm:size-20 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-black shadow-lg shadow-purple-500/25 border-2 border-white/20 shrink-0">
              {initial}
              {isPlatformAdmin && (
                <div
                  className="absolute -bottom-1 -right-1 size-6 rounded-lg bg-amber-500 border-2 border-[var(--bg-card)] flex items-center justify-center text-white shadow-sm"
                  title="Platform Administrator"
                >
                  <Shield size={13} strokeWidth={2.5} />
                </div>
              )}
            </div>

            {/* Profile Info & IDs */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] truncate m-0">
                  {displayName}
                </h1>

                {/* Status Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  {isSuspended ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-rose-500 text-white shadow-sm shadow-rose-500/30">
                      <span className="size-1.5 rounded-full bg-white animate-pulse" />
                      Suspended
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-emerald-600 text-white shadow-sm shadow-emerald-600/30">
                      <span className="size-1.5 rounded-full bg-white" />
                      Active
                    </span>
                  )}

                  {isPlatformAdmin ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-purple-600 text-white shadow-sm shadow-purple-600/30">
                      <ShieldCheck size={12} strokeWidth={2.5} />
                      Platform Admin
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                      <UserIcon size={12} />
                      User
                    </span>
                  )}

                  {user.is_email_verified && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 size={12} />
                      Verified Email
                    </span>
                  )}
                </div>
              </div>

              {/* Email & Copyable User ID */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[var(--text-secondary)] pt-1">
                <div className="inline-flex items-center gap-1.5 font-medium">
                  <Mail size={13} className="text-[var(--text-muted)]" />
                  <span>{user.email}</span>
                </div>

                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2.5 py-1 rounded-lg border border-[var(--border-default)]">
                  <span>ID: {user.id}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('User ID', user.id)}
                    className="hover:text-[var(--text-primary)] transition cursor-pointer"
                    title="Copy User ID"
                  >
                    {copiedField === 'User ID' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                </div>

                {user.phone && (
                  <div className="inline-flex items-center gap-1.5 font-medium">
                    <Phone size={13} className="text-[var(--text-muted)]" />
                    <span>{user.phone}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Activity Snapshot */}
          <div className="flex sm:flex-col items-start sm:items-end justify-between sm:justify-center border-t md:border-t-0 md:border-l border-[var(--border-subtle)] pt-4 md:pt-0 md:pl-6 shrink-0 gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Last Session Activity
            </span>
            <div className="inline-flex items-center gap-1.5 font-mono font-bold text-xs text-[var(--text-primary)]">
              <Clock size={13} className="text-[var(--accent-primary)]" />
              <span>
                {user.last_login_at
                  ? new Date(user.last_login_at).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Never logged in'}
              </span>
            </div>
            <span className="text-[11px] text-[var(--text-muted)]">
              Registered{' '}
              {user.created_at
                ? new Date(user.created_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            </span>
          </div>
        </div>
      </section>

      {/* ── 2. Real Telemetry & Usage Metrics Grid ───────────── */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Organizations */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition hover:shadow-md">
          <div className="flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Organizations</span>
              <div className="size-9 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-2xs">
                <Building2 size={16} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-blue-600 dark:text-blue-400 tabular-nums font-mono">
              <CountUp target={memberships.length} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Tenant memberships</span>
          </div>
        </div>

        {/* Metric 2: Total Scans */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition hover:shadow-md">
          <div className="flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Total Scans</span>
              <div className="size-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-2xs">
                <Activity size={16} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
              <CountUp target={totalScans} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Security scans launched</span>
          </div>
        </div>

        {/* Metric 3: Scheduled Scans */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition hover:shadow-md">
          <div className="flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Scheduled Scans</span>
              <div className="size-9 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-2xs">
                <Calendar size={16} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-amber-600 dark:text-amber-400 tabular-nums font-mono">
              <CountUp target={totalScheduledScans} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Automated cron jobs</span>
          </div>
        </div>

        {/* Metric 4: Active Sessions */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs transition hover:shadow-md">
          <div className="flex flex-col">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Active Sessions</span>
              <div className="size-9 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-2xs">
                <Laptop size={16} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-purple-600 dark:text-purple-400 tabular-nums font-mono">
              <CountUp target={activeSessionsCount} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Connected devices & tokens</span>
          </div>
        </div>
      </section>

      {/* ── 3. Segmented Tabs Navigation ────────────────────── */}
      <div className="bg-[var(--bg-elevated)] p-1.5 rounded-2xl border border-[var(--border-default)] flex items-center gap-1.5 overflow-x-auto shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('organizations')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'organizations'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
          }`}
        >
          <Building2 size={15} />
          <span>Organization Memberships</span>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
            {memberships.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sessions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'sessions'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
          }`}
        >
          <Laptop size={15} />
          <span>Active Sessions & Devices</span>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
            {activeSessionsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'logs'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
          }`}
        >
          <History size={15} />
          <span>Security & Auth Logs</span>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
            {authLogsData?.total ?? authLogsList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scans')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'scans'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
          }`}
        >
          <Activity size={15} />
          <span>Recent Scans</span>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
            {user.recent_scans?.length ?? 0}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('meta')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'meta'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
          }`}
        >
          <Calendar size={15} />
          <span>Account Details</span>
        </button>
      </div>

      {/* ── 4. Tab Content Panels ───────────────────────────── */}

      {/* TAB 1: Organization Memberships */}
      {activeTab === 'organizations' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Building2 size={16} className="text-[var(--accent-primary)]" />
              Organization Memberships
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono font-bold">{memberships.length} memberships resolved</span>
          </div>

          {memberships.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3 px-4 sm:px-5">Organization</th>
                    <th className="py-3 px-4">Tenant Role</th>
                    <th className="py-3 px-4">Membership Status</th>
                    <th className="py-3 px-4">Joined Date</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {memberships.map((mem) => (
                    <tr key={mem.membership_id || mem.org_id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                      <td className="py-3 px-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center font-bold text-xs text-[var(--text-primary)] shadow-2xs">
                            <Building2 size={14} className="text-[var(--accent-primary)]" />
                          </div>
                          <div>
                            <Link
                              href={`/admin/organizations/${mem.org_id}`}
                              className="font-bold text-[13px] text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition"
                            >
                              {formatOrgName(mem.org_name) || mem.org_slug || mem.org_id}
                            </Link>
                            {mem.org_slug && (
                              <div className="text-[11px] font-mono text-[var(--text-muted)]">{mem.org_slug}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold capitalize bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                          {mem.role}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          {mem.status || 'ACTIVE'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-xs font-mono font-medium text-[var(--text-secondary)]">
                        {mem.joined_at
                          ? new Date(mem.joined_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="py-3 px-4 sm:px-5 text-right">
                        <Link
                          href={`/admin/organizations/${mem.org_id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] hover:underline"
                        >
                          <span>Manage Org</span>
                          <ExternalLink size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
              <Building2 size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Organization Memberships</p>
              <p>This user is not currently attached to any tenant organization.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Active Sessions & Connected Devices */}
      {activeTab === 'sessions' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                <Laptop size={16} className="text-purple-500" />
                Active Sessions & Connected Devices
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Real-time active tokens and connected endpoints. No raw session tokens are exposed.
              </p>
            </div>

            {activeSessionsList.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmDialog({ open: true, action: 'revoke_all_sessions' })}
                disabled={revokeAllSessionsMutation.isPending}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition cursor-pointer self-start sm:self-auto disabled:opacity-60 shadow-2xs"
              >
                <LogOut size={13} strokeWidth={2.2} />
                <span>Sign Out All Sessions</span>
              </button>
            )}
          </div>

          {isSessionsLoading ? (
            <div className="p-12 text-center text-xs text-[var(--text-muted)] space-y-2">
              <RefreshCw size={24} className="animate-spin text-purple-500 mx-auto" />
              <p>Loading active session telemetry...</p>
            </div>
          ) : activeSessionsList.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3 px-4 sm:px-5">Device / Client</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4">Last Activity</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4">Expires</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {activeSessionsList.map((sess) => (
                    <tr key={sess.id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                      <td className="py-3 px-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-2xs">
                            <Laptop size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-[var(--text-primary)] truncate max-w-[280px]">
                              {sess.device_label || 'Web Browser'}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[280px]">
                              {sess.user_agent || `Session ID: ${sess.id}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-xs text-[var(--text-primary)]">
                        {sess.ip_address || 'Unknown'}
                      </td>

                      <td className="py-3 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {sess.last_activity
                          ? new Date(sess.last_activity).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>

                      <td className="py-3 px-4 font-mono text-[var(--text-secondary)] font-medium">
                        {sess.created_at
                          ? new Date(sess.created_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="py-3 px-4 font-mono text-[var(--text-muted)]">
                        {sess.expires_at
                          ? new Date(sess.expires_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="py-3 px-4 sm:px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmDialog({ open: true, action: 'revoke_session', sessionId: sess.id })}
                          disabled={revokeSessionMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 transition cursor-pointer disabled:opacity-60"
                          title="Revoke active session"
                        >
                          <Trash2 size={12} />
                          <span>Revoke Session</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
              <Laptop size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Active Sessions</p>
              <p>This user has no active authentication sessions currently open.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Security & Auth Logs */}
      {activeTab === 'logs' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                <History size={16} className="text-indigo-500" />
                Security & Authentication Audit Trail
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Chronological security events, logins, failures, and account state transitions.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] self-start sm:self-auto overflow-x-auto">
              <button
                type="button"
                onClick={() => handleFilterChange('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  logFilter === 'all'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-default)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Events
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange('success')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  logFilter === 'success'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Successful
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange('failed')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  logFilter === 'failed'
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Failed
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange('security')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  logFilter === 'security'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Security Events
              </button>
            </div>
          </div>

          {isLogsError ? (
            <div className="p-12 text-center text-xs text-[var(--text-muted)] space-y-3">
              <AlertTriangle size={32} className="mx-auto text-rose-500" />
              <div>
                <p className="font-bold text-sm text-[var(--text-primary)]">Failed to Load Logs</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">An error occurred while retrieving authentication history.</p>
              </div>
              <button
                type="button"
                onClick={() => refetchLogs()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            </div>
          ) : isLogsLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3 px-4 sm:px-5">Event</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4">Device / Client</th>
                    <th className="py-3 px-4 sm:px-5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse h-14">
                      <td className="py-3 px-4 sm:px-5">
                        <div className="h-4 w-32 bg-[var(--bg-elevated)] rounded mb-1.5" />
                        <div className="h-3 w-20 bg-[var(--bg-elevated)]/60 rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-6 w-20 bg-[var(--bg-elevated)] rounded-full" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-24 bg-[var(--bg-elevated)] rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded mb-1" />
                        <div className="h-3 w-36 bg-[var(--bg-elevated)]/60 rounded" />
                      </td>
                      <td className="py-3 px-4 sm:px-5">
                        <div className="h-4 w-32 bg-[var(--bg-elevated)] rounded" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : authLogsList.length > 0 ? (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                    <tr>
                      <th className="py-3 px-4 sm:px-5">Event</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">IP Address</th>
                      <th className="py-3 px-4">Device / Client</th>
                      <th className="py-3 px-4 sm:px-5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {authLogsList.map((log) => {
                      const isSuccess = log.success;
                      const isLogout = log.event?.toLowerCase().includes('logout');
                      const isSecurity =
                        log.event?.toLowerCase().includes('lock') ||
                        log.event?.toLowerCase().includes('suspend') ||
                        log.event?.toLowerCase().includes('block') ||
                        log.event?.toLowerCase().includes('fingerprint') ||
                        log.event?.toLowerCase().includes('invalid');

                      const formattedEventName = formatAuthEvent(log.event);
                      const formattedMeta = formatAuthMetadata(log.metadata);
                      const ts = formatLogTimestamp(log.timestamp);

                      return (
                        <tr key={log.id} className="hover:bg-[var(--bg-elevated)]/30 transition h-14">
                          <td className="py-2.5 px-4 sm:px-5">
                            <div className="flex flex-col">
                              <span
                                className="font-semibold text-xs text-[var(--text-primary)]"
                                title={`Event Code: ${log.event}`}
                              >
                                {formattedEventName}
                              </span>
                              {formattedMeta && (
                                <span className="text-[10px] text-[var(--text-muted)] mt-0.5 truncate max-w-[280px]" title={formattedMeta}>
                                  {formattedMeta}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 px-4">
                            {isSecurity ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap">
                                <Lock size={11} />
                                Security
                              </span>
                            ) : isLogout ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] whitespace-nowrap">
                                <LogOut size={11} />
                                Logged Out
                              </span>
                            ) : isSuccess ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                                <CheckCircle2 size={11} />
                                Success
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 whitespace-nowrap">
                                <XCircle size={11} />
                                Failed
                              </span>
                            )}
                          </td>

                          <td className="py-2.5 px-4 text-xs font-mono font-medium text-[var(--text-primary)]">
                            {log.ip_address || 'Unknown'}
                          </td>

                          <td className="py-2.5 px-4 text-xs">
                            <div className="font-medium text-[var(--text-primary)]">
                              {log.device_label || 'Web Client'}
                            </div>
                            {log.user_agent && (
                              <div className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[240px]" title={log.user_agent}>
                                {log.user_agent}
                              </div>
                            )}
                          </td>

                          <td
                            className="py-2.5 px-4 sm:px-5 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap"
                            title={ts.full}
                          >
                            {ts.formatted}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              {authLogsData && (authLogsData.total > 0 || authLogsList.length > 0) && (
                <div className="p-3 sm:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--text-muted)] font-medium">
                    Showing <strong className="text-[var(--text-primary)] font-bold">{(authLogsData.total ?? 0) === 0 ? 0 : (logPage - 1) * LOGS_PER_PAGE + 1}–{Math.min(authLogsData.total ?? 0, logPage * LOGS_PER_PAGE)}</strong> of{' '}
                    <strong className="text-[var(--text-primary)] font-bold">{authLogsData.total ?? authLogsList.length}</strong> events
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                      disabled={logPage <= 1 || isLogsLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                      Previous
                    </button>

                    <span className="px-2 text-xs font-mono font-medium text-[var(--text-secondary)]">
                      Page <strong className="text-[var(--text-primary)] font-bold">{logPage}</strong> of{' '}
                      <strong className="text-[var(--text-primary)] font-bold">{Math.max(1, Math.ceil((authLogsData.total ?? 1) / LOGS_PER_PAGE))}</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => setLogPage((p) => p + 1)}
                      disabled={logPage >= Math.max(1, Math.ceil((authLogsData.total ?? 1) / LOGS_PER_PAGE)) || isLogsLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                    >
                      Next
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : logFilter !== 'all' ? (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-2">
              <Filter size={32} className="mx-auto mb-1 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Matching Events</p>
              <p>No events match this filter.</p>
              <button
                type="button"
                onClick={() => handleFilterChange('all')}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-card)] transition cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
              <History size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Security Logs Recorded</p>
              <p>No authentication activity recorded for this user.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Recent Scans */}
      {activeTab === 'scans' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs space-y-0">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
                <Activity size={16} className="text-emerald-500" />
                Recent Security Scans Launched
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Audit security scans initiated by this user across workspaces and targets.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] self-start sm:self-auto overflow-x-auto">
              <button
                type="button"
                onClick={() => handleScanFilterChange('ALL')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  scanFilter === 'ALL'
                    ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-2xs border border-[var(--border-default)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Scans
              </button>
              <button
                type="button"
                onClick={() => handleScanFilterChange('RUNNING')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  scanFilter === 'RUNNING'
                    ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Running
              </button>
              <button
                type="button"
                onClick={() => handleScanFilterChange('COMPLETED')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  scanFilter === 'COMPLETED'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Completed
              </button>
              <button
                type="button"
                onClick={() => handleScanFilterChange('FAILED')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  scanFilter === 'FAILED'
                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Failed
              </button>
              <button
                type="button"
                onClick={() => handleScanFilterChange('QUEUED')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                  scanFilter === 'QUEUED'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Queued
              </button>
            </div>
          </div>

          {isScansError ? (
            <div className="p-12 text-center text-xs text-[var(--text-muted)] space-y-3">
              <AlertTriangle size={32} className="mx-auto text-rose-500" />
              <div>
                <p className="font-bold text-sm text-[var(--text-primary)]">Failed to Load Scans</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">An error occurred while retrieving scans for this user.</p>
              </div>
              <button
                type="button"
                onClick={() => refetchScans()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            </div>
          ) : isScansLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3 px-4 sm:px-5">Scan</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Started</th>
                    <th className="py-3 px-4">Completed</th>
                    <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {[...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse h-14">
                      <td className="py-3 px-4 sm:px-5">
                        <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-40 bg-[var(--bg-elevated)] rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-5 w-16 bg-[var(--bg-elevated)] rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-5 w-20 bg-[var(--bg-elevated)] rounded-full" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded" />
                      </td>
                      <td className="py-3 px-4 sm:px-5 text-right">
                        <div className="h-7 w-20 bg-[var(--bg-elevated)] rounded ml-auto" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : scansList.length > 0 ? (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                    <tr>
                      <th className="py-3 px-4 sm:px-5">Scan</th>
                      <th className="py-3 px-4">Target</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Started</th>
                      <th className="py-3 px-4">Completed</th>
                      <th className="py-3 px-4 sm:px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {scansList.map((scan) => {
                      const st = formatScanStatus(scan.status);
                      const startedTs = formatLogTimestamp(scan.started_at || scan.created_at);
                      const completedTs = formatLogTimestamp(scan.completed_at);
                      const scanType = (scan.preset || scan.scan_mode || 'standard').toUpperCase();

                      return (
                        <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/30 transition h-14">
                          <td className="py-2.5 px-4 sm:px-5">
                            <div className="flex flex-col">
                              <span className="font-mono font-bold text-xs text-[var(--text-primary)]" title={scan.id}>
                                {scan.id.length > 18 ? `${scan.id.slice(0, 16)}...` : scan.id}
                              </span>
                              {typeof scan.findings_count === 'number' && scan.findings_count > 0 && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-rose-500 dark:text-rose-400 mt-0.5">
                                  {scan.findings_count} findings
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 px-4 font-mono font-semibold text-xs text-[var(--text-primary)]">
                            <span className="truncate max-w-[220px] inline-block" title={scan.target}>
                              {scan.target}
                            </span>
                          </td>

                          <td className="py-2.5 px-4">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                              {scanType}
                            </span>
                          </td>

                          <td className="py-2.5 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${st.badgeClass}`}>
                              <span className={`size-1.5 rounded-full ${st.dotClass}`} />
                              {st.label}
                            </span>
                          </td>

                          <td className="py-2.5 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap" title={startedTs.full}>
                            {startedTs.formatted}
                          </td>

                          <td className="py-2.5 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap" title={completedTs.full}>
                            {completedTs.formatted}
                          </td>

                          <td className="py-2.5 px-4 sm:px-5 text-right whitespace-nowrap">
                            <Link
                              href={`/dashboard/scans/${scan.id}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 border border-indigo-500/20 hover:border-indigo-500/40 transition cursor-pointer"
                              title="Open scan report details"
                            >
                              <ExternalLink size={12} />
                              <span>View Scan</span>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Scans Pagination Footer */}
              {totalScansCount > 0 && (
                <div className="p-3 sm:p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--text-muted)] font-medium">
                    Showing <strong className="text-[var(--text-primary)] font-bold">{scanStart}–{scanEnd}</strong> of{' '}
                    <strong className="text-[var(--text-primary)] font-bold">{totalScansCount}</strong> scans
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setScanPage((p) => Math.max(1, p - 1))}
                      disabled={scanPage <= 1 || isScansLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                    >
                      <ChevronLeft size={14} />
                      Previous
                    </button>

                    <span className="px-2 text-xs font-mono font-medium text-[var(--text-secondary)]">
                      Page <strong className="text-[var(--text-primary)] font-bold">{scanPage}</strong> of{' '}
                      <strong className="text-[var(--text-primary)] font-bold">{totalScanPages}</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => setScanPage((p) => p + 1)}
                      disabled={scanPage >= totalScanPages || isScansLoading}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-2xs cursor-pointer"
                    >
                      Next
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : scanFilter !== 'ALL' ? (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-2">
              <Filter size={32} className="mx-auto mb-1 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Matching Scans</p>
              <p>No scans match this filter.</p>
              <button
                type="button"
                onClick={() => handleScanFilterChange('ALL')}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-card)] transition cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
              <Activity size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Scans Initiated</p>
              <p>No scans have been initiated by this user.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Account Details & Security Summary */}
      {activeTab === 'meta' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2 border-b border-[var(--border-subtle)] pb-4">
            <Calendar size={16} className="text-[var(--accent-primary)]" />
            Account Security & Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Card 1: Email Verification */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Email Verification</span>
                {user.is_email_verified ? (
                  <CheckCircle2 size={16} className="text-emerald-500" />
                ) : (
                  <XCircle size={16} className="text-amber-500" />
                )}
              </div>
              <div className="font-bold text-sm text-[var(--text-primary)]">
                {user.is_email_verified ? 'Verified' : 'Unverified'}
              </div>
              <div className="text-[11px] font-mono text-[var(--text-muted)]">
                {user.email_verified_at ? `Verified: ${new Date(user.email_verified_at).toLocaleString()}` : 'No verification timestamp'}
              </div>
            </div>

            {/* Card 2: SSO Connections */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">OAuth / SSO Linked</span>
                <Globe size={16} className="text-blue-500" />
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  user.is_google_linked ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)]'
                }`}>
                  Google {user.is_google_linked ? '✓' : '✗'}
                </span>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  user.is_microsoft_linked ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30' : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)]'
                }`}>
                  Microsoft {user.is_microsoft_linked ? '✓' : '✗'}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Single sign-on federation status
              </div>
            </div>

            {/* Card 3: Account Security & Lock Status */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">Security Lockout</span>
                {user.is_locked ? (
                  <Lock size={16} className="text-rose-500" />
                ) : (
                  <ShieldCheck size={16} className="text-emerald-500" />
                )}
              </div>
              <div className="font-bold text-sm text-[var(--text-primary)]">
                {user.is_locked ? 'Account Locked' : 'Unlocked (Nominal)'}
              </div>
              <div className="text-[11px] font-mono text-[var(--text-muted)]">
                Failed OTP attempts: {user.failed_otp_attempts ?? 0}
              </div>
            </div>

            {/* Card 4: Account Creation */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Calendar size={14} className="text-blue-500" />
                <span>Account Created</span>
              </div>
              <div className="font-mono font-bold text-xs text-[var(--text-primary)]">
                {user.created_at ? new Date(user.created_at).toLocaleString() : '—'}
              </div>
            </div>

            {/* Card 5: Last Updated */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <History size={14} className="text-purple-500" />
                <span>Last Updated</span>
              </div>
              <div className="font-mono font-bold text-xs text-[var(--text-primary)]">
                {user.updated_at ? new Date(user.updated_at).toLocaleString() : '—'}
              </div>
            </div>

            {/* Card 6: Last Session Activity */}
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <Clock size={14} className="text-emerald-500" />
                <span>Last Session Activity</span>
              </div>
              <div className="font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                {user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'Never'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Confirmation Modal ───────────────────────────────── */}
      <ConfirmDialog
        open={confirmDialog.open}
        title={
          confirmDialog.action === 'suspend'
            ? 'Suspend User Account'
            : confirmDialog.action === 'activate'
            ? 'Reactivate User Account'
            : confirmDialog.action === 'promote'
            ? 'Grant Platform Admin Authority'
            : confirmDialog.action === 'demote'
            ? 'Revoke Platform Admin Authority'
            : confirmDialog.action === 'revoke_all_sessions'
            ? 'Sign Out All Active Sessions'
            : 'Revoke Active Session'
        }
        message={
          confirmDialog.action === 'suspend'
            ? `Are you sure you want to suspend "${user.email}"? All active login sessions will be terminated immediately.`
            : confirmDialog.action === 'activate'
            ? `Reactivate account for "${user.email}"? The user will be required to log in again.`
            : confirmDialog.action === 'promote'
            ? `Elevate "${user.email}" to Platform Administrator? This grants ROOT platform-wide administrative authority.`
            : confirmDialog.action === 'demote'
            ? `Revoke Platform Admin authority from "${user.email}"? The platform protects against removing the last active administrator.`
            : confirmDialog.action === 'revoke_all_sessions'
            ? 'This will immediately sign the user out from all active devices. They must authenticate again.'
            : 'Are you sure you want to terminate this session? The device will be signed out immediately.'
        }
        confirmLabel={
          confirmDialog.action === 'suspend'
            ? 'Suspend User'
            : confirmDialog.action === 'activate'
            ? 'Reactivate User'
            : confirmDialog.action === 'promote'
            ? 'Grant Admin Rights'
            : confirmDialog.action === 'demote'
            ? 'Revoke Admin'
            : confirmDialog.action === 'revoke_all_sessions'
            ? 'Sign Out All Devices'
            : 'Revoke Session'
        }
        danger={
          confirmDialog.action === 'suspend' ||
          confirmDialog.action === 'demote' ||
          confirmDialog.action === 'revoke_all_sessions' ||
          confirmDialog.action === 'revoke_session'
        }
        onConfirm={handleExecuteAction}
        onCancel={() => setConfirmDialog({ open: false })}
      />
    </div>
  );
}
