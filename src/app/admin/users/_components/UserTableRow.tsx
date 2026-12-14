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

  // Calendar-day relative label for the last-activity line; exact time stays in the tooltip.
  const [now] = React.useState(() => Date.now());
  const describeActivity = (isoString?: string | null): { label: string; full: string } | null => {
    if (!isoString) return null;
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return null;
    const startOfDay = (t: Date) => new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
    const days = Math.round((startOfDay(new Date(now)) - startOfDay(d)) / 86_400_000);
    let label: string;
    if (days <= 0) label = 'Today';
    else if (days === 1) label = 'Yesterday';
    else if (days < 7) label = `${days} days ago`;
    else label = formatSafeDate(isoString);
    return { label, full: d.toLocaleString() };
  };
  const activity = describeActivity(user.last_login_at);
  const orgCount = user.organizations_count ?? 0;

  return (
    <tr
      onClick={() => router.push(`/admin/users/${user.id}`)}
      className={`group relative cursor-pointer h-[68px] border-b border-[#E2E8F0] last:border-b-0 transition-colors ${
        isSuspended ? 'bg-[#FEF2F2]/50 hover:bg-[#FEF2F2]' : 'hover:bg-[#F8FAFC]'
      }`}
    >
      {/* 1. User Identity */}
      <td className="relative py-3 px-4 sm:px-6">
        <span
          aria-hidden="true"
          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#5B4BDB] opacity-0 group-hover:opacity-100 transition-opacity"
        />
        <div className="flex items-center gap-3.5">
          {/* Avatar */}
          <div
            className={`size-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border ${
              isPlatformAdmin
                ? 'bg-[#F0EDFF] text-[#5B4BDB] border-[#C7D2FE] shadow-xs ring-2 ring-[#7C6CF2]/20'
                : 'bg-[#F1F5F9] text-[#334155] border-[#E2E8F0] shadow-2xs'
            } ${isSuspended ? 'opacity-60 grayscale' : ''}`}
          >
            {initial}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`font-semibold text-sm tracking-tight truncate max-w-[220px] sm:max-w-[280px] lg:max-w-[340px] transition-colors group-hover:text-[#5B4BDB] ${
                  isSuspended ? 'text-[#64748B]' : 'text-[#172033]'
                }`}
              >
                {displayName}
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-xs text-[#64748B] truncate max-w-[200px] sm:max-w-[260px] lg:max-w-[320px]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={(e) => onCopyEmail(e, user.email)}
                className={`shrink-0 rounded-md p-1 text-[#64748B] hover:text-[#172033] hover:bg-[#E2E8F0] transition cursor-pointer focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-[#5B4BDB] ${
                  copiedEmail === user.email ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
                title="Copy Email"
                aria-label="Copy email"
              >
                {copiedEmail === user.email ? (
                  <Check size={12} className="text-[#047857]" />
                ) : (
                  <Copy size={12} />
                )}
              </button>
              <span className="h-3.5 w-px bg-[#E2E8F0] mx-0.5" aria-hidden="true" />
              <AuthProviderIcons providers={user.auth_providers} lastUsed={user.last_used_provider} />
            </div>
          </div>
        </div>
      </td>

      {/* 2. Status */}
      <td className="py-3 px-4 sm:px-5">
        {(() => {
          const s = (user.status || '').toUpperCase();
          if (s === 'SUSPENDED') {
            return (
              <AdminBadge variant="danger" dot className="!font-sans">
                Suspended
              </AdminBadge>
            );
          }
          if (s === 'PENDING') {
            return (
              <AdminBadge variant="warning" dot className="!font-sans">
                Pending
              </AdminBadge>
            );
          }
          if (s === 'INACTIVE') {
            return (
              <AdminBadge variant="neutral" dot className="!font-sans">
                Inactive
              </AdminBadge>
            );
          }
          return (
            <AdminBadge variant="success" dot pulse className="!font-sans">
              Active
            </AdminBadge>
          );
        })()}
      </td>

      {/* 3. Platform Role (Responsive hidden on xs) */}
      <td className="py-3 px-4 sm:px-5 hidden sm:table-cell">
        {isPlatformAdmin ? (
          <AdminBadge variant="purple" icon={Shield} className="!font-sans">
            Platform Admin
          </AdminBadge>
        ) : (
          <AdminBadge variant="neutral" className="!font-sans">
            Tenant User
          </AdminBadge>
        )}
      </td>

      {/* 4. Organizations (Responsive hidden on sm/xs) */}
      <td className="py-3 px-3 hidden md:table-cell text-center">
        <span
          title={`${orgCount} ${orgCount === 1 ? 'organization' : 'organizations'}`}
          className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-semibold tabular-nums border ${
            orgCount > 0
              ? 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]'
              : 'bg-white text-[#94A3B8] border-[#E2E8F0]'
          }`}
        >
          <Building2 size={13} className={orgCount > 0 ? 'text-[#64748B]' : 'text-[#CBD5E1]'} />
          <span>{orgCount}</span>
        </span>
      </td>

      {/* 5. Activity & Joined (hidden on md/sm/xs) */}
      <td className="py-3 px-4 sm:px-5 hidden lg:table-cell">
        <div className="flex flex-col gap-1">
          <div
            className="flex items-center gap-1.5 text-[13px]"
            title={activity ? activity.full : 'This user has never logged in'}
          >
            <Clock size={13} className={`shrink-0 ${activity ? 'text-[#5B4BDB]' : 'text-[#CBD5E1]'}`} />
            {activity ? (
              <span className="font-medium text-[#172033]">{activity.label}</span>
            ) : (
              <span className="text-[#94A3B8]">Never logged in</span>
            )}
          </div>
          <span className="text-[11px] text-[#64748B] pl-[19px]">
            Joined {formatSafeDate(user.created_at)}
          </span>
        </div>
      </td>

      {/* 6. Actions Menu */}
      <td className="py-3 px-4 sm:px-6 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="relative inline-block text-left" ref={isMenuOpen ? menuRef : null}>
          <button
            type="button"
            onClick={(e) => onToggleMenu(e, user.id)}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            aria-label={`More actions for ${displayName}`}
            className={`size-8 rounded-lg flex items-center justify-center border transition cursor-pointer focus-visible:outline-2 focus-visible:outline-[#5B4BDB] ${
              isMenuOpen
                ? 'bg-[#E2E8F0] text-[#172033] border-[#CBD5E1] shadow-2xs'
                : 'text-[#64748B] border-transparent hover:text-[#172033] hover:bg-[#E2E8F0] hover:border-[#CBD5E1]'
            }`}
            title="More actions"
          >
            <MoreHorizontal size={16} />
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <div role="menu" className="absolute right-0 z-30 mt-1.5 w-56 origin-top-right rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18),0_2px_6px_rgba(15,23,42,0.06)] p-1.5 text-left text-[13px] font-medium animate-in fade-in zoom-in-95 duration-100">
              <Link
                href={`/admin/users/${user.id}`}
                role="menuitem"
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#172033] hover:bg-[#F1F5F9] transition"
              >
                <ExternalLink size={13} className="text-[#5B4BDB]" />
                <span>View Full Profile</span>
              </Link>

              <button
                type="button"
                onClick={(e) => onCopyId(e, user.id)}
                role="menuitem"
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#475569] hover:text-[#172033] hover:bg-[#F1F5F9] transition text-left cursor-pointer"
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
                  role="menuitem"
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#047857] hover:bg-[#D1FAE5]/50 transition text-left cursor-pointer"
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
                  role="menuitem"
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#B91C1C] hover:bg-[#FEE2E2]/50 transition text-left cursor-pointer"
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
                  role="menuitem"
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#B45309] hover:bg-[#FEF3C7]/50 transition text-left cursor-pointer"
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
                  role="menuitem"
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[#5B4BDB] hover:bg-[#F0EDFF] transition text-left cursor-pointer"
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
