'use client';

import React from 'react';
import {
  Layers3,
  Copy,
  Check,
  Play,
  Eye,
  Power,
  PowerOff,
  Trash2,
} from 'lucide-react';
import { PlatformScheduledScanItem } from '@/features/platform-admin/types';

export interface ScheduledScansTableRowProps {
  scan: PlatformScheduledScanItem;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
  onSelectScan: (scan: PlatformScheduledScanItem) => void;
  onRunNow: (scan: PlatformScheduledScanItem) => void;
  onToggleStatus: (scan: PlatformScheduledScanItem) => void;
  onDelete: (scan: PlatformScheduledScanItem) => void;
  isUpdatingStatus: boolean;
}

export function ScheduledScansTableRow({
  scan,
  copiedId,
  onCopy,
  onSelectScan,
  onRunNow,
  onToggleStatus,
  onDelete,
  isUpdatingStatus,
}: ScheduledScansTableRowProps) {
  const toolsList = scan.tools && scan.tools.length > 0 ? scan.tools : scan.tool ? [scan.tool] : [];

  return (
    <tr
      className="hover:bg-[var(--bg-elevated)]/40 transition-colors cursor-pointer group"
      onClick={() => onSelectScan(scan)}
    >
      {/* Target & Tools */}
      <td className="py-3.5 px-4 sm:px-6">
        <div className="flex flex-col space-y-1">
          {/* Target label / bulk indicator */}
          {scan.targets && scan.targets.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                <Layers3 size={11} />
                Bulk ({scan.targets.length} targets)
              </span>
              <span
                className="font-mono text-xs text-[var(--text-secondary)] truncate max-w-[200px]"
                title={scan.targets.join(', ')}
              >
                {scan.targets.slice(0, 2).join(', ')}
                {scan.targets.length > 2 ? ` +${scan.targets.length - 2} more` : ''}
              </span>
            </div>
          ) : scan.target_group_id ? (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                Group: {scan.target_group_name || scan.target_group_id}
              </span>
            </div>
          ) : (
            <span
              className="font-mono font-bold text-sm text-[var(--text-primary)] max-w-[240px] truncate block"
              title={scan.target || '—'}
            >
              {scan.target || '—'}
            </span>
          )}

          {/* Tools list & Schedule ID */}
          <div className="flex items-center gap-2 flex-wrap">
            {toolsList.map((t) => (
              <span
                key={t}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200"
              >
                {t}
              </span>
            ))}
            <div className="flex items-center gap-1 text-[var(--text-muted)]" onClick={(e) => e.stopPropagation()}>
              <span className="font-mono text-[10px] truncate max-w-[120px]">{scan.id}</span>
              <button
                type="button"
                onClick={() => onCopy(scan.id, scan.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-0.5 cursor-pointer"
                title="Copy schedule ID"
              >
                {copiedId === scan.id ? <Check size={10} className="text-emerald-500" /> : <Copy size={10} />}
              </button>
            </div>
          </div>
        </div>
      </td>

      {/* Fleet Status */}
      <td className="py-3.5 px-4">
        {scan.is_active ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <span className="size-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50" />
            Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs">
            <span className="size-2 rounded-full bg-amber-500 shadow-xs shadow-amber-500/50" />
            Paused
          </span>
        )}
      </td>

      {/* Cron Expression */}
      <td className="py-3.5 px-4">
        <code className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--accent-primary-text)] border border-[var(--border-subtle)] shadow-2xs">
          {scan.cron_expression}
        </code>
      </td>

      {/* Organization & User */}
      <td className="py-3.5 px-4">
        <div className="flex flex-col space-y-0.5 font-mono text-[11px]">
          <span className="text-[var(--text-secondary)] truncate max-w-[140px]" title={scan.org_id}>
            Org: {scan.org_id}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[140px]" title={scan.user_id}>
            User: {scan.user_id ? `${scan.user_id.slice(0, 10)}...` : 'System'}
          </span>
        </div>
      </td>

      {/* Next Dispatch */}
      <td className="py-3.5 px-4 text-[11px] text-[var(--text-muted)]">
        <div>
          Next:{' '}
          <strong className="text-[var(--text-secondary)] font-mono">
            {scan.next_run_at ? new Date(scan.next_run_at).toLocaleString() : '—'}
          </strong>
        </div>
        {scan.last_run_at && (
          <div className="text-[10px] text-[var(--text-muted)]/80 mt-0.5">
            Last: {new Date(scan.last_run_at).toLocaleDateString()} (Runs: {scan.run_count ?? 0})
          </div>
        )}
      </td>

      {/* Actions Column */}
      <td className="py-3.5 px-4 sm:px-6 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-1.5">
          {/* Run Now Button */}
          <button
            type="button"
            onClick={() => onRunNow(scan)}
            className="p-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-all cursor-pointer shadow-2xs"
            title="Run Now (Trigger on-demand execution)"
          >
            <Play size={13} />
          </button>

          {/* Details Button */}
          <button
            type="button"
            onClick={() => onSelectScan(scan)}
            className="p-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
            title="View Details & History"
          >
            <Eye size={13} />
          </button>

          {/* Pause / Resume Button */}
          <button
            type="button"
            onClick={() => onToggleStatus(scan)}
            disabled={isUpdatingStatus}
            className={`p-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs ${
              scan.is_active
                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
            title={scan.is_active ? 'Emergency Pause' : 'Resume Schedule'}
          >
            {scan.is_active ? <PowerOff size={13} /> : <Power size={13} />}
          </button>

          {/* Delete Button */}
          <button
            type="button"
            onClick={() => onDelete(scan)}
            className="p-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 transition-all cursor-pointer shadow-2xs"
            title="Delete Schedule"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
