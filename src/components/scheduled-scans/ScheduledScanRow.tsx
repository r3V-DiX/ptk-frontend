'use client';
// src/components/scheduled-scans/ScheduledScanRow.tsx
// Authoritative Pentoolkit V2 Scheduled Scan Row Component

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Clock,
  Pencil,
  Trash2,
  Play,
  Bell,
  BellOff,
  Globe,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { describeLocal } from './CronPreview';
import { timeAgo } from '@/lib/utils/time';
import type { ScheduledScan } from './types';
import { getToolDisplayName } from '@/lib/config/tools';
import { cn } from '@/lib/cn';

export function formatNextRun(iso: string | null): { label: string; urgent: boolean; isOverdue: boolean; isSoon: boolean } {
  if (!iso) return { label: '—', urgent: false, isOverdue: false, isSoon: false };
  const diff = new Date(iso).getTime() - Date.now();
  const mins = Math.round(diff / 60_000);
  if (diff < 0) return { label: 'Overdue', urgent: true, isOverdue: true, isSoon: false };
  if (mins < 60) return { label: mins <= 0 ? 'in <1m' : `in ${mins}m`, urgent: mins <= 5, isOverdue: false, isSoon: mins <= 5 };
  if (mins < 1440) return { label: `in ${Math.round(mins / 60)}h`, urgent: false, isOverdue: false, isSoon: false };
  return { label: `in ${Math.round(mins / 1440)}d`, urgent: false, isOverdue: false, isSoon: false };
}

export function isDueToday(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function statusInfo(scan: ScheduledScan) {
  const { label: nextLabel, isOverdue, isSoon } = formatNextRun(scan.next_run_at);
  const today = isDueToday(scan.next_run_at);

  if (scan.active_execution) {
    const pct = scan.active_execution.progress_percent ?? 0;
    return {
      nextLabel,
      urgent: false,
      today: false,
      color: 'var(--brand-primary)',
      label: `In Progress (${pct}%)`,
      badgeClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
      dotClass: 'bg-indigo-400 shadow-sm shadow-indigo-400/50 animate-pulse',
    };
  }

  if (!scan.is_active) {
    return {
      nextLabel,
      urgent: false,
      today: false,
      color: 'var(--text-muted)',
      label: 'Paused',
      badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]',
      dotClass: 'bg-amber-500',
    };
  }

  if (isOverdue) {
    return {
      nextLabel,
      urgent: true,
      today,
      color: 'var(--danger)',
      label: 'Overdue',
      badgeClass: 'bg-transparent text-[var(--text-primary)] border-transparent shadow-none font-medium',
      dotClass: 'bg-amber-500',
    };
  }

  if (isSoon) {
    return {
      nextLabel,
      urgent: true,
      today: true,
      color: 'var(--status-warning)',
      label: 'Due Soon',
      badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
      dotClass: 'bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse',
    };
  }

  if (today) {
    return {
      nextLabel,
      urgent: false,
      today: true,
      color: 'var(--status-success)',
      label: 'Due Today',
      badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      dotClass: 'bg-emerald-400 shadow-sm shadow-emerald-400/50',
    };
  }

  return {
    nextLabel,
    urgent: false,
    today: false,
    color: 'var(--status-success)',
    label: 'Active',
    badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    dotClass: 'bg-emerald-400 shadow-sm shadow-emerald-400/50',
  };
}

export interface ScheduledScanRowProps {
  scan: ScheduledScan;
  selected?: boolean;
  toggling: boolean;
  deleting: boolean;
  triggering: boolean;
  onSelect?: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onTrigger: () => void;
}

export function ScheduledScanRow({
  scan,
  selected,
  toggling,
  deleting,
  triggering,
  onToggle,
  onDelete,
  onTrigger,
}: ScheduledScanRowProps) {
  const router = useRouter();
  const { nextLabel, urgent, today, label, badgeClass, dotClass } = statusInfo(scan);
  const schedule = scan.cron_description || describeLocal(scan.cron_expression);

  const handleRowClick = () => {
    router.push(`/dashboard/scheduled-scans/${scan.id}`);
  };

  return (
    <tr
      onClick={handleRowClick}
      className={`group cursor-pointer border-b border-[var(--border-subtle)] transition-colors ${
        selected ? 'bg-indigo-500/10' : 'hover:bg-[var(--bg-elevated)] bg-transparent'
      }`}
    >
      {/* Status Pill */}
      <td className="px-6 py-4.5 whitespace-nowrap">
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border shadow-2xs ${badgeClass}`}>
          <span className={`size-2 rounded-full ${dotClass}`} />
          <span>{label}</span>
        </span>
        {scan.active_execution && (
          <div className="mt-1">
            <Link
              href={scan.active_execution.type === 'bulk' ? `/dashboard/scans/bulk/${scan.active_execution.id}` : `/dashboard/scans/${scan.active_execution.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 underline inline-flex items-center gap-1"
            >
              <RefreshCw size={10} className="animate-spin" />
              Live Scan →
            </Link>
          </div>
        )}
      </td>

      {/* Target Hostname */}
      <td className="px-6 py-4.5 max-w-[260px]">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
            {scan.target_group_id || (scan.targets && scan.targets.length > 0) ? <Layers size={14} /> : <Globe size={14} />}
          </div>
          <div>
            <Link
              href={`/dashboard/scheduled-scans/${scan.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-mono text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate hover:text-indigo-400 group-hover:text-indigo-400 transition-colors block no-underline"
            >
              {scan.target_group_name
                ? `${scan.target_group_name} (${scan.target_count ?? 0} hosts)`
                : scan.targets && scan.targets.length > 0
                ? `${scan.targets.length} Targets (Bulk)`
                : (scan.target ?? (scan.target_group_id ? `Group Scan (${scan.target_count ?? 0} hosts)` : '—'))}
            </Link>
            {scan.label && (
              <div className="text-xs text-[var(--text-muted)] truncate mt-0.5 font-sans">
                {scan.label}
              </div>
            )}
          </div>
        </div>
      </td>

      {/* Schedule Cadence */}
      <td className="px-6 py-4.5 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
          <Clock size={13} className="text-indigo-400 shrink-0" />
          <span>{schedule}</span>
        </div>
        <div className="font-mono text-xs text-[var(--text-muted)] mt-0.5">
          {scan.cron_expression}
        </div>
      </td>

      {/* Tools */}
      <td className="px-6 py-4.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {scan.tools.slice(0, 3).map((t) => (
            <span
              key={t}
              className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-semibold text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-default)] whitespace-nowrap"
            >
              {getToolDisplayName(t)}
            </span>
          ))}
          {scan.tools.length > 3 && (
            <span className="text-xs font-mono font-semibold text-[var(--text-muted)] whitespace-nowrap">
              +{scan.tools.length - 3}
            </span>
          )}
        </div>
      </td>

      {/* Next run */}
      <td className="px-6 py-4.5 whitespace-nowrap">
        {scan.is_active ? (
          <span
            className={`text-xs sm:text-sm font-mono font-bold ${
              urgent ? 'text-rose-400' : today ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {nextLabel}
          </span>
        ) : (
          <span className="text-xs sm:text-sm font-mono text-[var(--text-muted)]">—</span>
        )}
      </td>

      {/* Runs / last run */}
      <td className="px-6 py-4.5 whitespace-nowrap hidden lg:table-cell">
        <div className="text-xs sm:text-sm text-[var(--text-secondary)] font-mono font-medium">
          {scan.last_run_at ? timeAgo(scan.last_run_at) : 'Never'}
        </div>
        <div className="text-xs text-[var(--text-muted)] mt-0.5 font-mono">
          {scan.run_count > 0 ? `${scan.run_count} run${scan.run_count !== 1 ? 's' : ''}` : 'No runs yet'}
        </div>
      </td>

      {/* Notify indicators */}
      <td className="px-6 py-4.5 hidden md:table-cell">
        <div className="flex items-center gap-2">
          <span title={scan.notify_on_complete ? 'Notifies on completion' : 'No completion notification'}>
            <Bell
              size={15}
              className={scan.notify_on_complete ? 'text-emerald-400' : 'text-[var(--text-muted)] opacity-40'}
              strokeWidth={2}
            />
          </span>
          <span title={scan.notify_on_failure ? 'Notifies on failure' : 'No failure notification'}>
            <BellOff
              size={15}
              className={scan.notify_on_failure ? 'text-amber-400' : 'text-[var(--text-muted)] opacity-40'}
              strokeWidth={2}
            />
          </span>
        </div>
      </td>

      {/* Actions */}
      <td className="px-6 py-4.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-end gap-2">
          {/* Toggle Switch */}
          <button
            type="button"
            onClick={onToggle}
            disabled={toggling}
            title={scan.is_active ? 'Pause schedule' : 'Resume schedule'}
            className={`relative w-9 h-5 rounded-full transition-all cursor-pointer disabled:opacity-50 shrink-0 border ${
              scan.is_active ? 'bg-emerald-500 border-emerald-500' : 'bg-[var(--bg-elevated)] border-[var(--border-default)]'
            }`}
          >
            <span
              className={`absolute top-0.5 size-4 rounded-full bg-white transition-all shadow-2xs ${
                scan.is_active ? 'left-4.5' : 'left-0.5'
              }`}
            />
          </button>

          {/* Edit Button */}
          <Link
            href={`/dashboard/scheduled-scans/${scan.id}/edit`}
            title="Edit schedule"
            className="size-8 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-default)] transition-all no-underline"
          >
            <Pencil size={14} />
          </Link>

          {/* Trigger Scan Button */}
          {(() => {
            const isPaused = !scan.is_active;
            const isRunning = !!scan.active_execution;
            const triggerDisabled = triggering || isPaused || isRunning;
            const triggerTitle = isPaused
              ? 'Cannot trigger a paused schedule. Resume it first.'
              : isRunning
              ? `Scan is actively running (${scan.active_execution?.progress_percent ?? 0}%)`
              : 'Run schedule immediately';

            return (
              <button
                type="button"
                onClick={onTrigger}
                disabled={triggerDisabled}
                title={triggerTitle}
                aria-label={triggerTitle}
                className={cn(
                  'size-8 rounded-xl flex items-center justify-center border transition-all',
                  triggerDisabled
                    ? 'text-[var(--text-muted)] opacity-35 cursor-not-allowed border-transparent'
                    : 'text-emerald-400 hover:bg-emerald-500/10 border-transparent hover:border-emerald-500/20 cursor-pointer'
                )}
              >
                {triggering ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
              </button>
            );
          })()}

          {/* Delete Button */}
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            title="Delete schedule"
            className="size-8 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
