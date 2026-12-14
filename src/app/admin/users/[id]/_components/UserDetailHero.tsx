// Path: src/app/admin/users/[id]/_components/UserDetailHero.tsx
// User Identity & Governance Hero Card for User Detail Console

'use client';

import React from 'react';
import {
  Shield,
  ShieldCheck,
  User as UserIcon,
  CheckCircle2,
  Mail,
  Phone,
  Copy,
  Check,
  Clock,
} from 'lucide-react';
import type { PlatformUser } from '@/features/platform-admin/types';
import { AuthProviderIcons } from '../../_components/AuthProviderIcon';
import { formatAbsoluteDate, formatLastActive } from '../../_components/activity-format';
import { getUserStatusBadge } from './utils';

interface UserDetailHeroProps {
  user: PlatformUser;
  copiedField: string | null;
  onCopy: (field: string, text: string) => void;
}

export function UserDetailHero({ user, copiedField, onCopy }: UserDetailHeroProps) {
  const isPlatformAdmin =
    user.is_platform_admin || user.role === 'ADMIN' || user.platform_role === 'ADMIN';
  const statusBadge = getUserStatusBadge(user.status);
  const displayName =
    user.full_name ||
    `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() ||
    user.email;
  const [now] = React.useState(() => Date.now());
  const activity = formatLastActive(user.last_login_at, now);
  const initial = (
    user.first_name?.[0] ||
    user.firstName?.[0] ||
    displayName[0] ||
    'U'
  ).toUpperCase();

  return (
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
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${statusBadge.badgeClass}`}
                >
                  <span className={`size-1.5 rounded-full ${statusBadge.dotClass}`} />
                  {statusBadge.label}
                </span>

                {isPlatformAdmin ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] shadow-2xs">
                    <ShieldCheck size={12} strokeWidth={2.5} className="text-[#5B4BDB]" />
                    Platform Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]">
                    <UserIcon size={12} className="text-[#64748B]" />
                    User
                  </span>
                )}

                {user.is_email_verified && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]">
                    <CheckCircle2 size={12} className="text-[#047857]" />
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
                <span className="h-3 w-px bg-[var(--border-default)] mx-0.5" aria-hidden="true" />
                <AuthProviderIcons providers={user.auth_providers} lastUsed={user.last_used_provider} />
              </div>

              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2.5 py-1 rounded-lg border border-[var(--border-default)]">
                <span>ID: {user.id}</span>
                <button
                  type="button"
                  onClick={() => onCopy('User ID', user.id)}
                  className="hover:text-[var(--text-primary)] transition cursor-pointer"
                  title="Copy User ID"
                >
                  {copiedField === 'User ID' ? (
                    <Check size={12} className="text-emerald-500" />
                  ) : (
                    <Copy size={12} />
                  )}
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

        {/* Activity & Joined Snapshot */}
        <div className="flex flex-col items-start sm:items-end justify-center border-t md:border-t-0 md:border-l border-[var(--border-subtle)] pt-4 md:pt-0 md:pl-6 shrink-0 gap-1.5">
          <div
            className="flex items-center gap-1.5 text-xs"
            title={activity.full ? `Last login: ${activity.full}` : 'No recorded login'}
          >
            <Clock
              size={13}
              className={activity.isNever ? 'text-[var(--text-muted)]' : 'text-[var(--accent-primary)]'}
            />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Last active:
            </span>
            <span
              className={
                activity.isNever
                  ? 'font-medium text-[var(--text-muted)]'
                  : 'font-bold text-[var(--text-primary)] tabular-nums'
              }
            >
              {activity.label}
            </span>
            {activity.relativeHint && (
              <span className="text-[11px] font-normal text-[var(--text-muted)]">
                ({activity.relativeHint})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Joined:
            </span>
            <span className="font-medium text-[var(--text-secondary)] tabular-nums">
              {formatAbsoluteDate(user.created_at)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
