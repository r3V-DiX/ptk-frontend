'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Clock,
  ArrowRight,
  RefreshCw,
  Target,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Layers,
  Zap,
} from 'lucide-react';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { ScheduledScanHistoryItemV2 as HistoryItem } from '@/features/scheduled-scans/types';
import { ScanStatusBadge } from '@/components/scans/ScanStatusBadge';
import { DriftPostureBadge } from '@/components/scheduled-scans/detail/DriftPostureBadge';
import { cn } from '@/lib/cn';

interface Props {
  scheduledScanId: string;
  onRunNow?: () => void;
  isTriggering?: boolean;
  isActive?: boolean;
  hasActiveExecution?: boolean;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  if (hrs < 48) return 'Yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function ScheduledScanHistory({
  scheduledScanId,
  onRunNow,
  isTriggering,
  isActive = true,
  hasActiveExecution = false,
}: Props) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = React.useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await scheduledScansAPI.getHistory(scheduledScanId, { limit: 25, offset: 0 });
      setItems(res.items);
      setError(null);
    } catch {
      setError('Failed to load execution history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [scheduledScanId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/30 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0 shadow-2xs">
            <Clock size={15} strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                Execution History
              </h3>
              {!loading && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                  {items.length} {items.length === 1 ? 'run' : 'runs'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] m-0 mt-0.5">
              Historical automated and on-demand executions for this schedule
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchHistory(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition cursor-pointer disabled:opacity-50"
          title="Refresh run history"
        >
          <RefreshCw size={13} className={cn(refreshing && 'animate-spin text-indigo-400')} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="p-5 space-y-3">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-12 w-full rounded-xl bg-[var(--bg-elevated)] animate-pulse border border-[var(--border-subtle)]"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <ErrorRetryBanner
          error={error}
          title="Failed to load scan history"
          onRetry={() => fetchHistory(true)}
          retryLabel="Try reloading history"
        />
      )}

      {/* Empty State */}
      {!loading && !error && items.length === 0 && (
        <div className="py-7 px-4 text-center flex flex-col items-center justify-center space-y-2.5">
          <div className="size-9 rounded-lg bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shadow-2xs">
            <Zap size={16} strokeWidth={2} />
          </div>
          <div className="max-w-xs space-y-0.5">
            <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
              No executions yet
            </h4>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed m-0">
              This scheduled scan has not fired yet. It will run at the next scheduled time, or trigger it manually.
            </p>
          </div>
          {onRunNow && (() => {
            const runNowDisabled = isTriggering || !isActive || hasActiveExecution;
            const runNowTooltip = !isActive
              ? 'Cannot trigger a paused schedule. Resume it first.'
              : hasActiveExecution
              ? 'Scan is actively running'
              : 'Trigger scan immediately';

            return (
              <button
                type="button"
                onClick={onRunNow}
                disabled={runNowDisabled}
                title={runNowTooltip}
                aria-label={runNowTooltip}
                className={cn(
                  'mt-1 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold transition shadow-2xs',
                  runNowDisabled
                    ? 'bg-indigo-600/40 text-white/50 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                )}
              >
                <Zap size={13} />
                <span>Trigger Scan Now</span>
              </button>
            );
          })()}
        </div>
      )}

      {/* Table of Executions */}
      {!loading && !error && items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/30 text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                <th className="py-3 px-4 sm:px-5">Started</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Scope &amp; Target</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Findings Breakdown</th>
                <th className="py-3 px-4">Alert Posture</th>
                <th className="py-3 px-4 sm:px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {items.map((item) => {
                const rawId = item.scan_id || '';
                const isBulk = Boolean(item.is_bulk || rawId.startsWith('bulk_') || rawId.startsWith('bulk:'));
                const cleanId = rawId.replace(/^bulk:/, '');
                const scanUrl = isBulk
                  ? `/dashboard/scans/bulk/${cleanId}`
                  : `/dashboard/scans/${cleanId}`;
                const reportUrl = isBulk
                  ? `/dashboard/scans/bulk/${cleanId}/report`
                  : `/dashboard/reports/${cleanId}`;
                const sev = item.severity_summary || { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
                const totalFindings = item.findings_count || 0;

                return (
                  <tr
                    key={item.scan_id}
                    className="group hover:bg-[var(--bg-hover)]/60 transition-colors"
                  >
                    {/* 1. Started */}
                    <td className="py-3.5 px-4 sm:px-5 whitespace-nowrap">
                      <Link
                        href={scanUrl}
                        className="font-semibold text-[var(--text-primary)] hover:text-indigo-400 transition-colors block"
                      >
                        {formatTimestamp(item.started_at || item.created_at || null)}
                      </Link>
                      <span className="font-mono text-[10px] text-[var(--text-muted)] truncate block max-w-[120px]">
                        {cleanId}
                      </span>
                    </td>

                    {/* 2. Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <ScanStatusBadge status={item.status} size="sm" />
                    </td>

                    {/* 3. Target Scope */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        {isBulk ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0">
                            <Layers size={10} />
                            {item.total_targets ? `${item.total_targets} Targets` : 'Bulk Fleet'}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-[var(--text-primary)] font-medium truncate max-w-[180px]" title={item.target}>
                            {item.target}
                          </span>
                        )}
                      </div>
                      {isBulk && item.completed_targets !== undefined && (
                        <span className="text-[10px] text-[var(--text-muted)] block mt-0.5">
                          {item.completed_targets} passed{item.failed_targets ? `, ${item.failed_targets} failed` : ''}
                        </span>
                      )}
                    </td>

                    {/* 4. Duration */}
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono text-xs text-[var(--text-secondary)]">
                      {formatDuration(item.duration_seconds)}
                    </td>

                    {/* 5. Findings Breakdown */}
                    <td className="py-3.5 px-4">
                      {totalFindings > 0 ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {sev.critical > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono">
                              {sev.critical} crit
                            </span>
                          )}
                          {sev.high > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono">
                              {sev.high} high
                            </span>
                          )}
                          {sev.medium > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 font-mono">
                              {sev.medium} med
                            </span>
                          )}
                          {sev.low > 0 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono">
                              {sev.low} low
                            </span>
                          )}
                          {totalFindings > 0 && (sev.critical === 0 && sev.high === 0 && sev.medium === 0 && sev.low === 0) && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-500/10 text-slate-400 border border-slate-500/20 font-mono">
                              {totalFindings} info
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)] font-mono">
                          0 findings
                        </span>
                      )}
                    </td>

                    {/* 6. Alert Posture */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <DriftPostureBadge
                        status={item.status}
                        driftSummary={item.drift_summary}
                        alertOutcome={item.alert_outcome}
                        findingsCount={totalFindings}
                      />
                    </td>

                    {/* 7. Action Button */}
                    <td className="py-3.5 px-4 sm:px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={scanUrl}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-indigo-400 transition-colors shadow-2xs group-hover:border-indigo-500/30"
                        >
                          <span>Results</span>
                          <ArrowRight size={12} />
                        </Link>
                        {item.status?.toUpperCase() === 'COMPLETED' && (
                          <Link
                            href={reportUrl}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-[11px] font-bold text-purple-400 transition-colors shadow-2xs"
                            title="View Generated Report"
                          >
                            <span>Report</span>
                            <ExternalLink size={11} />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
