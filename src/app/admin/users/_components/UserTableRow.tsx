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
import { AdminBadge } from '@/components/ui/admin/AdminBadge';
import { AuthProviderIcons } from './AuthProviderIcon';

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

  const formatSafeDate = (isoString?: string | null): string => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
    } catch {
      return '—';
    }
  };

  return (
    <tr
      onClick={() => router.push(`/admin/users/${user.id}`)}
      className="hover:bg-[#F8FAFC] transition-colors group cursor-pointer h-[60px] border-b border-[#E2E8F0]"
    >
      {/* 1. User Identity */}
      <td className="py-3.5 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div
            className={`size-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 border ${
              isPlatformAdmin
                ? 'bg-[#F0EDFF] text-[#5B4BDB] border-[#C7D2FE] shadow-xs ring-2 ring-[#7C6CF2]/20'
                : 'bg-[#F1F5F9] text-[#172033] border-[#CBD5E1] shadow-2xs'
            }`}
          >
            {initial}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[13px] text-[#172033] truncate max-w-[220px] sm:max-w-[280px] lg:max-w-[340px] group-hover:text-[#5B4BDB] transition">
                {displayName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[11px] font-mono text-[#64748B] truncate max-w-[200px] sm:max-w-[260px] lg:max-w-[320px]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={(e) => onCopyEmail(e, user.email)}
                className="text-[#64748B] hover:text-[#172033] transition p-0.5 rounded cursor-pointer"
                title="Copy Email"
              >
                {copiedEmail === user.email ? (
                  <Check size={12} className="text-[#047857]" />
                ) : (
                  <Copy size={12} />
                )}
              </button>
              <span className="h-3 w-px bg-[#E2E8F0] mx-0.5" aria-hidden="true" />
              <AuthProviderIcons providers={user.auth_providers} />
            </div>
          </div>
        </div>
      </td>

      {/* 2. Status */}
      <td className="py-3.5 px-4 sm:px-5">
        {(() => {
          const s = (user.status || '').toUpperCase();
          if (s === 'SUSPENDED') {
            return (
              <AdminBadge variant="danger" dot>
                Suspended
              </AdminBadge>
            );
          }
          if (s === 'PENDING') {
            return (
              <AdminBadge variant="warning" dot>
                Pending
              </AdminBadge>
            );
          }
          if (s === 'INACTIVE') {
            return (
              <AdminBadge variant="neutral" dot>
                Inactive
              </AdminBadge>
            );
          }
          return (
            <AdminBadge variant="success" dot pulse>
              Active
            </AdminBadge>
          );
        })()}
      </td>

      {/* 3. Platform Role (Responsive hidden on xs) */}
      <td className="py-3.5 px-4 sm:px-5 hidden sm:table-cell">
        {isPlatformAdmin ? (
          <AdminBadge variant="purple" icon={Shield}>
            Platform Admin
          </AdminBadge>
        ) : (
          <AdminBadge variant="neutral">
            Tenant User
          </AdminBadge>
        )}
      </td>

      {/* 4. Organizations (Responsive hidden on sm/xs) */}
      <td className="py-3.5 px-3 hidden md:table-cell text-center">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]">
          <Building2 size={13} className="text-[#64748B]" />
          <span>{user.organizations_count ?? 0}</span>
        </span>
      </td>

      {/* 5. Activity & Joined (Combined to eliminate horizontal scrolling, hidden on md/sm/xs) */}
      <td className="py-3.5 px-4 sm:px-5 hidden lg:table-cell">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5 text-xs font-mono text-[#334155]">
            <Clock size={12} className="text-[#5B4BDB] shrink-0" />
            <span>
              {user.last_login_at ? (
                formatSafeDate(user.last_login_at)
              ) : (
                <span className="text-[#64748B]">Never logged in</span>
              )}
            </span>
          </div>
          <span className="text-[10px] font-mono text-[#64748B] pl-4">
            Joined {formatSafeDate(user.created_at)}
          </span>
        </div>
      </td>

      {/* 6. Actions Menu */}
      <td className="py-3.5 px-4 sm:px-6 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="relative inline-block text-left" ref={isMenuOpen ? menuRef : null}>
          <button
            type="button"
            onClick={(e) => onToggleMenu(e, user.id)}
            className="size-8 rounded-xl flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#E2E8F0] border border-transparent hover:border-[#CBD5E1] transition cursor-pointer shadow-2xs"
            title="More actions"
          >
            <MoreHorizontal size={16} />
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <div className="absolute right-0 z-30 mt-1.5 w-52 rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xl p-1.5 text-left text-xs font-semibold animate-in fade-in zoom-in-95 duration-100">
              <Link
                href={`/admin/users/${user.id}`}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-[#172033] hover:bg-[#F1F5F9] transition"
              >
                <ExternalLink size={13} className="text-[#5B4BDB]" />
                <span>View Full Profile</span>
              </Link>

              <button
                type="button"
                onClick={(e) => onCopyId(e, user.id)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#475569] hover:text-[#172033] hover:bg-[#F1F5F9] transition text-left cursor-pointer"
              >
                <Copy size={13} className="text-[#64748B]" />
                <span>Copy User ID</span>
              </button>

              <div className="my-1 border-t border-[#E2E8F0]" />

              {/* Suspend / Reactivate Action */}
              {isSuspended ? (
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleMenu(e, user.id);
                    onOpenConfirm(user, 'activate');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#047857] hover:bg-[#D1FAE5]/50 transition text-left cursor-pointer"
                >
                  <UserCheck size={13} />
                  <span>Reactivate Account</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleMenu(e, user.id);
                    onOpenConfirm(user, 'suspend');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition text-left cursor-pointer"
                >
                  <UserX size={13} />
                  <span>Suspend Account</span>
                </button>
              )}

              {/* Promote / Demote Action */}
              {isPlatformAdmin ? (
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleMenu(e, user.id);
                    onOpenConfirm(user, 'demote');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#B45309] hover:bg-[#FEF3C7]/50 transition text-left cursor-pointer"
                >
                  <ShieldAlert size={13} />
                  <span>Revoke Super Admin</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    onToggleMenu(e, user.id);
                    onOpenConfirm(user, 'promote');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-[#5B4BDB] hover:bg-[#F0EDFF] transition text-left cursor-pointer"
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
