// Path: src/app/admin/users/_components/UserHeader.tsx
// Authoritative Pentoolkit V2 Platform Users Header & Polling Bar (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { Users, RefreshCw, Radio } from 'lucide-react';

interface UserHeaderProps {
  globalTotalUsers: number;
  globalPlatformAdmins: number;
  globalSuspendedUsers: number;
  autoRefresh: boolean;
  onAutoRefreshToggle: (enabled: boolean) => void;
  onRefresh: () => void;
  isLoading: boolean;
  isRefetching: boolean;
  updatedString: string;
}

export function UserHeader({
  globalTotalUsers,
  globalPlatformAdmins,
  globalSuspendedUsers,
  autoRefresh,
  onAutoRefreshToggle,
  onRefresh,
  isLoading,
  isRefetching,
  updatedString,
}: UserHeaderProps) {
  const isHealthy = globalSuspendedUsers === 0;

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
            <Users size={20} strokeWidth={2.4} />
          </div>
          <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
            Platform Users Directory
          </h1>

          {/* Standardized Header Status Badge */}
          <div className="flex items-center pl-1">
            {isHealthy ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
                <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse" />
                IAM Operational
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
                <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50" />
                {globalSuspendedUsers} Held
              </span>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
          <span>Identity Governance</span>
          <span>·</span>
          <span>RBAC Protected</span>
          <span>·</span>
          <span>
            Total: <strong className="text-[var(--text-primary)] font-semibold">{globalTotalUsers}</strong>
          </span>
          <span>·</span>
          <span>
            Super Admins: <strong className="text-purple-400 font-semibold">{globalPlatformAdmins}</strong>
          </span>
          <span>·</span>
          <span>Updated {updatedString}</span>
        </p>
      </div>

      {/* Polling & Refresh Controls */}
      <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
          <input
            id="admin-users-autopoll"
            name="autopoll"
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => onAutoRefreshToggle(e.target.checked)}
            className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
          />
          <span className="flex items-center gap-1.5">
            <Radio
              size={13}
              className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'}
            />
            <span>Auto-poll (15s)</span>
          </span>
        </label>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading || isRefetching}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            strokeWidth={2.4}
            className={isLoading || isRefetching ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
          />
          <span>Poll Directory</span>
        </button>
      </div>
    </div>
  );
}
