// Path: src/app/admin/users/[id]/_components/UserDetailAccountMetaTab.tsx
// Account Details & Security Summary Tab Panel for User Detail Console

'use client';

import React from 'react';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Globe,
  Lock,
  ShieldCheck,
  History,
  Clock,
} from 'lucide-react';
import type { PlatformUser } from '@/features/platform-admin/types';
import { formatDateTime } from './utils';

interface UserDetailAccountMetaTabProps {
  user: PlatformUser & {
    is_locked?: boolean;
    failed_otp_attempts?: number;
  };
}

export function UserDetailAccountMetaTab({ user }: UserDetailAccountMetaTabProps) {
  // Same source as the header chips and the users table (credentials-based).
  const authProviders = user.auth_providers ?? [];
  const hasGoogle = authProviders.includes('google');
  const hasMicrosoft = authProviders.includes('microsoft');

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
      <h2 className="text-sm font-bold text-[var(--text-primary)] m-0 flex items-center gap-2 border-b border-[var(--border-subtle)] pb-4">
        <Calendar size={16} className="text-[var(--accent-primary)]" />
        Account Security &amp; Details
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Card 1: Email Verification */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Email Verification
            </span>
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
            {user.email_verified_at
              ? `Verified: ${formatDateTime(user.email_verified_at)}`
              : 'No verification timestamp'}
          </div>
        </div>

        {/* Card 2: SSO Connections */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              OAuth / SSO Linked
            </span>
            <Globe size={16} className="text-blue-500" />
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                hasGoogle
                  ? 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]'
                  : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
              }`}
            >
              Google {hasGoogle ? '✓' : '✗'}
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                hasMicrosoft
                  ? 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]'
                  : 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]'
              }`}
            >
              Microsoft {hasMicrosoft ? '✓' : '✗'}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Single sign-on federation status
          </div>
        </div>

        {/* Card 3: Account Security & Lock Status */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Security Lockout
            </span>
            {user.is_locked ? (
              <Lock size={16} className="text-rose-500" />
            ) : (
              <ShieldCheck size={16} className="text-[#047857]" />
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
            {formatDateTime(user.created_at)}
          </div>
        </div>

        {/* Card 5: Last Updated */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <History size={14} className="text-purple-500" />
            <span>Last Updated</span>
          </div>
          <div className="font-mono font-bold text-xs text-[var(--text-primary)]">
            {formatDateTime(user.updated_at)}
          </div>
        </div>

        {/* Card 6: Last Session Activity */}
        <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#047857]">
            <Clock size={14} className="text-[#047857]" />
            <span>Last Session Activity</span>
          </div>
          <div className="font-mono font-bold text-xs text-[#047857]">
            {user.last_login_at ? formatDateTime(user.last_login_at) : 'Never'}
          </div>
        </div>
      </div>
    </div>
  );
}
