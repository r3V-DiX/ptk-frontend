'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { PlatformUserSortBy } from '@/features/platform-admin/types';
import { AdminBadge } from '@/components/ui/admin/AdminBadge';

export interface DateRangeValue {
  from: string;
  to: string;
}

interface UserFilterBarProps {
  search: string;
  statusFilter: string;
  adminOnly: boolean;
  sortBy: PlatformUserSortBy;
  joinedRange: DateRangeValue;
  lastActiveRange: DateRangeValue;
  onSearchChange: (val: string) => void;
  onStatusFilterChange: (val: string) => void;
  onAdminOnlyToggle: () => void;
  onSortByChange: (val: PlatformUserSortBy) => void;
  onJoinedRangeChange: (val: DateRangeValue) => void;
  onLastActiveRangeChange: (val: DateRangeValue) => void;
  onClearFilters: () => void;
  totalUsers: number;
}

type OpenMenu = 'status' | 'sort' | 'joined' | 'lastActive' | null;

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active Accounts' },
  { value: 'PENDING', label: 'Pending Accounts' },
  { value: 'SUSPENDED', label: 'Suspended Accounts' },
  { value: 'INACTIVE', label: 'Inactive Accounts' },
] as const;

const SORT_OPTIONS: { value: PlatformUserSortBy; label: string; shortLabel: string }[] = [
  { value: 'last_active_desc', label: 'Last Active (newest first)', shortLabel: 'Last Active' },
  { value: 'last_active_asc', label: 'Last Active (oldest first)', shortLabel: 'Last Active ↑' },
  { value: 'joined_desc', label: 'Joined Date (newest first)', shortLabel: 'Joined Date' },
  { value: 'joined_asc', label: 'Joined Date (oldest first)', shortLabel: 'Joined Date ↑' },
];

function formatShortIsoDate(iso: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function formatRangeSummary(range: DateRangeValue): string | null {
  if (!range.from && !range.to) return null;
  if (range.from && range.to) {
    return `${formatShortIsoDate(range.from)} – ${formatShortIsoDate(range.to)}`;
  }
  if (range.from) return `From ${formatShortIsoDate(range.from)}`;
  return `Until ${formatShortIsoDate(range.to)}`;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getPresetRange(daysBack: number | 'month'): DateRangeValue {
  const now = new Date();
  const to = toIsoDate(now);
  if (daysBack === 'month') {
    return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)), to };
  }
  const fromDate = new Date(now);
  fromDate.setDate(now.getDate() - daysBack);
  return { from: toIsoDate(fromDate), to };
}

interface DateRangePopoverProps {
  idPrefix: string;
  label: string;
  icon: React.ReactNode;
  range: DateRangeValue;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (next: DateRangeValue) => void;
  onClose: () => void;
}

function DateRangePopover({
  idPrefix,
  label,
  icon,
  range,
  isOpen,
  onToggle,
  onChange,
  onClose,
}: DateRangePopoverProps) {
  const summary = formatRangeSummary(range);
  const isActive = Boolean(summary);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold rounded-xl border transition-all duration-150 cursor-pointer shadow-2xs ${
          isActive || isOpen
            ? 'bg-[#F0EDFF] text-[#4338CA] border-[#A5B4FC] ring-1 ring-[#5B4BDB]/20'
            : 'bg-[#FFFFFF] text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8]'
        }`}
      >
        <span className={isActive || isOpen ? 'text-[#5B4BDB]' : 'text-[#64748B]'}>{icon}</span>
        <span>{summary ? `${label}: ${summary}` : label}</span>
        {isActive ? (
          <span
            role="button"
            tabIndex={0}
            aria-label={`Clear ${label.toLowerCase()} filter`}
            onClick={(e) => {
              e.stopPropagation();
              onChange({ from: '', to: '' });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                e.preventDefault();
                onChange({ from: '', to: '' });
              }
            }}
            className="ml-0.5 p-0.5 rounded-md hover:bg-[#E0E7FF] text-[#4338CA] transition-colors"
          >
            <X size={12} />
          </span>
        ) : (
          <ChevronDown
            size={13}
            className={`text-[#64748B] transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-[#5B4BDB]' : ''
            }`}
          />
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={`${label} date range`}
          className="absolute right-0 sm:left-0 sm:right-auto z-30 mt-2 w-72 origin-top rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-3.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.06)] animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
        >
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              {label} between
            </span>
            {isActive && (
              <button
                type="button"
                onClick={() => onChange({ from: '', to: '' })}
                className="text-[11px] font-semibold text-[#5B4BDB] hover:text-[#4338CA] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick presets */}
          <div className="grid grid-cols-2 gap-1.5 mb-3">
            {[
              { title: 'Today', preset: () => getPresetRange(0) },
              { title: 'Last 7 days', preset: () => getPresetRange(7) },
              { title: 'Last 30 days', preset: () => getPresetRange(30) },
              { title: 'This month', preset: () => getPresetRange('month') },
            ].map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onChange(item.preset())}
                className="px-2.5 py-1.5 text-[11px] font-medium text-[#334155] bg-[#F8FAFC] hover:bg-[#F0EDFF] hover:text-[#4338CA] border border-[#E2E8F0] hover:border-[#C7D2FE] rounded-lg transition-colors text-left cursor-pointer"
              >
                {item.title}
              </button>
            ))}
          </div>

          {/* Exact date inputs */}
          <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[#F1F5F9]">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#64748B]">From</span>
              <input
                id={`${idPrefix}-from`}
                type="date"
                aria-label={`${label} from date`}
                value={range.from}
                max={range.to || undefined}
                onChange={(e) => onChange({ ...range, from: e.target.value })}
                className="w-full px-2 py-1.5 text-xs rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] text-[#172033] font-medium focus:outline-none focus:border-[#5B4BDB] focus:ring-1 focus:ring-[#5B4BDB]/20 transition"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#64748B]">To</span>
              <input
                id={`${idPrefix}-to`}
                type="date"
                aria-label={`${label} to date`}
                value={range.to}
                min={range.from || undefined}
                onChange={(e) => onChange({ ...range, to: e.target.value })}
                className="w-full px-2 py-1.5 text-xs rounded-lg bg-[#FFFFFF] border border-[#CBD5E1] text-[#172033] font-medium focus:outline-none focus:border-[#5B4BDB] focus:ring-1 focus:ring-[#5B4BDB]/20 transition"
              />
            </label>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#172033] text-white hover:bg-[#0F172A] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function UserFilterBar({
  search,
  statusFilter,
  adminOnly,
  sortBy,
  joinedRange,
  lastActiveRange,
  onSearchChange,
  onStatusFilterChange,
  onAdminOnlyToggle,
  onSortByChange,
  onJoinedRangeChange,
  onLastActiveRangeChange,
  onClearFilters,
  totalUsers,
}: UserFilterBarProps) {
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const currentStatus =
    STATUS_OPTIONS.find((o) => o.value === statusFilter) ?? STATUS_OPTIONS[0];
  const currentSort = SORT_OPTIONS.find((o) => o.value === sortBy) ?? SORT_OPTIONS[0];

  const hasActiveFilters = Boolean(
    search.trim() ||
      statusFilter !== 'all' ||
      adminOnly ||
      sortBy !== 'last_active_desc' ||
      joinedRange.from ||
      joinedRange.to ||
      lastActiveRange.from ||
      lastActiveRange.to,
  );

  return (
    <div
      ref={barRef}
      className="p-3.5 sm:p-4 rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] shadow-xs flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between"
    >
      {/* Search Input */}
      <div className="relative w-full xl:w-80 shrink-0">
        <Search
          size={15}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none"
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
          className="w-full h-9 pl-9 pr-8 text-xs rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] text-[#172033] placeholder:text-[#64748B] focus:outline-none focus:border-[#5B4BDB] focus:ring-2 focus:ring-[#5B4BDB]/15 transition-all font-medium"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172033] p-0.5 rounded-md hover:bg-[#F1F5F9] transition cursor-pointer"
            title="Clear search"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Right Controls Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="hidden sm:inline-flex items-center mr-0.5">
          <AdminBadge variant="neutral" size="md">
            {totalUsers} users
          </AdminBadge>
        </div>

        {/* Status Dropdown */}
        <div className="relative">
          <button
            id="admin-users-status-filter"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'status'}
            onClick={() => setOpenMenu(openMenu === 'status' ? null : 'status')}
            className={`h-9 inline-flex items-center gap-2 px-3 text-xs font-semibold rounded-xl border transition-all duration-150 cursor-pointer shadow-2xs ${
              statusFilter !== 'all' || openMenu === 'status'
                ? 'bg-[#F0EDFF] text-[#4338CA] border-[#A5B4FC] ring-1 ring-[#5B4BDB]/20'
                : 'bg-[#FFFFFF] text-[#172033] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8]'
            }`}
          >
            <span>{currentStatus.label}</span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${
                openMenu === 'status' ? 'rotate-180 text-[#5B4BDB]' : 'text-[#64748B]'
              }`}
            />
          </button>

          {openMenu === 'status' && (
            <div
              role="listbox"
              aria-label="Filter by account status"
              className="absolute left-0 z-30 mt-2 w-48 origin-top-left rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.06)] animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
            >
              {STATUS_OPTIONS.map((opt) => {
                const selected = opt.value === statusFilter;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onStatusFilterChange(opt.value);
                      setOpenMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-xl transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#F0EDFF] text-[#4338CA] font-semibold'
                        : 'text-[#334155] hover:bg-[#F8FAFC] font-medium'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <Check size={13} className="text-[#5B4BDB]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sort By Dropdown */}
        <div className="relative">
          <button
            id="admin-users-sort-by"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'sort'}
            onClick={() => setOpenMenu(openMenu === 'sort' ? null : 'sort')}
            className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-semibold rounded-xl border transition-all duration-150 cursor-pointer shadow-2xs ${
              sortBy !== 'last_active_desc' || openMenu === 'sort'
                ? 'bg-[#F0EDFF] text-[#4338CA] border-[#A5B4FC] ring-1 ring-[#5B4BDB]/20'
                : 'bg-[#FFFFFF] text-[#172033] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8]'
            }`}
          >
            <ArrowUpDown
              size={13}
              className={
                sortBy !== 'last_active_desc' || openMenu === 'sort'
                  ? 'text-[#5B4BDB]'
                  : 'text-[#64748B]'
              }
            />
            <span>Sort: {currentSort.shortLabel}</span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${
                openMenu === 'sort' ? 'rotate-180 text-[#5B4BDB]' : 'text-[#64748B]'
              }`}
            />
          </button>

          {openMenu === 'sort' && (
            <div
              role="listbox"
              aria-label="Sort users by"
              className="absolute left-0 z-30 mt-2 w-56 origin-top-left rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.16),0_2px_6px_rgba(15,23,42,0.06)] animate-in fade-in zoom-in-95 slide-in-from-top-1 duration-150"
            >
              {SORT_OPTIONS.map((opt) => {
                const selected = opt.value === sortBy;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onSortByChange(opt.value);
                      setOpenMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-xl transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#F0EDFF] text-[#4338CA] font-semibold'
                        : 'text-[#334155] hover:bg-[#F8FAFC] font-medium'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <Check size={13} className="text-[#5B4BDB]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Joined Date Range Popover */}
        <DateRangePopover
          idPrefix="admin-users-joined"
          label="Joined"
          icon={<Calendar size={13} />}
          range={joinedRange}
          isOpen={openMenu === 'joined'}
          onToggle={() => setOpenMenu(openMenu === 'joined' ? null : 'joined')}
          onChange={onJoinedRangeChange}
          onClose={() => setOpenMenu(null)}
        />

        {/* Last Active Date Range Popover */}
        <DateRangePopover
          idPrefix="admin-users-last-active"
          label="Last active"
          icon={<Clock size={13} />}
          range={lastActiveRange}
          isOpen={openMenu === 'lastActive'}
          onToggle={() => setOpenMenu(openMenu === 'lastActive' ? null : 'lastActive')}
          onChange={onLastActiveRangeChange}
          onClose={() => setOpenMenu(null)}
        />

        {/* Super Admins Only Toggle */}
        <button
          type="button"
          onClick={onAdminOnlyToggle}
          className={`h-9 inline-flex items-center gap-1.5 px-3 text-xs font-bold rounded-xl border transition-all duration-150 cursor-pointer shadow-2xs ${
            adminOnly
              ? 'bg-[#F0EDFF] text-[#4338CA] border-[#A5B4FC] ring-1 ring-[#5B4BDB]/20'
              : 'bg-[#FFFFFF] text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#172033] hover:border-[#94A3B8]'
          }`}
        >
          <ShieldCheck
            size={14}
            className={adminOnly ? 'text-[#5B4BDB]' : 'text-[#64748B]'}
          />
          <span>Super Admins Only</span>
        </button>

        {/* Reset Button */}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onClearFilters();
            }}
            className="h-9 inline-flex items-center gap-1 px-2.5 text-xs font-semibold rounded-xl text-[#475569] hover:text-[#172033] bg-[#FFFFFF] hover:bg-[#F1F5F9] border border-[#CBD5E1] transition-all duration-150 cursor-pointer shadow-2xs animate-in fade-in duration-150"
          >
            <X size={13} />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
