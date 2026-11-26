// Path: src/app/admin/users/_components/UserHeader.tsx
// Authoritative Pentoolkit V2 Platform Users Header & Polling Bar (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { Users, RefreshCw, Radio } from 'lucide-react';
import { AdminBadge } from '@/components/ui/admin/AdminBadge';
import { AdminButton } from '@/components/ui/admin/AdminButton';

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
    <div className="w-full rounded-2xl border border-[#D7E0EA] bg-[#FFFFFF] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="size-10 rounded-xl bg-[#F0EDFF] text-[#5B4BDB] border border-[#C7D2FE] flex items-center justify-center shadow-xs">
            <Users size={20} strokeWidth={2.4} />
          </div>
          <h1 className="text-2xl sm:text-[26px] font-black tracking-tight text-[#172033] m-0">
            Platform Users Directory
          </h1>

          {/* Standardized Header Status Badge */}
          <div className="flex items-center pl-1">
            {isHealthy ? (
              <AdminBadge variant="success" dot pulse size="md">
                IAM Operational
              </AdminBadge>
            ) : (
              <AdminBadge variant="warning" dot size="md">
                {globalSuspendedUsers} Held
              </AdminBadge>
            )}
          </div>
        </div>

        <p className="text-xs sm:text-[13px] text-[#64748B] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
          <span>Identity Governance</span>
          <span>·</span>
          <span>RBAC Protected</span>
          <span>·</span>
          <span>
            Total: <strong className="text-[#172033] font-semibold">{globalTotalUsers}</strong>
          </span>
          <span>·</span>
          <span>
            Super Admins: <strong className="text-[#5B4BDB] font-semibold">{globalPlatformAdmins}</strong>
          </span>
          <span>·</span>
          <span>Updated {updatedString}</span>
        </p>
      </div>

      {/* Polling & Refresh Controls */}
      <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#334155] cursor-pointer bg-[#FFFFFF] hover:bg-[#F1F5F9] px-3.5 py-2 border border-[#CBD5E1] rounded-xl shadow-2xs transition-colors min-h-[38px]">
          <input
            id="admin-users-autopoll"
            name="autopoll"
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => onAutoRefreshToggle(e.target.checked)}
            className="rounded border-[#CBD5E1] text-[#5B4BDB] focus:ring-[#7C6CF2] cursor-pointer"
          />
          <span className="flex items-center gap-1.5">
            <Radio
              size={13}
              className={autoRefresh ? 'text-[#047857] animate-pulse' : 'text-[#64748B]'}
            />
            <span>Auto-poll (15s)</span>
          </span>
        </label>

        <AdminButton
          variant="secondary"
          size="md"
          onClick={onRefresh}
          loading={isLoading || isRefetching}
          leftIcon={RefreshCw}
        >
          Poll Directory
        </AdminButton>
      </div>
    </div>
  );
}
