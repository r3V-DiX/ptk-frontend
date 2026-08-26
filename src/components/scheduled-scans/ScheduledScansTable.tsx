'use client';
// src/components/scheduled-scans/ScheduledScansTable.tsx
// Authoritative Pentoolkit V2 Scheduled Scans Table

import React from 'react';
import type { ScheduledScan } from './types';
import {
  ScheduledScanRow,
  isDueToday,
  formatNextRun,
  statusInfo,
} from './ScheduledScanRow';

export { isDueToday, formatNextRun, statusInfo, ScheduledScanRow };

interface TableProps {
  scans: ScheduledScan[];
  selectedId?: string | null;
  toggling: string | null;
  deleting: string | null;
  triggering: string | null;
  onSelect?: (id: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onTrigger: (id: string, target: string) => void;
}

export function ScheduledScansTable({
  scans,
  selectedId,
  toggling,
  deleting,
  triggering,
  onSelect,
  onToggle,
  onDelete,
  onTrigger,
}: TableProps) {
  return (
    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
                STATUS
              </th>
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
                TARGET SCOPE
              </th>
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
                CADENCE / CRON
              </th>
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
                ACTIVE ENGINES
              </th>
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
                NEXT RUN
              </th>
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap hidden lg:table-cell">
                RUN HISTORY
              </th>
              <th className="px-6 py-3.5 text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap hidden md:table-cell">
                ALERTS
              </th>
              <th className="px-6 py-3.5 text-right text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider whitespace-nowrap">
                ACTIONS
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {scans.map((scan) => (
              <ScheduledScanRow
                key={scan.id}
                scan={scan}
                selected={selectedId === scan.id}
                toggling={toggling === scan.id}
                deleting={deleting === scan.id}
                triggering={triggering === scan.id}
                onSelect={onSelect ? () => onSelect(scan.id) : undefined}
                onToggle={() => onToggle(scan.id)}
                onDelete={() => onDelete(scan.id)}
                onTrigger={() => onTrigger(scan.id, scan.target ?? scan.label ?? 'Target')}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
