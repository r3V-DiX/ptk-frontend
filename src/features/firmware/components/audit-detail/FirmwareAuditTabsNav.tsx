'use client';

import React from 'react';
import {
  Activity,
  Sparkles,
  ShieldAlert,
  FolderTree,
  ShieldCheck,
  Package,
  Terminal,
  Gauge,
} from 'lucide-react';

export type AuditDetailTab =
  | 'scoring'
  | 'insights'
  | 'findings'
  | 'tree'
  | 'entropy'
  | 'mitigations'
  | 'sbom'
  | 'logs';

interface FirmwareAuditTabsNavProps {
  activeTab: AuditDetailTab;
  onTabChange: (tab: AuditDetailTab) => void;
  counts: {
    findings: number;
    unpackedFiles: number;
    mitigations: number;
    sbomPackages: number;
    executionLogs: number;
  };
}

export function FirmwareAuditTabsNav({
  activeTab,
  onTabChange,
  counts,
}: FirmwareAuditTabsNavProps) {
  const tabs: Array<{
    id: AuditDetailTab;
    label: string;
    icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
    badge?: string | number | null;
    badgeVariant?: 'primary' | 'secondary' | 'sparkle';
  }> = [
    {
      id: 'scoring',
      label: 'Security Score',
      icon: Gauge,
    },
    {
      id: 'insights',
      label: 'AI Intelligence',
      icon: Sparkles,
      badge: 'Bedrock',
      badgeVariant: 'sparkle',
    },
    {
      id: 'findings',
      label: 'Findings & Secrets',
      icon: ShieldAlert,
      badge: counts.findings,
      badgeVariant: 'secondary',
    },
    {
      id: 'tree',
      label: 'Filesystem Explorer',
      icon: FolderTree,
      badge: counts.unpackedFiles,
      badgeVariant: 'secondary',
    },
    {
      id: 'entropy',
      label: 'Block Entropy',
      icon: Activity,
    },
    {
      id: 'mitigations',
      label: 'Exploit Mitigations',
      icon: ShieldCheck,
      badge: counts.mitigations,
      badgeVariant: 'secondary',
    },
    {
      id: 'sbom',
      label: 'SBOM Packages',
      icon: Package,
      badge: counts.sbomPackages,
      badgeVariant: 'secondary',
    },
    {
      id: 'logs',
      label: 'Execution Logs',
      icon: Terminal,
      badge: counts.executionLogs,
      badgeVariant: 'secondary',
    },
  ];

  return (
    <div className="w-full sticky top-16 z-20 backdrop-blur-md bg-[var(--bg-background)]/85 py-1">
      <nav
        aria-label="Firmware Audit Navigation Tabs"
        className="flex items-center gap-1.5 p-1.5 bg-[var(--bg-card)]/95 rounded-2xl border border-[var(--border-default)] shadow-xs overflow-x-auto no-scrollbar scrollbar-none"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 sm:px-4 sm:py-2.5 text-xs font-mono font-bold rounded-xl transition-all cursor-pointer select-none shrink-0 ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 ring-1 ring-white/10'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/70'
              }`}
            >
              <Icon
                size={15}
                strokeWidth={2.2}
                className={
                  isActive
                    ? tab.id === 'insights'
                      ? 'text-amber-300'
                      : 'text-white'
                    : tab.id === 'insights'
                    ? 'text-indigo-400'
                    : 'text-[var(--text-muted)]'
                }
              />
              <span className="whitespace-nowrap">{tab.label}</span>

              {tab.badge !== undefined && tab.badge !== null && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold leading-none ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : tab.badgeVariant === 'sparkle'
                      ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

