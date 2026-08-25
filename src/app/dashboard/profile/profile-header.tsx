'use client';
// src/app/dashboard/profile/profile-header.tsx
// Authoritative Pentoolkit V2 Profile Hero Header

import React, { useState } from 'react';
import { CalendarDays, BadgeCheck, Link2, ShieldCheck } from 'lucide-react';
import { formatDate } from './_components';
import { getFullName } from '@/features/auth/services/auth.service';
import type { useAuth } from '@/contexts/auth-context';

interface ProfileHeaderProps {
  user: NonNullable<ReturnType<typeof useAuth>['user']>;
}

export function ProfileHeader({ user }: ProfileHeaderProps) {
  const [imgError, setImgError] = useState(false);
  const fullName = getFullName(user);
  const initials =
    fullName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?';

  const linkedProviders = [
    user.isGoogleLinked && 'Google',
    user.isMicrosoftLinked && 'Microsoft',
  ].filter(Boolean) as string[];

  const showImage = Boolean(user.profileImage && !imgError);

  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs relative overflow-hidden">
      {/* Top accent bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-600" />

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
        {/* Avatar */}
        <div className="size-20 rounded-2xl bg-indigo-500/10 border-2 border-indigo-500/20 text-indigo-400 flex items-center justify-center font-black text-2xl shrink-0 overflow-hidden shadow-xs">
          {showImage ? (
            <img
              src={user.profileImage!}
              alt={fullName}
              className="size-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        {/* User Identity Details */}
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] m-0 tracking-tight">
              {fullName}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] capitalize">
              {user.role || 'Member'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                user.status === 'ACTIVE'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  user.status === 'ACTIVE' ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
              <span className="capitalize">{user.status === 'ACTIVE' ? 'Active' : user.status}</span>
            </span>
          </div>

          <p className="text-xs sm:text-sm font-mono text-[var(--text-muted)] m-0 truncate">
            {user.email}
          </p>

          {/* Metadata Chips */}
          <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-[var(--border-subtle)]">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <CalendarDays size={13} className="text-indigo-400" />
              <span>Joined {formatDate(user.createdAt, true)}</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <BadgeCheck
                size={13}
                className={user.isEmailVerified ? 'text-emerald-400' : 'text-[var(--text-muted)]'}
              />
              <span
                className={user.isEmailVerified ? 'text-emerald-400 font-semibold' : 'text-[var(--text-muted)]'}
              >
                {user.isEmailVerified ? 'Email Verified' : 'Email Unverified'}
              </span>
            </div>

            {linkedProviders.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Link2 size={13} className="text-indigo-400" />
                <span>Linked:</span>
                {linkedProviders.map((p) => (
                  <span
                    key={p}
                    className="px-2 py-0.2 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
