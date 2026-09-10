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
    badge?: number | null;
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
    },
    {
      id: 'findings',
      label: 'Findings & Secrets',
      icon: ShieldAlert,
      badge: counts.findings,
    },
    {
      id: 'tree',
      label: 'Filesystem Explorer',
      icon: FolderTree,
      badge: counts.unpackedFiles,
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
    },
    {
      id: 'sbom',
      label: 'SBOM Packages',
      icon: Package,
      badge: counts.sbomPackages,
    },
    {
      id: 'logs',
      label: 'Execution Logs',
      icon: Terminal,
      badge: counts.executionLogs,
    },
  ];

  return (
    <div className="w-full sticky top-16 z-20 backdrop-blur-md bg-[var(--bg-background)]/90 py-1">
      <nav
        role="tablist"
        aria-label="Firmware Audit Navigation"
        className="w-full p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs grid grid-cols-2 sm:grid-cols-4 gap-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onTabChange(tab.id)}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer select-none whitespace-nowrap min-w-0 ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-400 font-bold border border-indigo-500/30 shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/70 border border-transparent'
              }`}
            >
              <Icon
                size={14}
                strokeWidth={isActive ? 2.2 : 1.8}
                className={`shrink-0 transition-colors ${
                  isActive ? 'text-indigo-400' : 'text-[var(--text-muted)]'
                }`}
              />

              <span className="truncate">{tab.label}</span>

              {tab.badge !== undefined && tab.badge !== null && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold leading-none shrink-0 transition-colors ${
                    isActive
                      ? 'bg-indigo-500/25 text-indigo-300 border border-indigo-500/40'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]'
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

