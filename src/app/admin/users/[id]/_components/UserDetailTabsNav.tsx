// Path: src/app/admin/users/[id]/_components/UserDetailTabsNav.tsx
// Segmented Tabs Navigation Bar for User Detail Console

'use client';

import React from 'react';
import { Building2, Laptop, History, Activity, Calendar } from 'lucide-react';

export type UserDetailTab = 'organizations' | 'sessions' | 'logs' | 'scans' | 'meta';

interface UserDetailTabsNavProps {
  activeTab: UserDetailTab;
  onTabChange: (tab: UserDetailTab) => void;
  membershipsCount: number;
  activeSessionsCount: number;
  logsCount: number;
  scansCount: number;
}

export function UserDetailTabsNav({
  activeTab,
  onTabChange,
  membershipsCount,
  activeSessionsCount,
  logsCount,
  scansCount,
}: UserDetailTabsNavProps) {
  return (
    <div className="bg-[var(--bg-elevated)] p-1.5 rounded-2xl border border-[var(--border-default)] flex items-center gap-1.5 overflow-x-auto shadow-2xs">
      <button
        type="button"
        onClick={() => onTabChange('organizations')}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'organizations'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
        }`}
      >
        <Building2 size={15} />
        <span>Organization Memberships</span>
        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
          {membershipsCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('sessions')}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'sessions'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
        }`}
      >
        <Laptop size={15} />
        <span>Active Sessions & Devices</span>
        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
          {activeSessionsCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('logs')}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'logs'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
        }`}
      >
        <History size={15} />
        <span>Security & Auth Logs</span>
        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
          {logsCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('scans')}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'scans'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
        }`}
      >
        <Activity size={15} />
        <span>Recent Scans</span>
        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]">
          {scansCount}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange('meta')}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap ${
          activeTab === 'meta'
            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] font-bold shadow-xs border border-[var(--border-default)]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] font-semibold'
        }`}
      >
        <Calendar size={15} />
        <span>Account Details</span>
      </button>
    </div>
  );
}
