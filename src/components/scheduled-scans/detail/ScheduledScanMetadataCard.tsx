'use client';

import React from 'react';

interface ScheduledScanMetadataCardProps {
  timezone?: string | null;
  createdAt?: string | null;
  runCount: number;
  orgName?: string | null;
  isPersonal?: boolean;
}

export function ScheduledScanMetadataCard({
  timezone,
  createdAt,
  runCount,
  orgName,
  isPersonal,
}: ScheduledScanMetadataCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)]">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
          Schedule Metadata
        </h3>
      </div>

      <div className="p-4 sm:p-4.5 space-y-2 text-xs">
        <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
          <span className="text-[var(--text-secondary)]">Timezone</span>
          <span className="font-semibold text-[var(--text-primary)] font-mono">
            {timezone || 'UTC'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
          <span className="text-[var(--text-secondary)]">Created</span>
          <span className="font-semibold text-[var(--text-primary)]">
            {createdAt
              ? new Date(createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })
              : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
          <span className="text-[var(--text-secondary)]">Total Dispatches</span>
          <span className="font-bold text-indigo-500 dark:text-indigo-400 font-mono">
            {runCount}
          </span>
        </div>
        <div className="flex items-center justify-between py-1">
          <span className="text-[var(--text-secondary)]">Workspace Profile</span>
          <span className="font-medium text-[var(--text-primary)] truncate max-w-[180px]">
            {orgName || (isPersonal ? 'Personal' : 'Tenant Workspace')}
          </span>
        </div>
      </div>
    </div>
  );
}
