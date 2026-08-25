// Path: src/app/admin/audit-logs/_components/AuditFilterBar.tsx
// Authoritative Pentoolkit V2 Audit Log Filters & Resource Filter Bar

'use client';

import React from 'react';
import {
  Search,
  RotateCcw,
  KeyRound,
  Activity,
  Wrench,
  Boxes,
  ShieldAlert,
  Building2,
  CreditCard,
  Sliders,
  Layers,
} from 'lucide-react';

export const MODULE_CATEGORIES = [
  { id: 'ALL', label: 'All Modules', icon: Layers },
  { id: 'auth', label: 'Auth & Identity', icon: KeyRound },
  { id: 'scan', label: 'Scans & Fleet', icon: Activity },
  { id: 'tool', label: 'Scanner Tools', icon: Wrench },
  { id: 'docker', label: 'Docker Fleet', icon: Boxes },
  { id: 'privacy', label: 'DPDP & Privacy', icon: ShieldAlert },
  { id: 'organization', label: 'Organizations', icon: Building2 },
  { id: 'billing', label: 'Billing & Plans', icon: CreditCard },
  { id: 'admin', label: 'Platform Admin', icon: Sliders },
];

const LEVELS = ['ALL', 'critical', 'error', 'warning', 'info'];

interface AuditFilterBarProps {
  search: string;
  category: string;
  level: string;
  dateFrom: string;
  dateTo: string;
  onSearchChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onLevelChange: (v: string) => void;
  onDateFromChange: (v: string) => void;
  onDateToChange: (v: string) => void;
  onClearFilters: () => void;
}

export function AuditFilterBar({
  search,
  category,
  level,
  dateFrom,
  dateTo,
  onSearchChange,
  onCategoryChange,
  onLevelChange,
  onDateFromChange,
  onDateToChange,
  onClearFilters,
}: AuditFilterBarProps) {
  const isFiltered = search || category !== 'ALL' || level !== 'ALL' || dateFrom || dateTo;

  return (
    <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
      {/* ── 1. Top Search & Date Filters Row ───────────────────────────────── */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search bar */}
        <div className="relative flex-1 max-w-lg">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            id="admin-audit-search"
            name="search"
            type="text"
            placeholder="Search by URL path (e.g. /v2/auth), actor email, or message…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors shadow-2xs"
          />
        </div>

        {/* Date Filters & Reset */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Date from */}
          <div className="relative">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.target.value)}
              title="Filter from Date"
              className="h-9 px-3 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] focus:outline-none focus:border-indigo-500 cursor-pointer transition-colors shadow-2xs font-mono"
            />
          </div>

          {/* Date to */}
          <div className="relative">
            <input
              type="date"
              value={dateTo}
              onChange={(e) => onDateToChange(e.target.value)}
              title="Filter to Date"
              className="h-9 px-3 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] focus:outline-none focus:border-indigo-500 cursor-pointer transition-colors shadow-2xs font-mono"
            />
          </div>

          {isFiltered && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-rose-400 hover:text-rose-300 transition-all cursor-pointer shadow-2xs"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* ── 2. Resource & Module Filter Pills ──────────────────────────────── */}
      <div className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Resource Module Filter
          </span>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">URL &amp; Domain Routing</span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MODULE_CATEGORIES.map((mod) => {
            const isSelected = category.toLowerCase() === mod.id.toLowerCase();
            const ModIcon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onCategoryChange(mod.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)]'
                }`}
              >
                <ModIcon size={13} className={isSelected ? 'text-white' : 'text-indigo-400'} />
                <span>{mod.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── 3. Severity Level Filter Pills ─────────────────────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[var(--border-subtle)]">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-2 shrink-0">
          Severity:
        </span>
        {LEVELS.map((lvl) => {
          const isSelected = level === lvl;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => onLevelChange(lvl)}
              className={`px-3 py-1 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)]'
              }`}
            >
              {lvl.toUpperCase()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
