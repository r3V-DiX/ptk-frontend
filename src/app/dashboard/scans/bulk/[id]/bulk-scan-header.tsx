'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-header.tsx
// Page header: title, status line, and the page actions.

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ban, Download, FileText, Layers3, RefreshCw, Target, Timer, Wrench, ChevronDown } from 'lucide-react';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { formatClock, pluralise } from '@/features/scans/lib/scan-metrics';
import type { BulkView } from './bulk-scan-model';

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

const VIEW_STATUS: Record<BulkView, { label: string; color: string }> = {
  queued: { label: 'Queued', color: 'var(--text-muted)' },
  running: { label: 'Running', color: 'var(--accent-primary)' },
  done: { label: 'Completed', color: 'var(--status-success)' },
  partial: { label: 'Finished with errors', color: 'var(--sev-medium)' },
  failed: { label: 'Failed', color: 'var(--status-error)' },
  cancelled: { label: 'Cancelled', color: 'var(--text-muted)' },
};

/** Status as a dot and a word, not a pill. */
function BulkStatusText({ view }: { view: BulkView }) {
  const { label, color } = VIEW_STATUS[view];
  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-semibold" style={{ color }}>
      <i className={`size-2 rounded-full bg-current ${view === 'running' ? 'bs-live-dot' : ''}`} aria-hidden />
      {label}
    </span>
  );
}

const EXPORT_FORMATS = [
  { id: 'pdf', hint: 'Print ready' },
  { id: 'html', hint: 'Web page' },
  { id: 'csv', hint: 'Spreadsheet' },
  { id: 'json', hint: 'Data' },
] as const;

interface BulkScanHeaderProps {
  bulkId: string;
  view: BulkView;
  active: boolean;
  totalTargets: number;
  toolCount: number;
  elapsedSeconds: number | null;
  canExport: boolean;
  canCancel: boolean;
  isFetching: boolean;
  scheduleId?: string | null;
  scheduleLabel?: string | null;
  onRefresh: () => void;
  onCancelClick: () => void;
  canRescan?: boolean;
  rescanning?: boolean;
  onRescan?: () => void;
}

const ghostButton =
  'inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] shadow-2xs transition-[transform,box-shadow,background-color] duration-300 hover:-translate-y-px hover:bg-[var(--bg-elevated)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';

export function BulkScanHeader({
  bulkId,
  view,
  active,
  totalTargets,
  toolCount,
  elapsedSeconds,
  canExport,
  canCancel,
  isFetching,
  scheduleId,
  scheduleLabel,
  onRefresh,
  onCancelClick,
  canRescan = false,
  rescanning = false,
  onRescan,
}: BulkScanHeaderProps) {
  const router = useRouter();
  const [exportOpen, setExportOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState<string | null>(null);
  const [exportError, setExportError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!exportOpen) return;
    const close = () => setExportOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close();
    document.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [exportOpen]);

  const handleExport = async (fmt: (typeof EXPORT_FORMATS)[number]['id']) => {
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
    <div className="bs-rv flex flex-col gap-3" style={{ '--d': 0 } as React.CSSProperties}>
      {exportError && <ErrorRetryBanner error={exportError} compact showRequestId={false} />}

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0">
          <h1 className="m-0 flex flex-wrap items-center gap-2.5 text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
            <Layers3 size={22} className="text-[var(--accent-primary)]" aria-hidden />
            Bulk Scan
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--text-muted)]">
            <BulkStatusText view={view} />
            <span className="inline-flex items-center gap-1.5">
              <Layers3 size={13} aria-hidden />
              {pluralise(totalTargets, 'target')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wrench size={13} aria-hidden />
              {pluralise(toolCount, 'tool')}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Timer size={13} aria-hidden />
              {elapsedSeconds === null ? '—' : formatClock(elapsedSeconds)}
            </span>
            {(scheduleId || scheduleLabel) && (
              <Link
                href="/dashboard/scheduled-scans"
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-semibold text-indigo-400 no-underline transition-colors hover:bg-indigo-500/20"
                title={scheduleId ? `Spawned by scheduled scan: ${scheduleId}` : undefined}
              >
                Scheduled run{scheduleLabel ? `: ${scheduleLabel}` : ''}
              </Link>
            )}
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={onRefresh} disabled={isFetching} className={ghostButton} title="Refresh telemetry">
            <RefreshCw size={15} className={isFetching ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} aria-hidden />
            <span className="max-sm:sr-only">Refresh</span>
          </button>

          {!active && canExport && (
            <div className="relative">
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setExportOpen((open) => !open);
                }}
                disabled={Boolean(exporting)}
                aria-haspopup="menu"
                aria-expanded={exportOpen}
                className={ghostButton}
              >
                {exporting ? (
                  <>
                    <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--accent-primary)] border-t-transparent" />
                    <span className="max-sm:sr-only">Exporting {exporting.toUpperCase()}...</span>
                  </>
                ) : (
                  <>
                    <Download size={15} aria-hidden />
                    <span className="max-sm:sr-only">Export report</span>
                    <ChevronDown size={12} aria-hidden />
                  </>
                )}
              </button>
              {exportOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-30 mt-1.5 min-w-[180px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] py-1.5 shadow-lg"
                  onClick={(event) => event.stopPropagation()}
                >
                  {EXPORT_FORMATS.map(({ id, hint }) => (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleExport(id)}
                      className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <span>{id.toUpperCase()} Report</span>
                      <span className="text-[10px] font-normal uppercase text-[var(--text-muted)]">{hint}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!active && (
            <Link href="/dashboard/targets" className={`${ghostButton} no-underline`}>
              <Target size={15} aria-hidden />
              <span className="max-sm:sr-only">View targets</span>
            </Link>
          )}

          {!active && canRescan && onRescan && (
            <button
              type="button"
              onClick={onRescan}
              disabled={rescanning}
              title="Re-scan with the same targets and tools"
              className={ghostButton}
            >
              {rescanning ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--accent-primary)] border-t-transparent" />
                  <span className="max-sm:sr-only">Rescanning...</span>
                </>
              ) : (
                <>
                  <RefreshCw size={15} className="text-[var(--text-muted)]" aria-hidden />
                  <span className="max-sm:sr-only">Re-scan</span>
                </>
              )}
            </button>
          )}

          {!active && canExport && (
            <button
              type="button"
              onClick={() => router.push(`/dashboard/scans/bulk/${bulkId}/report`)}
              className="bs-shine inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] bg-[var(--accent-primary)] px-3.5 text-[13px] font-semibold text-white shadow-[0_6px_16px_-8px_var(--accent-primary)] transition-[transform,background-color] duration-300 hover:-translate-y-px hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]"
            >
              <FileText size={15} aria-hidden />
              <span className="max-sm:sr-only">View full report</span>
            </button>
          )}

          {active && canCancel && (
            <button
              type="button"
              onClick={onCancelClick}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--status-error)_45%,transparent)] bg-[color-mix(in_srgb,var(--status-error)_10%,var(--bg-card))] px-3.5 text-[13px] font-semibold text-[var(--status-error)] transition-[transform,background-color] duration-300 hover:-translate-y-px hover:bg-[color-mix(in_srgb,var(--status-error)_18%,var(--bg-card))] active:scale-[0.98]"
            >
              <Ban size={15} aria-hidden />
              Cancel scan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
