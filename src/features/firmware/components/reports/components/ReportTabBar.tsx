'use client';

import React from 'react';
import { Award, Sparkles, ShieldCheck, CheckCircle2, type LucideIcon } from 'lucide-react';

export type ReportTab = 'scorecard' | 'remediations' | 'mitigations' | 'compliance';

interface TabItem {
  id: ReportTab;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface ReportTabBarProps {
  activeTab: ReportTab;
  onTabChange: (tab: ReportTab) => void;
  remediationsCount: number;
  mitigationsCount: number;
}

export function ReportTabBar({
  activeTab,
  onTabChange,
  remediationsCount,
  mitigationsCount,
}: ReportTabBarProps) {
  const tabs: TabItem[] = [
    { id: 'scorecard', label: 'Executive Scorecard', icon: Award },
    { id: 'remediations', label: 'Remediation Roadmap', icon: Sparkles, badge: remediationsCount },
    { id: 'mitigations', label: 'Exploit Mitigations', icon: ShieldCheck, badge: mitigationsCount },
    { id: 'compliance', label: 'Regulatory Compliance', icon: CheckCircle2 },
  ];

  return (
    <div className="px-4 sm:px-6 border-b border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar shrink-0">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`relative flex items-center gap-2 py-3 px-3 sm:px-3.5 text-xs font-mono font-bold border-b-2 transition-all cursor-pointer select-none shrink-0 ${
              isActive
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]/30'
            }`}
          >
            <Icon size={14} className={isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-[var(--text-muted)]'} />
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-semibold border ${
                  isActive
                    ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border-indigo-500/40'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
