// Path: src/app/admin/users/_components/UserSecurityAlertBanner.tsx
// Authoritative Pentoolkit V2 Operational Security & Status Banner (FE-V2-PLATFORM-ADMIN-USERS)

'use client';

import React from 'react';
import { ShieldAlert, Check } from 'lucide-react';

interface UserSecurityAlertBannerProps {
  suspendedCount: number;
}

export function UserSecurityAlertBanner({ suspendedCount }: UserSecurityAlertBannerProps) {
  if (suspendedCount > 0) {
    return (
      <div className="p-4 sm:p-5 rounded-2xl border bg-amber-500/10 border-amber-500/30 text-amber-200 flex items-start justify-between gap-4 text-xs shadow-xs">
        <div className="flex items-start gap-3">
          <ShieldAlert size={20} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-sm tracking-tight text-[var(--text-primary)] flex items-center gap-2.5">
              <span>Administrative Access Restrictions Active</span>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border bg-amber-500/20 text-amber-300 border-amber-500/40">
                {suspendedCount} Suspended
              </span>
            </div>
            <p className="mt-1 m-0 text-xs text-[var(--text-secondary)] leading-relaxed">
              {suspendedCount} user account(s) currently have revoked platform session privileges.
              Review the directory below to inspect or reactivate credentials.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-3 shadow-2xs">
      <div className="size-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
        <Check size={16} strokeWidth={2.5} />
      </div>
      <div>
        <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
          All platform user accounts operating with active credentials
        </div>
        <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
          Zero accounts currently under administrative suspension or lockout hold.
        </p>
      </div>
    </div>
  );
}
