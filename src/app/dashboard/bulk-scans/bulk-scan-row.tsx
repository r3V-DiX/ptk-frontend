'use client';
// src/app/dashboard/bulk-scans/bulk-scan-row.tsx
// Authoritative Pentoolkit V2 Bulk Scan Table Row

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Globe } from 'lucide-react';
import { timeAgo } from '@/lib/utils/time';
export { timeAgo } from '@/lib/utils/time';
import type { BulkScanItem } from '@/features/bulk-scans/types';
import { getToolDisplayName } from '@/lib/config/tools';

export type BulkScanRow = BulkScanItem;

function StatusPill({ status }: { status: string }) {
  const s = (status || '').toLowerCase();

  if (s === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
        Completed
      </span>
    );
  }

  if (s === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
        Running
      </span>
    );
  }

  if (s === 'queued') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-sky-400 shadow-sm shadow-sky-400/50" />
        Queued
      </span>
    );
  }

  if (s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Failed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
    </span>
  );
}

function findingsColorClass(n: number) {
  if (n === 0) return 'text-[var(--text-muted)]';
  if (n >= 15) return 'text-rose-400';
  if (n >= 5) return 'text-orange-400';
  return 'text-amber-400';
}

interface BulkScanRowProps {
  scan: BulkScanRow;
  isLast: boolean;
  onRowClick: (id: string) => void;
}

export function BulkScanRowComponent({ scan, isLast, onRowClick }: BulkScanRowProps) {
  const tools = scan.tools ?? [];
  const visibleTools = tools.slice(0, 3);
  const extraTools = tools.length > 3 ? tools.length - 3 : 0;

  return (
    <tr
      className={`hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer group ${
        isLast ? '' : 'border-b border-[var(--border-subtle)]'
      }`}
      onClick={() => onRowClick(scan.id)}
    >
      {/* Targets */}
      <td className="px-6 py-4.5">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
            <Globe size={14} />
          </div>
          <div>
            <div className="font-bold text-sm sm:text-[14.5px] text-[var(--text-primary)] font-mono group-hover:text-indigo-400 transition-colors">
              {scan.parent_target ?? `${scan.total_targets} target${scan.total_targets !== 1 ? 's' : ''}`}
            </div>
            <div className="text-xs text-[var(--text-muted)] font-mono mt-0.5">
              {scan.parent_target && scan.total_targets > 1
                ? `+${scan.total_targets - 1} more sub-targets · ID: ${scan.id}`
                : `ID: ${scan.id}`}
            </div>
          </div>
        </div>
      </td>

      {/* Status */}
      <td className="px-6 py-4.5 whitespace-nowrap">
        <StatusPill status={scan.status} />
      </td>

      {/* Findings */}
      <td className="px-6 py-4.5">
        <span className={`font-black text-sm sm:text-base font-mono tabular-nums ${findingsColorClass(scan.total_findings)}`}>
          {scan.total_findings}
        </span>
      </td>

      {/* Tools */}
      <td className="px-6 py-4.5">
        <div className="flex flex-wrap gap-1.5">
          {visibleTools.map((t) => (
            <span
              key={t}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] shadow-2xs font-mono"
            >
              {getToolDisplayName(t)}
            </span>
          ))}
          {extraTools > 0 && (
            <span className="text-xs font-semibold px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] font-mono">
              +{extraTools}
            </span>
          )}
        </div>
      </td>

      {/* Date */}
      <td className="px-6 py-4.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] whitespace-nowrap font-mono">
        {timeAgo(scan.created_at)}
      </td>

      {/* Actions */}
      <td className="px-6 py-4.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
        <Link
          href={`/dashboard/scans/bulk/${encodeURIComponent(scan.id)}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500 hover:text-white transition-all no-underline shadow-2xs"
        >
          <span>View Batch</span>
          <ArrowRight size={13} />
        </Link>
      </td>
    </tr>
  );
}
