'use client';

import Link from 'next/link';
import {
  Clock, Pencil, Trash2, ExternalLink, Play, Bell, BellOff, CheckCircle2, PauseCircle, AlertTriangle,
} from 'lucide-react';
import { describeLocal } from './CronPreview';
import { timeAgo } from '@/lib/utils/time';
import type { ScheduledScan } from './types';
import { getToolDisplayName } from '@/lib/config/tools';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function formatNextRun(iso: string | null): { label: string; urgent: boolean } {
  if (!iso) return { label: '—', urgent: false };
  const diff = new Date(iso).getTime() - Date.now();
  const mins = Math.round(diff / 60_000);
  if (diff < 0)    return { label: 'Overdue',                       urgent: true  };
  if (mins < 60)   return { label: `in ${mins}m`,                   urgent: mins < 5 };
  if (mins < 1440) return { label: `in ${Math.round(mins / 60)}h`,  urgent: false };
  return             { label: `in ${Math.round(mins / 1440)}d`,     urgent: false };
}

export function isDueToday(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return d.getFullYear() === now.getFullYear()
    && d.getMonth() === now.getMonth()
    && d.getDate() === now.getDate();
}

export function statusInfo(scan: ScheduledScan) {
  const { label: nextLabel, urgent } = formatNextRun(scan.next_run_at);
  const today = isDueToday(scan.next_run_at);
  const color = !scan.is_active ? 'var(--text-muted)'
    : urgent ? 'var(--danger)'
    : today  ? 'var(--status-warning)'
    : 'var(--status-success)';
  const label = !scan.is_active ? 'Paused'
    : urgent ? 'Overdue'
    : today  ? 'Today'
    : 'Active';
  return { nextLabel, urgent, today, color, label };
}

// ─── Row ──────────────────────────────────────────────────────────────────────

interface RowProps {
  scan:        ScheduledScan;
  selected:    boolean;
  toggling:    boolean;
  deleting:    boolean;
  triggering:  boolean;
  onSelect:    () => void;
  onToggle:    () => void;
  onDelete:    () => void;
  onTrigger:   () => void;
}

export function ScheduledScanRow({
  scan, selected, toggling, deleting, triggering,
  onSelect, onToggle, onDelete, onTrigger,
}: RowProps) {
  const { nextLabel, urgent, today, color, label } = statusInfo(scan);
  const schedule = scan.cron_description || describeLocal(scan.cron_expression);

  return (
    <tr
      onClick={onSelect}
      className={`group cursor-pointer border-b border-[var(--border-subtle)] transition-colors ${
        selected ? 'bg-[var(--accent-subtle)]' : 'hover:bg-[var(--bg-elevated)] bg-transparent'
      }`}
    >
      {/* Status Pill */}
      <td className="px-4 py-3.5 whitespace-nowrap">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase"
          style={{
            backgroundColor: scan.is_active ? (urgent ? 'var(--danger-dim)' : 'var(--status-success-bg)') : 'var(--bg-elevated)',
            color: color,
            border: `1px solid ${scan.is_active ? (urgent ? 'var(--danger-border)' : 'var(--success-border)') : 'var(--border-default)'}`,
          }}
        >
          <span
            className={`w-2 h-2 rounded-full ${scan.is_active ? (urgent ? 'animate-ping' : 'animate-pulse') : ''}`}
            style={{ backgroundColor: color }}
          />
          <span>{label}</span>
        </div>
      </td>

      {/* Target Hostname */}
      <td className="px-4 py-3.5 max-w-[240px]">
        <div className="font-mono text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
          {scan.target ?? (
            <span className="font-sans text-xs font-semibold text-[var(--text-secondary)]">
              Group Scan
            </span>
          )}
        </div>
        {scan.label && (
          <div className="font-sans text-[11px] text-[var(--text-muted)] truncate mt-0.5">
            {scan.label}
          </div>
        )}
        {!scan.target && scan.target_group_id && (
          <div className="font-mono text-[10px] text-[var(--text-muted)] truncate mt-0.5">
            {scan.target_group_id}
          </div>
        )}
      </td>

      {/* Schedule Interval */}
      <td className="px-4 py-3.5 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
          <Clock size={12} className="text-[var(--text-muted)] flex-shrink-0" />
          <span>{schedule}</span>
        </div>
        <div className="font-mono text-[10px] text-[var(--text-muted)] mt-0.5">
          {scan.cron_expression}
        </div>
      </td>

      {/* Tools */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {scan.tools.slice(0, 3).map((t) => (
            <span
              key={t}
              className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] whitespace-nowrap"
            >
              {getToolDisplayName(t)}
            </span>
          ))}
          {scan.tools.length > 3 && (
            <span className="text-[10px] font-semibold text-[var(--text-muted)] whitespace-nowrap">
              +{scan.tools.length - 3}
            </span>
          )}
          {scan.preset_key && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 capitalize whitespace-nowrap">
              {scan.preset_key.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      </td>

      {/* Next run */}
      <td className="px-4 py-3.5 whitespace-nowrap">
        {scan.is_active ? (
          <span
            className="text-xs"
            style={{
              fontWeight: urgent ? 700 : 500,
              color: urgent ? 'var(--danger)' : today ? 'var(--status-warning)' : 'var(--text-secondary)',
            }}
          >
            {nextLabel}
          </span>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">—</span>
        )}
      </td>

      {/* Runs / last run */}
      <td className="px-4 py-3.5 whitespace-nowrap">
        <div className="text-xs text-[var(--text-secondary)] font-medium">
          {scan.last_run_at ? timeAgo(scan.last_run_at) : 'Never'}
        </div>
        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
          {scan.run_count > 0 ? `${scan.run_count} run${scan.run_count !== 1 ? 's' : ''}` : 'No runs yet'}
        </div>
      </td>

      {/* Notify indicators */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2">
          <span title={scan.notify_on_complete ? 'Notifies on complete' : 'No completion notification'}>
            <Bell
              size={14}
              className={scan.notify_on_complete ? 'text-[var(--status-success)]' : 'text-[var(--border-strong)]'}
              strokeWidth={1.75}
            />
          </span>
          <span title={scan.notify_on_failure ? 'Notifies on failure' : 'No failure notification'}>
            <BellOff
              size={14}
              className={scan.notify_on_failure ? 'text-[var(--status-warning)]' : 'text-[var(--border-strong)]'}
              strokeWidth={1.75}
            />
          </span>
        </div>
      </td>

      {/* Actions */}
      <td
        className="px-4 py-3.5 text-right"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-end gap-1.5">
          {/* Toggle Switch */}
          <button
            type="button"
            onClick={onToggle}
            disabled={toggling}
            title={scan.is_active ? 'Pause recurring schedule' : 'Resume recurring schedule'}
            className="relative w-8 h-5 rounded-full transition-all cursor-pointer disabled:opacity-50 flex-shrink-0"
            style={{
              backgroundColor: scan.is_active ? 'var(--status-success)' : 'var(--bg-elevated)',
              border: `1px solid ${scan.is_active ? 'var(--status-success)' : 'var(--border-strong)'}`,
            }}
          >
            <span
              className="absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white transition-all shadow-2xs"
              style={{
                left: scan.is_active ? 14 : 2,
                backgroundColor: scan.is_active ? '#fff' : 'var(--text-muted)',
              }}
            />
          </button>

          {/* Edit Button */}
          <Link
            href={`/dashboard/scheduled-scans/${scan.id}/edit`}
            title="Edit schedule parameters"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] border border-transparent hover:border-[var(--border-default)] transition-all no-underline"
          >
            <Pencil size={13} />
          </Link>

          {/* Trigger Scan Button */}
          {scan.is_active && (
            <button
              type="button"
              onClick={onTrigger}
              disabled={triggering}
              title="Run schedule immediately"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--status-success)] hover:bg-[var(--status-success-bg)] border border-transparent hover:border-[var(--success-border)] transition-all cursor-pointer disabled:opacity-40"
            >
              <Play size={13} />
            </button>
          )}

          {/* View Last Scan Link */}
          {scan.last_scan_id && (
            <Link
              href={`/dashboard/scans/${scan.last_scan_id}`}
              title="View latest scan results"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary-text)] hover:bg-[var(--accent-subtle)] border border-transparent hover:border-[var(--accent-border)] transition-all no-underline"
            >
              <ExternalLink size={13} />
            </Link>
          )}

          {/* Delete Button */}
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            title="Delete schedule"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-dim)] border border-transparent hover:border-[var(--danger-border)] transition-all cursor-pointer disabled:opacity-40"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Table Shell ──────────────────────────────────────────────────────────────

const COLS = ['Status', 'Target Host', 'Schedule', 'Tool Engine', 'Next Run', 'Last Run', 'Notify', 'Actions'];

interface TableProps {
  scans:      ScheduledScan[];
  selectedId: string | null;
  toggling:   string | null;
  deleting:   string | null;
  triggering: string | null;
  onSelect:   (id: string) => void;
  onToggle:   (id: string) => void;
  onDelete:   (id: string) => void;
  onTrigger:  (id: string, target: string) => void;
}

export function ScheduledScansTable({
  scans, selectedId, toggling, deleting, triggering,
  onSelect, onToggle, onDelete, onTrigger,
}: TableProps) {
  return (
    <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse table-fixed">
          <colgroup>
            <col style={{ width: 110 }} />
            <col style={{ width: 220 }} />
            <col style={{ width: 190 }} />
            <col style={{ width: 230 }} />
            <col style={{ width: 100 }} />
            <col style={{ width: 110 }} />
            <col style={{ width: 80  }} />
            <col style={{ width: 150 }} />
          </colgroup>
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
              {COLS.map((h, idx) => (
                <th
                  key={h}
                  className={`px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] font-sans whitespace-nowrap ${
                    idx === COLS.length - 1 ? 'text-right' : 'text-left'
                  }`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scans.map((scan) => (
              <ScheduledScanRow
                key={scan.id}
                scan={scan}
                selected={selectedId === scan.id}
                toggling={toggling === scan.id}
                deleting={deleting === scan.id}
                triggering={triggering === scan.id}
                onSelect={() => onSelect(scan.id)}
                onToggle={() => onToggle(scan.id)}
                onDelete={() => onDelete(scan.id)}
                onTrigger={() => onTrigger(scan.id, scan.target ?? scan.target_group_id ?? scan.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
