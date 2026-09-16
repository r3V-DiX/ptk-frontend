'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-header.tsx
// Authoritative Pentoolkit V2 Bulk Scan Header (Modern Telemetry UI)

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layers3,
  FileText,
  Target,
  Ban,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';

export function StatusIndicator({
  status,
}: {
  status: 'completed' | 'running' | 'queued' | 'failed' | 'cancelled' | string;
}) {
  const s = (status || '').toLowerCase();

  if (s === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
        Completed
      </span>
    );
  }

  if (s === 'running') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-400 shadow-sm shadow-amber-400/50 animate-pulse" />
        Running
      </span>
    );
  }

  if (s === 'queued') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20 shadow-2xs">
        <span className="size-2 rounded-full bg-sky-400 shadow-sm shadow-sky-400/50" />
        Queued
      </span>
    );
  }

  if (s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
        <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
        Failed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] shadow-2xs">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'}
    </span>
  );
}

interface BulkScanHeaderProps {
  bulkId: string;
  status: string;
  totalTargets: number;
  completedTargets: number;
  failedTargets: number;
  runningCount: number;
  findingsCount: number;
  tools: string[];
  isActive: boolean;
  completedPct: number;
  startedAt?: string | null;
  completedAt?: string | null;
  isFetching?: boolean;
  scheduleId?: string | null;
  scheduleLabel?: string | null;
  onRefresh?: () => void;
  onCancelClick: () => void;
}

export function BulkScanHeader({
  bulkId,
  status,
  totalTargets,
  tools,
  isActive,
  isFetching,
  scheduleId,
  scheduleLabel,
  onRefresh,
  onCancelClick,
}: BulkScanHeaderProps) {
  const router = useRouter();
  const [exportOpen, setExportOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState<string | null>(null);
  const [exportError, setExportError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!exportOpen) return;
    const handler = () => setExportOpen(false);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [exportOpen]);

  const handleExport = async (fmt: 'pdf' | 'html' | 'csv' | 'json') => {
    setExporting(fmt);
    setExportOpen(false);
    setExportError(null);
    try {
      await bulkScansAPI.downloadExport(bulkId, fmt);
    } catch (err) {
      const parsed = extractApiError(err, `Failed to export ${fmt.toUpperCase()}`);
      logger.error('[BulkScanHeader] Export download failed', { bulkId, fmt, error: parsed });
      setExportError(parsed);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col gap-6">
      {exportError && (
        <div className="px-4 py-2 text-xs rounded-lg text-[var(--danger)] bg-[var(--danger-dim)] border border-[var(--danger-border)]">
          {exportError}
        </div>
      )}

      {/* Top row: Title + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3.5">
            <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Layers3 size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[30px] font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3.5 flex-wrap">
                <span>Bulk Scan Execution</span>
                <StatusIndicator status={status} />
                {(scheduleId || scheduleLabel) && (
                  <Link
                    href="/dashboard/scheduled-scans"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs hover:bg-indigo-500/20 transition-colors no-underline"
                    title={`Spawned by scheduled scan: ${scheduleId}`}
                  >
                    <span>🗓️ Scheduled Run{scheduleLabel ? `: ${scheduleLabel}` : ''}</span>
                  </Link>
                )}
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-[14.5px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-3 pt-0.5">
            <span className="text-[var(--text-secondary)] font-semibold">{bulkId}</span>
            <span>·</span>
            <span>{totalTargets} Target{totalTargets !== 1 ? 's' : ''}</span>
            <span>·</span>
            <span>{tools.length} Scanner{tools.length !== 1 ? 's' : ''}</span>
            {scheduleLabel && (
              <>
                <span>·</span>
                <span className="text-indigo-400 font-sans font-medium">{scheduleLabel}</span>
              </>
            )}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 flex-wrap self-start lg:self-auto shrink-0 relative">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
              title="Refresh telemetry"
            >
              <RefreshCw
                size={15}
                strokeWidth={2.4}
                className={isFetching ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
              />
              <span>Refresh</span>
            </button>
          )}

          {status === 'completed' && (
            <div className="relative">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setExportOpen((v) => !v); }}
                disabled={Boolean(exporting)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
              >
                {exporting ? (
                  <>
                    <span className="size-3.5 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                    <span>Exporting {exporting.toUpperCase()}...</span>
                  </>
                ) : (
                  <>
                    <FileText size={15} strokeWidth={2.2} />
                    <span>Export Report ▾</span>
                  </>
                )}
              </button>

              {exportOpen && (
                <div
                  className="absolute right-0 top-full mt-1.5 z-30 min-w-[170px] rounded-xl overflow-hidden shadow-lg border border-[var(--border-default)] bg-[var(--bg-card)] py-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {(['pdf', 'html', 'csv', 'json'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleExport(fmt)}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer flex items-center justify-between"
                    >
                      <span>{fmt.toUpperCase()} Report</span>
                      <span className="text-[10px] text-[var(--text-muted)] font-normal uppercase">
                        {fmt === 'pdf' ? 'Print ready' : fmt === 'html' ? 'Web page' : fmt === 'csv' ? 'Spreadsheet' : 'Data'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {status === 'completed' && (
            <button
              type="button"
              onClick={() => router.push(`/dashboard/scans/bulk/${bulkId}/report`)}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all cursor-pointer"
            >
              <FileText size={15} strokeWidth={2.2} />
              <span>View Full Report</span>
            </button>
          )}

          <Link
            href="/dashboard/targets"
            className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] shadow-2xs transition-all no-underline"
          >
            <Target size={15} strokeWidth={2.2} />
            <span>View Targets</span>
          </Link>

          {isActive && (
            <button
              type="button"
              onClick={onCancelClick}
              className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-bold rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-all shadow-2xs cursor-pointer"
            >
              <Ban size={15} strokeWidth={2.2} />
              <span>Cancel Scan</span>
            </button>
          )}
        </div>
      </div>

      {/* Tool Chips Row */}
      {tools.length > 0 && (
        <div className="flex items-center gap-2.5 pt-4 border-t border-[var(--border-subtle)] flex-wrap">
          <span className="text-[13px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5 mr-1">
            <Wrench size={14} className="text-indigo-400" />
            Active Tools:
          </span>
          {tools.map((t) => (
            <span
              key={t}
              className="px-3 py-1 rounded-lg text-xs sm:text-[13px] font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] shadow-2xs"
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
