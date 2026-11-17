// Path: src/app/admin/users/_components/UserSecurityAlertBanner.tsx
// Authoritative Pentoolkit V2 Operational Security & Status Banner (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, ArrowRight, X, Users } from 'lucide-react';
import { AdminBadge } from '@/components/ui/admin/AdminBadge';
import { AdminButton } from '@/components/ui/admin/AdminButton';

interface UserSecurityAlertBannerProps {
  suspendedCount: number;
  onFilterSuspended?: () => void;
}

export function UserSecurityAlertBanner({
  suspendedCount,
  onFilterSuspended,
}: UserSecurityAlertBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  if (suspendedCount > 0) {
    return (
      <div className="rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] p-4 sm:p-5 shadow-xs relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all">
        {/* Left solid amber accent stripe */}
        <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#F59E0B]" />

        <div className="flex items-center gap-3.5 pl-2 min-w-0">
          {/* Circular amber shield badge */}
          <div className="size-10 sm:size-11 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] flex items-center justify-center shrink-0 shadow-2xs">
            <ShieldAlert size={20} strokeWidth={2.2} />
          </div>

          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-bold text-sm sm:text-base tracking-tight text-[#172033]">
                Administrative Access Restrictions Active
              </span>
              <AdminBadge variant="warning" icon={Users} size="sm">
                {suspendedCount} {suspendedCount === 1 ? 'account' : 'accounts'} suspended
              </AdminBadge>
            </div>

            <p className="text-xs text-[#475569] m-0 leading-relaxed max-w-2xl">
              {suspendedCount} user account(s) currently have revoked platform session privileges.
              Review directory records below to inspect credentials or lift restrictions.
            </p>
          </div>
        </div>

        {/* Action button & dismiss control */}
        <div className="flex items-center gap-2.5 self-start md:self-auto shrink-0 pl-2 md:pl-0">
          {onFilterSuspended && (
            <AdminButton
              variant="warning"
              size="md"
              onClick={onFilterSuspended}
              rightIcon={ArrowRight}
            >
              Review Suspended Accounts
            </AdminButton>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="size-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#172033] hover:bg-[#FEF3C7]/60 transition-colors cursor-pointer"
            title="Dismiss notification"
            aria-label="Dismiss banner"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#6EE7B7] bg-[#F0FDF4] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs relative overflow-hidden">
      {/* Left green indicator stripe */}
      <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#047857]" />

      <div className="flex items-center gap-3.5 pl-2">
        <div className="size-10 sm:size-11 rounded-xl bg-[#D1FAE5] text-[#047857] border border-[#6EE7B7] flex items-center justify-center shrink-0 shadow-2xs">
          <ShieldCheck size={20} strokeWidth={2.4} />
        </div>
        <div>
          <div className="text-xs sm:text-sm font-bold text-[#172033] flex items-center gap-2 flex-wrap">
            <span>All platform user accounts operating with active credentials</span>
            <AdminBadge variant="success" dot pulse size="sm">
              0 Suspended
            </AdminBadge>
          </div>
          <p className="text-xs text-[#64748B] mt-0.5 m-0">
            Zero accounts currently under administrative suspension or lockout hold.
          </p>
        </div>
      </div>

      <span className="text-[11px] font-mono text-[#64748B] self-start sm:self-auto shrink-0 pl-2 sm:pl-0">
        IAM policy synchronized
      </span>
    </div>
  );
}
