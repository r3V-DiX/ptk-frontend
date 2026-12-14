'use client';

import React from 'react';
import { Search, ShieldCheck, X } from 'lucide-react';
import { AdminBadge } from '@/components/ui/admin/AdminBadge';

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
    <div className="p-4 sm:p-5 rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs flex flex-col md:flex-row gap-3.5 items-center justify-between">
      {/* Search Input with Clear Button */}
      <div className="relative w-full md:w-96">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
        />
        <input
          id="admin-users-search"
          name="admin-directory-query"
          type="text"
          role="searchbox"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          data-lpignore="true"
          data-1p-ignore="true"
          data-form-type="other"
          aria-label="Search users by name, email, or user ID"
          placeholder="Search by name, email, or user ID..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] text-[#172033] placeholder:text-[#64748B] focus:outline-none focus:border-[#5B4BDB] focus:ring-1 focus:ring-[#5B4BDB]/25 transition-all font-medium"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033] p-0.5 rounded cursor-pointer"
            title="Clear search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Filter Controls & Toggle Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
        {/* Results Count Badge */}
        <div className="hidden sm:inline-flex items-center">
          <AdminBadge variant="neutral" size="md">
            {totalUsers} users
          </AdminBadge>
        </div>

        {/* Status Dropdown */}
        <select
          id="admin-users-status-filter"
          name="statusFilter"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          aria-label="Filter by account status"
          className="px-3.5 py-2.5 text-xs rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] text-[#172033] focus:outline-none focus:border-[#5B4BDB] transition font-semibold cursor-pointer shadow-2xs"
        >
          <option value="all" className="bg-[#FFFFFF] text-[#172033]">All Statuses</option>
          <option value="ACTIVE" className="bg-[#FFFFFF] text-[#172033]">Active Accounts</option>
          <option value="PENDING" className="bg-[#FFFFFF] text-[#172033]">Pending Accounts</option>
          <option value="SUSPENDED" className="bg-[#FFFFFF] text-[#172033]">Suspended Accounts</option>
          <option value="INACTIVE" className="bg-[#FFFFFF] text-[#172033]">Inactive Accounts</option>
        </select>

        {/* Platform Admin Toggle Button */}
        <button
          type="button"
          onClick={onAdminOnlyToggle}
          className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl border transition-all cursor-pointer shadow-2xs ${
            adminOnly
              ? 'bg-[#F0EDFF] text-[#4338CA] border-[#A5B4FC] shadow-xs ring-1 ring-[#5B4BDB]/20'
              : 'bg-[#FFFFFF] text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#172033]'
          }`}
        >
          <ShieldCheck
            size={14}
            className={adminOnly ? 'text-[#5B4BDB]' : 'text-[#64748B]'}
          />
          <span>Super Admins Only</span>
        </button>

        {/* Clear Filters Chip */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl text-[#475569] hover:text-[#172033] bg-[#FFFFFF] hover:bg-[#F1F5F9] border border-[#CBD5E1] transition cursor-pointer shadow-2xs"
          >
            <X size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
