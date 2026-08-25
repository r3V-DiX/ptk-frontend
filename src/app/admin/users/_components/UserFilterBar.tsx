// Path: src/app/admin/users/_components/UserFilterBar.tsx
// Authoritative Pentoolkit V2 Platform Users Filter & Search Bar (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { Search, ShieldCheck, X, Users, UserX, UserCheck } from 'lucide-react';

interface UserFilterBarProps {
  search: string;
  statusFilter: string;
  adminOnly: boolean;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onAdminOnlyToggle: () => void;
  onClearFilters: () => void;
  totalUsers: number;
}

export function UserFilterBar({
  search,
  statusFilter,
  adminOnly,
  onSearchChange,
  onStatusFilterChange,
  onAdminOnlyToggle,
  onClearFilters,
  totalUsers,
}: UserFilterBarProps) {
  const hasActiveFilters = Boolean(search.trim() || statusFilter !== 'all' || adminOnly);

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row gap-3.5 items-center justify-between">
      {/* Search Input with Clear Button */}
      <div className="relative w-full md:w-96">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <input
          id="admin-users-search"
          name="search"
          type="text"
          placeholder="Search by name, email, or user ID..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all font-medium"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 rounded cursor-pointer"
            title="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Filter Controls & Toggle Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
        {/* Status Dropdown */}
        <select
          id="admin-users-status-filter"
          name="statusFilter"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          aria-label="Filter by account status"
          className="px-3.5 py-2.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] focus:outline-none focus:border-indigo-500 transition font-semibold cursor-pointer shadow-2xs"
        >
          <option value="all">All Statuses</option>
          <option value="ACTIVE">Active Accounts</option>
          <option value="SUSPENDED">Suspended Accounts</option>
        </select>

        {/* Platform Admin Toggle Button */}
        <button
          type="button"
          onClick={onAdminOnlyToggle}
          className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl border transition-all cursor-pointer shadow-2xs ${
            adminOnly
              ? 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/40 shadow-sm shadow-purple-500/20 ring-1 ring-purple-500/30'
              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:bg-[var(--bg-hover)]'
          }`}
        >
          <ShieldCheck
            size={14}
            className={adminOnly ? 'text-purple-600 dark:text-purple-400' : 'text-[var(--text-muted)]'}
          />
          <span>Super Admins Only</span>
        </button>

        {/* Clear Filters Chip */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer"
          >
            <X size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
