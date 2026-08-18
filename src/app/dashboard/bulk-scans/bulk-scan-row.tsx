'use client';
// src/app/dashboard/bulk-scans/bulk-scan-row.tsx

import React from 'react';
import Link from 'next/link';
import { timeAgo } from '@/lib/utils/time';
export { timeAgo } from '@/lib/utils/time';
import type { BulkScanItem } from '@/features/bulk-scans/types';

export type BulkScanRow = BulkScanItem;

const STATUS_CFG: Record<string, { color: string; bg: string; border: string }> = {
  completed: { color: 'var(--accent-primary)',    bg: 'var(--accent-subtle)',      border: 'var(--accent-border)'      },
  running:   { color: 'var(--status-warning)',    bg: 'var(--status-warning-bg)',  border: 'var(--warning-border)'     },
  queued:    { color: 'var(--text-muted)',         bg: 'var(--bg-elevated)',        border: 'var(--border-default)'     },
  failed:    { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)',    border: 'var(--sev-critical-border)'},
  cancelled: { color: 'var(--text-muted)',         bg: 'var(--bg-elevated)',        border: 'var(--border-default)'     },
};

function findingsColor(n: number) {
  if (n === 0) return 'var(--text-muted)';
  if (n >= 15) return 'var(--sev-critical-text)';
  if (n >= 5)  return 'var(--sev-high-text)';
  return 'var(--text-primary)';
}

function StatusPill({ status }: { status: string }) {
  const cfg    = STATUS_CFG[status] ?? STATUS_CFG.queued;
  const active = status === 'running' || status === 'queued';
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 8px', borderRadius: 2, fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-sans)', color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}>
      <span className={active ? 'animate-ping' : ''} style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: cfg.color, display: 'inline-block', flexShrink: 0 }} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

interface BulkScanRowProps {
  scan:       BulkScanRow;
  isLast:     boolean;
  onRowClick: (id: string) => void;
}

import { getToolDisplayName } from '@/lib/config/tools';
import { ArrowRight } from 'lucide-react';

export function BulkScanRowComponent({ scan, isLast, onRowClick }: BulkScanRowProps) {
  const tools        = scan.tools ?? [];
  const visibleTools = tools.slice(0, 3);
  const extraTools   = tools.length > 3 ? tools.length - 3 : 0;

  return (
    <tr
      className={`hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer ${isLast ? '' : 'border-b border-[var(--border-subtle)]'}`}
      onClick={() => onRowClick(scan.id)}
    >
      {/* Targets */}
      <td className="px-6 py-4">
        <div className="font-bold text-sm text-[var(--text-primary)] font-mono">
          {scan.parent_target ?? `${scan.total_targets} target${scan.total_targets !== 1 ? 's' : ''}`}
        </div>
        {scan.parent_target && scan.total_targets > 1 && (
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            +{scan.total_targets - 1} more sub-targets
          </div>
        )}
      </td>

      {/* Status */}
      <td className="px-6 py-4"><StatusPill status={scan.status} /></td>

      {/* Findings */}
      <td className="px-6 py-4">
        <span
          className="font-black text-sm font-mono"
          style={{ color: findingsColor(scan.total_findings) }}
        >
          {scan.total_findings}
        </span>
      </td>

      {/* Tools */}
      <td className="px-6 py-4">
        <div className="flex flex-wrap gap-1.5">
          {visibleTools.map(t => (
            <span
              key={t}
              className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]"
            >
              {getToolDisplayName(t)}
            </span>
          ))}
          {extraTools > 0 && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)]">
              +{extraTools}
            </span>
          )}
        </div>
      </td>

      {/* Date */}
      <td className="px-6 py-4 text-xs font-medium text-[var(--text-muted)] whitespace-nowrap">
        {timeAgo(scan.created_at)}
      </td>

      {/* Actions */}
      <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
        <Link
          href={`/dashboard/scans/bulk/${encodeURIComponent(scan.id)}`}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-bold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
        >
          <span>View Batch</span>
          <ArrowRight size={12} />
        </Link>
      </td>
    </tr>
  );
}
