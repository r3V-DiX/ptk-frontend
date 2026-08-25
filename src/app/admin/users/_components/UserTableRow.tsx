// Path: src/app/admin/users/_components/UserTableRow.tsx
// Authoritative Pentoolkit V2 Platform User Table Row (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  MoreHorizontal,
  Copy,
  Check,
  Building2,
  ExternalLink,
  UserX,
  UserCheck,
  Clock,
} from 'lucide-react';
import type { PlatformUser } from '@/features/platform-admin/types';

interface UserTableRowProps {
  user: PlatformUser;
  copiedEmail: string | null;
  isMenuOpen: boolean;
  menuRef: React.RefObject<HTMLDivElement | null>;
  onCopyEmail: (e: React.MouseEvent, email: string) => void;
  onCopyId: (e: React.MouseEvent, id: string) => void;
  onToggleMenu: (e: React.MouseEvent, userId: string) => void;
  onOpenConfirm: (user: PlatformUser, action: 'suspend' | 'activate' | 'promote' | 'demote') => void;
}

export function UserTableRow({
  user,
  copiedEmail,
  isMenuOpen,
  menuRef,
  onCopyEmail,
  onCopyId,
  onToggleMenu,
  onOpenConfirm,
}: UserTableRowProps) {
  const router = useRouter();

  const isPlatformAdmin =
    user.is_platform_admin || user.platform_role === 'ADMIN' || user.role === 'ADMIN';
  const isSuspended = user.status === 'SUSPENDED';
  const displayName =
    user.full_name ||
    `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''}`.trim() ||
    user.email;
  const initial = (
    user.first_name?.[0] ||
    user.firstName?.[0] ||
    displayName[0] ||
    'U'
  ).toUpperCase();

  return (
    <tr
      onClick={() => router.push(`/admin/users/${user.id}`)}
      className="hover:bg-[var(--bg-elevated)]/40 transition-colors group cursor-pointer h-[60px]"
    >
      {/* 1. User Identity */}
      <td className="py-3 px-4 sm:px-5">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className={`size-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 border ${
              isPlatformAdmin
                ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white border-purple-400/40 shadow-md shadow-purple-500/25 ring-2 ring-purple-500/25'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-default)] shadow-2xs'
            }`}
          >
            {initial}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[13px] text-[var(--text-primary)] truncate max-w-[220px] group-hover:text-indigo-500 transition">
                {displayName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-mono text-[var(--text-muted)] truncate max-w-[220px]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={(e) => onCopyEmail(e, user.email)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition p-0.5 rounded cursor-pointer"
                title="Copy Email"
              >
                {copiedEmail === user.email ? (
                  <Check size={12} className="text-emerald-500" />
                ) : (
                  <Copy size={12} />
                )}
              </button>
            </div>
          </div>
        </div>
      </td>

      {/* 2. Status */}
      <td className="py-3 px-4">
        {isSuspended ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/10 text-rose-500 border border-rose-500/30 shadow-2xs">
            <span className="size-1.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
            Suspended
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
            <span className="size-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
            Active
          </span>
        )}
      </td>

      {/* 3. Platform Role */}
      <td className="py-3 px-4">
        {isPlatformAdmin ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 shadow-2xs">
            <Shield size={12} className="text-purple-600 dark:text-purple-400" />
            Platform Admin
          </span>
        ) : (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
            Tenant User
          </span>
        )}
      </td>

      {/* 4. Organizations */}
      <td className="py-3 px-4">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
          <Building2 size={13} className="text-[var(--text-muted)]" />
          <span>{user.organizations_count ?? 0}</span>
        </span>
      </td>

      {/* 5. Last Activity */}
      <td className="py-3 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap">
        {user.last_login_at ? (
          <div className="flex items-center gap-1.5">
            <Clock size={12} className="text-indigo-400" />
            <span>
              {new Date(user.last_login_at).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>
        ) : (
          <span className="text-[var(--text-muted)]">—</span>
        )}
      </td>

      {/* 6. Registered Date */}
      <td className="py-3 px-4 text-xs font-mono text-[var(--text-secondary)] whitespace-nowrap">
        {user.created_at
          ? new Date(user.created_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })
          : '—'}
      </td>

      {/* 7. Actions Menu */}
      <td className="py-3 px-4 sm:px-5 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="relative inline-block text-left" ref={isMenuOpen ? menuRef : null}>
          <button
            type="button"
            onClick={(e) => onToggleMenu(e, user.id)}
            className="size-8 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-default)] transition cursor-pointer shadow-2xs"
            title="More actions"
          >
            <MoreHorizontal size={16} />
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <div className="absolute right-0 z-30 mt-1.5 w-52 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xl p-1.5 text-left text-xs font-semibold animate-in fade-in zoom-in-95 duration-100">
              <Link
                href={`/admin/users/${user.id}`}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
              >
                <ExternalLink size={13} className="text-indigo-400" />
                <span>View Full Profile</span>
              </Link>

              <button
                type="button"
                onClick={(e) => onCopyId(e, user.id)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition text-left cursor-pointer"
              >
                <Copy size={13} className="text-[var(--text-muted)]" />
                <span>Copy User ID</span>
              </button>

              <div className="my-1 border-t border-[var(--border-subtle)]" />

              {/* Suspend / Reactivate Action */}
              {isSuspended ? (
                <button
                  type="button"
                  onClick={() => onOpenConfirm(user, 'activate')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition text-left cursor-pointer"
                >
                  <UserCheck size={13} />
                  <span>Reactivate Account</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenConfirm(user, 'suspend')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition text-left cursor-pointer"
                >
                  <UserX size={13} />
                  <span>Suspend Account</span>
                </button>
              )}

              {/* Promote / Demote Action */}
              {isPlatformAdmin ? (
                <button
                  type="button"
                  onClick={() => onOpenConfirm(user, 'demote')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition text-left cursor-pointer"
                >
                  <ShieldAlert size={13} />
                  <span>Revoke Super Admin</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenConfirm(user, 'promote')}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 transition text-left cursor-pointer"
                >
                  <ShieldCheck size={13} />
                  <span>Promote to Super Admin</span>
                </button>
              )}
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}
