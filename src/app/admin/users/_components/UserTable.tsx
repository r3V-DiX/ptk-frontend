// Path: src/app/admin/users/_components/UserTable.tsx
// Authoritative Pentoolkit V2 Platform Users Directory Table (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Users, AlertTriangle } from 'lucide-react';
import type { PlatformUser } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { UserTableRow } from './UserTableRow';
import { UserTablePagination } from './UserTablePagination';

interface UserTableProps {
  users: PlatformUser[];
  total: number;
  page: number;
  limit: number;
  isLoading: boolean;
  /** True while the previous rows are shown and a new search/filter/page is loading. */
  isRefreshing?: boolean;
  error: unknown;
  onPageChange: (newPage: number) => void;
  onRefetch: () => void;
  onOpenConfirm: (user: PlatformUser, action: 'suspend' | 'activate' | 'promote' | 'demote') => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export function UserTable({
  users,
  total,
  page,
  limit,
  isLoading,
  isRefreshing = false,
  error,
  onPageChange,
  onRefetch,
  onOpenConfirm,
  onClearFilters,
  hasActiveFilters,
}: UserTableProps) {
  const { success } = useToast();
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [activeMenuUserId, setActiveMenuUserId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenuUserId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopyEmail = (e: React.MouseEvent, email: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedEmail(email);
    success('Email copied to clipboard');
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    success('User ID copied to clipboard');
    setActiveMenuUserId(null);
  };

  const handleToggleMenu = (e: React.MouseEvent, userId: string) => {
    e.stopPropagation();
    setActiveMenuUserId(activeMenuUserId === userId ? null : userId);
  };

  const totalPages = Math.ceil(total / limit) || 1;
  const startRecord = total > 0 ? page * limit + 1 : 0;
  const endRecord = Math.min((page + 1) * limit, total);

  return (
    // No overflow-hidden on the card: the row actions menu must be able to extend past the last row.
    // On narrow screens the inner wrapper scrolls horizontally; from lg up all columns fit.
    <div className="rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs">
      <div
        className={`w-full overflow-x-auto lg:overflow-visible ${
          isLoading || error || users.length === 0 ? 'min-h-[280px]' : ''
        }`}
      >
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] uppercase text-[11px] tracking-[0.08em] font-semibold">
            <tr>
              <th className="py-3 px-4 sm:px-6 w-[34%] min-w-[240px] rounded-tl-2xl">User &amp; Identity</th>
              <th className="py-3 px-4 sm:px-5 w-[14%] min-w-[110px]">Status</th>
              <th className="py-3 px-4 sm:px-5 hidden sm:table-cell w-[18%] min-w-[140px]">Platform Role</th>
              <th className="py-3 px-3 hidden md:table-cell w-[10%] min-w-[80px] text-center">Orgs</th>
              <th className="py-3 px-4 sm:px-5 hidden lg:table-cell w-[18%] min-w-[195px]">Activity &amp; Joined</th>
              <th className="py-3 px-4 sm:px-6 text-right w-[6%] min-w-[70px] rounded-tr-2xl">Actions</th>
            </tr>
          </thead>
          <tbody
            aria-busy={isRefreshing}
            className={`transition-opacity duration-150 ${isRefreshing ? 'opacity-60' : 'opacity-100'}`}
          >
            {isLoading ? (
              // Loading Skeleton Rows
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`} className="animate-pulse h-[68px] border-b border-[#E2E8F0] last:border-b-0">
                  <td className="py-4 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-xl bg-[var(--bg-elevated)]" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-36 rounded bg-[var(--bg-elevated)]" />
                        <div className="h-2.5 w-48 rounded bg-[var(--bg-elevated)]" />
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 sm:px-5">
                    <div className="h-6 w-20 rounded-full bg-[var(--bg-elevated)]" />
                  </td>
                  <td className="py-4 px-4 sm:px-5 hidden sm:table-cell">
                    <div className="h-6 w-28 rounded-full bg-[var(--bg-elevated)]" />
                  </td>
                  <td className="py-4 px-3 hidden md:table-cell text-center">
                    <div className="h-5 w-10 mx-auto rounded bg-[var(--bg-elevated)]" />
                  </td>
                  <td className="py-4 px-4 sm:px-5 hidden lg:table-cell">
                    <div className="h-3.5 w-24 rounded bg-[var(--bg-elevated)]" />
                    <div className="h-2.5 w-16 rounded bg-[var(--bg-elevated)]/60 mt-1" />
                  </td>
                  <td className="py-4 px-4 sm:px-6 text-right">
                    <div className="size-8 rounded-lg bg-[var(--bg-elevated)] ml-auto" />
                  </td>
                </tr>
              ))
            ) : error ? (
              // Error State
              <tr>
                <td colSpan={6} className="py-14 px-6 text-center text-rose-500">
                  <AlertTriangle size={28} className="mx-auto mb-2 text-rose-500" />
                  <p className="font-bold text-sm">Failed to load platform users</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    {error instanceof Error ? error.message : 'Unknown network or query error'}
                  </p>
                  <button
                    type="button"
                    onClick={onRefetch}
                    className="mt-4 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer shadow-2xs"
                  >
                    Try Again
                  </button>
                </td>
              </tr>
            ) : users.length === 0 ? (
              // Empty State
              <tr>
                <td colSpan={6} className="py-16 px-6 text-center text-[var(--text-muted)]">
                  <div className="size-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center mx-auto mb-3 text-[var(--text-muted)] shadow-2xs">
                    <Users size={24} />
                  </div>
                  <p className="font-bold text-sm text-[var(--text-primary)]">
                    {hasActiveFilters ? 'No matching users found' : 'No users registered on platform'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm mx-auto">
                    {hasActiveFilters
                      ? 'Try adjusting or clearing your search filters to view registered accounts.'
                      : 'Newly registered user accounts will automatically appear in this directory.'}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={onClearFilters}
                      className="mt-4 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-md shadow-indigo-500/25 transition cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              // User Rows
              users.map((user) => (
                <UserTableRow
                  key={user.id}
                  user={user}
                  copiedEmail={copiedEmail}
                  isMenuOpen={activeMenuUserId === user.id}
                  menuRef={menuRef}
                  onCopyEmail={handleCopyEmail}
                  onCopyId={handleCopyId}
                  onToggleMenu={handleToggleMenu}
                  onOpenConfirm={onOpenConfirm}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <UserTablePagination
        page={page}
        totalPages={totalPages}
        total={total}
        startRecord={startRecord}
        endRecord={endRecord}
        onPageChange={onPageChange}
      />
    </div>
  );
}
