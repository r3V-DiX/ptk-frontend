// Path: src/app/admin/users/[id]/page.tsx
// Authoritative Pentoolkit V2 Platform User Detail & Governance Console (FE-V2-PLATFORM-ADMIN-3)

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
  User,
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
  Key,
  Radio,
  Lock,
} from 'lucide-react';
import {
  usePlatformUser,
  useUpdatePlatformUserStatus,
  useUpdatePlatformRole,
} from '@/features/platform-admin/hooks/use-platform-admin';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import CountUp from '@/components/ui/CountUp';
import { useToast } from '@/contexts/toast-context';

export default function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;
  const { data: user, isLoading, error, refetch, isRefetching } = usePlatformUser(userId);

  const { success, error: showError, info: showInfo } = useToast();
  const updateStatusMutation = useUpdatePlatformUserStatus();
  const updateRoleMutation = useUpdatePlatformRole();

  const [activeTab, setActiveTab] = useState<'organizations' | 'sessions' | 'logs' | 'scans' | 'meta'>('organizations');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Confirmation dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action?: 'suspend' | 'activate' | 'promote' | 'demote';
  }>({ open: false });

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    success(`${field} copied to clipboard`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleExecuteAction = async () => {
    if (!user || !confirmDialog.action) return;

    try {
      if (confirmDialog.action === 'suspend') {
        await updateStatusMutation.mutateAsync({
          userId: user.id,
          payload: { status: 'SUSPENDED', reason: 'Administrative suspension via User Detail Console' },
        });
        showInfo(`User account "${user.email}" suspended`);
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
      }
      setConfirmDialog({ open: false });
      refetch();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      showError('Action Failed', e?.response?.data?.message || e?.message || 'Failed to update user status or authority');
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <RefreshCw size={28} className="animate-spin text-[var(--accent-primary)]" />
        <span className="font-bold text-xs text-[var(--text-muted)]">Loading user profile and telemetry...</span>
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
            onClick={() => refetch()}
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

  const activeSessionsCount = user.sessions?.length ?? 0;
  const totalScans = user.usage?.scans_count ?? 0;
  const totalScheduledScans = user.usage?.scheduled_scans_count ?? 0;
  const memberships = user.memberships ?? [];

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
            onClick={() => refetch()}
            disabled={isLoading || isRefetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] transition text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-60"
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
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-md shadow-emerald-500/25 border border-emerald-400/30 transition cursor-pointer active:scale-95"
            >
              <UserCheck size={14} />
              <span>Reactivate Account</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'suspend' })}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white shadow-md shadow-rose-500/25 border border-rose-400/30 transition cursor-pointer active:scale-95"
            >
              <UserX size={14} />
              <span>Suspend Account</span>
            </button>
          )}

          {/* Promote / Demote Platform Admin Action */}
          {isPlatformAdmin ? (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'demote' })}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white shadow-md shadow-amber-500/25 border border-amber-400/30 transition cursor-pointer active:scale-95"
            >
              <ShieldAlert size={14} />
              <span>Revoke Admin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: true, action: 'promote' })}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-md shadow-purple-500/25 border border-purple-400/30 transition cursor-pointer active:scale-95"
            >
              <ShieldCheck size={14} />
              <span>Make Platform Admin</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 1. Hero Identity Profile Banner ─────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5">
          {/* Avatar with Glow Effect */}
          <div
            className={`size-16 sm:size-18 rounded-2xl flex items-center justify-center font-black text-2xl sm:text-3xl shrink-0 border ${
              isPlatformAdmin
                ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white border-purple-400/50 shadow-lg shadow-purple-500/30 ring-4 ring-purple-500/20'
                : 'bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-blue-400/40 shadow-lg shadow-blue-500/25 ring-4 ring-blue-500/15'
            }`}
          >
            {initial}
          </div>

          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0 truncate">
                {displayName}
              </h1>

              {/* Status Badge */}
              {isSuspended ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-rose-500/40 shadow-2xs">
                  <span className="size-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
                  Suspended
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-emerald-500/40 shadow-2xs">
                  <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
                  Active
                </span>
              )}

              {/* Role Badge */}
              {isPlatformAdmin ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-purple-500/40 shadow-2xs">
                  <Shield size={13} className="text-purple-600 dark:text-purple-400" />
                  Platform Admin
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] shadow-2xs">
                  Standard User
                </span>
              )}
            </div>

            {/* Email, Phone, and UUID in High-Contrast Pills */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <Mail size={13} className="text-[var(--accent-primary)]" />
                <span className="font-mono font-bold text-[var(--text-primary)]">{user.email}</span>
                <button
                  type="button"
                  onClick={() => handleCopy('Email', user.email)}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                  title="Copy email"
                >
                  {copiedField === 'Email' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                </button>
              </div>

              {user.phone && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  <Phone size={13} className="text-[var(--text-muted)]" />
                  <span className="font-mono font-bold text-[var(--text-primary)]">{user.phone}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy('Phone', user.phone!)}
                    className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                    title="Copy phone"
                  >
                    {copiedField === 'Phone' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                </div>
              )}

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <Key size={13} className="text-[var(--text-muted)]" />
                <span className="font-mono font-bold text-[11px] text-[var(--text-muted)] truncate max-w-[160px] sm:max-w-[200px]">{user.id}</span>
                <button
                  type="button"
                  onClick={() => handleCopy('User ID', user.id)}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                  title="Copy User ID"
                >
                  {copiedField === 'User ID' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Security & Verification Badges */}
        <div className="flex flex-wrap items-center gap-2.5 border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] pt-4 lg:pt-0 lg:pl-8">
          {/* Email Verification Status */}
          {user.is_email_verified ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-emerald-500/40 shadow-2xs">
              <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
              Email Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-amber-500/40 shadow-2xs">
              <AlertTriangle size={15} className="text-amber-600 dark:text-amber-400" />
              Email Unverified
            </span>
          )}

          {/* Google Linked */}
          {user.is_google_linked && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-blue-500/40 shadow-2xs">
              Google SSO
            </span>
          )}

          {/* Microsoft Linked */}
          {user.is_microsoft_linked && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-cyan-500/40 shadow-2xs">
              Microsoft SSO
            </span>
          )}
        </div>
      </div>

      {/* ── 2. KPI Telemetry Metric Cards Strip ─────────────── */}
      <section aria-label="User Telemetry Metrics" className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          {/* Organizations Count */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Organizations</span>
              <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30 shrink-0">
                <Building2 size={17} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums font-mono">
              <CountUp target={memberships.length} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Tenant memberships</span>
          </div>

          {/* Total Scans Executed */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Total Scans</span>
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/30 shrink-0">
                <Activity size={17} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-indigo-600 dark:text-indigo-400 tabular-nums font-mono">
              <CountUp target={totalScans} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Historical scans launched</span>
          </div>

          {/* Scheduled Scans */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Scheduled Scans</span>
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/30 shrink-0">
                <Radio size={17} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums font-mono">
              <CountUp target={totalScheduledScans} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Active automated triggers</span>
          </div>

          {/* Active Sessions */}
          <div className="p-5 sm:p-6 flex flex-col justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Active Sessions</span>
              <div className="size-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-purple-500/30 shrink-0">
                <Laptop size={17} strokeWidth={2.2} />
              </div>
            </div>
            <div className="mt-3 text-3xl sm:text-[34px] font-black tracking-tight text-purple-600 dark:text-purple-400 tabular-nums font-mono">
              <CountUp target={activeSessionsCount} />
            </div>
            <span className="mt-1.5 text-[11px] font-semibold text-[var(--text-muted)]">Connected devices & tokens</span>
          </div>
        </div>
      </section>

      {/* ── 3. High-Contrast Segmented Tabs Navigation ──────── */}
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
            {user.sessions?.length ?? 0}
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
            {user.auth_logs?.length ?? 0}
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
          <span>Account Metadata</span>
        </button>
      </div>

      {/* ── 4. Tab Content Panels ───────────────────────────── */}

      {/* TAB 1: Organization Memberships */}
      {activeTab === 'organizations' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Building2 size={16} className="text-[var(--accent-primary)]" />
              Customer Organization Memberships
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono font-bold">{memberships.length} memberships resolved</span>
          </div>

          {memberships.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-5">Organization</th>
                    <th className="py-3.5 px-4">Tenant Role</th>
                    <th className="py-3.5 px-4">Membership Status</th>
                    <th className="py-3.5 px-4">Joined Date</th>
                    <th className="py-3.5 px-4 sm:px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {memberships.map((mem) => (
                    <tr key={mem.membership_id || mem.org_id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                      <td className="py-3.5 px-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div className="size-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center font-bold text-xs text-[var(--text-primary)] shadow-2xs">
                            <Building2 size={14} className="text-[var(--accent-primary)]" />
                          </div>
                          <div>
                            <Link
                              href={`/admin/organizations/${mem.org_id}`}
                              className="font-bold text-[13px] text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition"
                            >
                              {mem.org_name || mem.org_slug || mem.org_id}
                            </Link>
                            {mem.org_slug && (
                              <div className="text-[11px] font-mono text-[var(--text-muted)]">{mem.org_slug}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold capitalize bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                          {mem.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          {mem.status || 'ACTIVE'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono font-medium text-[var(--text-secondary)]">
                        {mem.joined_at
                          ? new Date(mem.joined_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 text-right">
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

      {/* TAB 2: Active Sessions & Device Telemetry */}
      {activeTab === 'sessions' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Laptop size={16} className="text-purple-500" />
              Active Login Sessions & Devices
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono font-bold">{user.sessions?.length ?? 0} active sessions</span>
          </div>

          {user.sessions && user.sessions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-5">Device / User Agent</th>
                    <th className="py-3.5 px-4">IP Address</th>
                    <th className="py-3.5 px-4">Last Activity</th>
                    <th className="py-3.5 px-4">Created At</th>
                    <th className="py-3.5 px-4 sm:px-5">Expires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {user.sessions.map((sess) => (
                    <tr key={sess.id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                      <td className="py-3.5 px-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 shadow-2xs">
                            <Laptop size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-[var(--text-primary)] truncate max-w-[320px]">
                              {sess.user_agent || 'Web Browser'}
                            </div>
                            <div className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[320px]">
                              Session ID: {sess.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-[var(--text-primary)]">
                        {sess.ip_address || '—'}
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                        {sess.last_activity ? new Date(sess.last_activity).toLocaleString() : '—'}
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono text-[var(--text-secondary)] font-medium">
                        {sess.created_at ? new Date(sess.created_at).toLocaleString() : '—'}
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 text-xs font-mono text-[var(--text-muted)]">
                        {sess.expires_at ? new Date(sess.expires_at).toLocaleString() : '—'}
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
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <History size={16} className="text-indigo-500" />
              Authentication & Security Audit Trail
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono font-bold">{user.auth_logs?.length ?? 0} events recorded</span>
          </div>

          {user.auth_logs && user.auth_logs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-5">Event</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">IP Address</th>
                    <th className="py-3.5 px-4">Client User Agent</th>
                    <th className="py-3.5 px-4 sm:px-5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {user.auth_logs.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                      <td className="py-3.5 px-4 sm:px-5">
                        <span className="font-mono font-bold text-xs text-[var(--text-primary)]">
                          {log.event}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {log.success ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 size={13} />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                            <XCircle size={13} />
                            Failed
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs font-mono font-bold text-[var(--text-primary)]">
                        {log.ip_address || '—'}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[var(--text-muted)] truncate max-w-[280px]">
                        {log.user_agent || '—'}
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 text-xs font-mono font-medium text-[var(--text-secondary)]">
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
              <History size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Security Logs Recorded</p>
              <p>No authentication events found for this account.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Recent Scans */}
      {activeTab === 'scans' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
              <Activity size={16} className="text-emerald-500" />
              Recent Security Scans Launched
            </h2>
            <span className="text-xs text-[var(--text-muted)] font-mono font-bold">{user.recent_scans?.length ?? 0} recent scans</span>
          </div>

          {user.recent_scans && user.recent_scans.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[11px] tracking-wider font-bold">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-5">Target</th>
                    <th className="py-3.5 px-4">Preset</th>
                    <th className="py-3.5 px-4">Execution Status</th>
                    <th className="py-3.5 px-4 sm:px-5">Launched Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {user.recent_scans.map((scan) => (
                    <tr key={scan.id} className="hover:bg-[var(--bg-elevated)]/30 transition">
                      <td className="py-3.5 px-4 sm:px-5 font-mono font-bold text-xs text-[var(--text-primary)]">
                        {scan.target}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold uppercase bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                          {scan.preset}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          scan.status === 'COMPLETED'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                            : scan.status === 'RUNNING'
                            ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30 animate-pulse'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                        }`}>
                          {scan.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 sm:px-5 text-xs font-mono font-medium text-[var(--text-secondary)]">
                        {scan.created_at ? new Date(scan.created_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-14 text-center text-xs text-[var(--text-muted)] space-y-1.5">
              <Activity size={32} className="mx-auto mb-2 text-[var(--text-muted)]/50" />
              <p className="font-bold text-sm text-[var(--text-primary)]">No Security Scans Executed</p>
              <p>This user has not launched any scans yet.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Account Metadata & Timestamps */}
      {activeTab === 'meta' && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2 border-b border-[var(--border-subtle)] pb-4">
            <Calendar size={16} className="text-[var(--accent-primary)]" />
            Account Timestamps & Lifecycle Metadata
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Calendar size={14} className="text-blue-500" />
                <span>Account Created</span>
              </div>
              <div className="font-mono font-bold text-xs text-[var(--text-primary)]">
                {user.created_at ? new Date(user.created_at).toLocaleString() : '—'}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <History size={14} className="text-purple-500" />
                <span>Last Updated</span>
              </div>
              <div className="font-mono font-bold text-xs text-[var(--text-primary)]">
                {user.updated_at ? new Date(user.updated_at).toLocaleString() : '—'}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <CheckCircle2 size={14} className="text-emerald-500" />
                <span>Email Verified Date</span>
              </div>
              <div className="font-mono font-bold text-xs text-[var(--text-primary)]">
                {user.email_verified_at ? new Date(user.email_verified_at).toLocaleString() : 'Unverified'}
              </div>
            </div>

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
            : 'Revoke Platform Admin Authority'
        }
        message={
          confirmDialog.action === 'suspend'
            ? `Are you sure you want to suspend "${user.email}"? All active login sessions will be terminated immediately.`
            : confirmDialog.action === 'activate'
            ? `Reactivate account for "${user.email}"? The user will be required to log in again.`
            : confirmDialog.action === 'promote'
            ? `Elevate "${user.email}" to Platform Administrator? This grants ROOT platform-wide administrative authority.`
            : `Revoke Platform Admin authority from "${user.email}"? The platform protects against removing the last active administrator.`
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
