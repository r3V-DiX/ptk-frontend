// Path: src/app/admin/users/[id]/_components/UserDetailHeader.tsx
// Top Breadcrumb & Action Header for User Detail Console

'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  RefreshCw,
  UserCheck,
  UserX,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import type { PlatformUser } from '@/features/platform-admin/types';

interface UserDetailHeaderProps {
  user: PlatformUser;
  isRefetching: boolean;
  isLoading: boolean;
  isPendingStatus: boolean;
  isPendingRole: boolean;
  onRefresh: () => void;
  onOpenConfirm: (action: 'suspend' | 'activate' | 'promote' | 'demote') => void;
}

export function UserDetailHeader({
  user,
  isRefetching,
  isLoading,
  isPendingStatus,
  isPendingRole,
  onRefresh,
  onOpenConfirm,
}: UserDetailHeaderProps) {
  const isPlatformAdmin =
    user.is_platform_admin || user.role === 'ADMIN' || user.platform_role === 'ADMIN';
  const isSuspended = user.status === 'SUSPENDED';

  return (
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
        <span className="text-[var(--text-primary)] font-mono font-bold truncate max-w-[240px]">
          {user.email}
        </span>
      </Link>

      {/* High-Contrast Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
        {/* Refresh Button */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading || isRefetching}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#F1F5F9] transition text-[#334155] shadow-2xs cursor-pointer disabled:opacity-60"
          title="Refresh user data"
        >
          <RefreshCw
            size={13}
            strokeWidth={2.2}
            className={isRefetching ? 'animate-spin text-[#5B4BDB]' : 'text-[#64748B]'}
          />
          <span>Refresh</span>
        </button>

        {/* Suspend / Reactivate Action */}
        {isSuspended ? (
          <button
            type="button"
            onClick={() => onOpenConfirm('activate')}
            disabled={isPendingStatus}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#047857] hover:bg-[#065F46] text-white shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            <UserCheck size={14} strokeWidth={2.2} />
            <span>Reactivate User</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenConfirm('suspend')}
            disabled={isPendingStatus}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            <UserX size={14} strokeWidth={2.2} />
            <span>Suspend Account</span>
          </button>
        )}

        {/* Platform Admin Elevation / Demotion */}
        {isPlatformAdmin ? (
          <button
            type="button"
            onClick={() => onOpenConfirm('demote')}
            disabled={isPendingRole}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            <ShieldAlert size={14} strokeWidth={2.2} />
            <span>Revoke Admin</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpenConfirm('promote')}
            disabled={isPendingRole}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[#5B4BDB] hover:bg-[#4938C6] text-white shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck size={14} strokeWidth={2.2} />
            <span>Make Platform Admin</span>
          </button>
        )}
      </div>
    </div>
  );
}
