'use client';
// src/app/dashboard/scans/bulk/[id]/report/bulk-report-header.tsx
// Authoritative Pentoolkit V2 Bulk Scan Report Header (System Health Telemetry Style)

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layers3,
  FileText,
  CheckCircle2,
  AlertOctagon,
  ShieldAlert,
  Calendar,
  Clock,
  ArrowLeft,
  Filter,
  Wrench,
  Download,
} from 'lucide-react';
import { formatDate } from '@/features/findings/services/findings.service';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

export interface BulkReport {
  bulk_scan_id: string;
  status: string;
  tools: string[];
  total_targets: number;
  completed_targets: number;
  failed_targets: number;
  started_at: string;
  completed_at?: string;
  schedule_id?: string | null;
  schedule_label?: string | null;
  child_scans?: Array<{
    id?: string;
    scan_id?: string;
    target: string;
    status: string;
    findings_count?: number;
    duration_seconds?: number;
  }>;
}

const SEVERITY_CONFIG = [
  {
    id: 'critical',
    label: 'Critical',
    sub: 'Immediate action required',
    colorText: 'text-rose-400',
    colorBg: 'bg-rose-500/10',
    colorBorder: 'border-rose-500/30',
    activeRing: 'ring-2 ring-rose-500/60 bg-rose-500/15 border-rose-500/50',
    dotColor: 'bg-rose-500 shadow-sm shadow-rose-500/50',
  },
  {
    id: 'high',
    label: 'High',
    sub: 'Urgent security risks',
    colorText: 'text-orange-400',
    colorBg: 'bg-orange-500/10',
    colorBorder: 'border-orange-500/30',
    activeRing: 'ring-2 ring-orange-500/60 bg-orange-500/15 border-orange-500/50',
    dotColor: 'bg-orange-500 shadow-sm shadow-orange-500/50',
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'Moderate impact flaws',
    colorText: 'text-amber-400',
    colorBg: 'bg-amber-500/10',
    colorBorder: 'border-amber-500/30',
    activeRing: 'ring-2 ring-amber-500/60 bg-amber-500/15 border-amber-500/50',
    dotColor: 'bg-amber-500 shadow-sm shadow-amber-500/50',
  },
  {
    id: 'low',
    label: 'Low',
    sub: 'Low severity issues',
    colorText: 'text-sky-400',
    colorBg: 'bg-sky-500/10',
    colorBorder: 'border-sky-500/30',
    activeRing: 'ring-2 ring-sky-500/60 bg-sky-500/15 border-sky-500/50',
    dotColor: 'bg-sky-400 shadow-sm shadow-sky-400/50',
  },
  {
    id: 'info',
    label: 'Info',
    sub: 'Security telemetry & notes',
    colorText: 'text-[var(--text-secondary)]',
    colorBg: 'bg-[var(--bg-elevated)]',
    colorBorder: 'border-[var(--border-default)]',
    activeRing: 'ring-2 ring-indigo-500/60 bg-indigo-500/10 border-indigo-500/40',
    dotColor: 'bg-[var(--text-muted)]',
  },
] as const;

interface BulkReportHeaderProps {
  bulkId: string;
  report: BulkReport;
  totalFindings: number;
  globalSeverityCounts: Record<string, number>;
  severityFilter: string;
  onSeverityFilter: (sev: string) => void;
  filteredFindingsCount: number;
  allFindings: any[];
}

export function BulkReportHeader({
  bulkId,
  report,
  totalFindings,
  globalSeverityCounts,
  severityFilter,
  onSeverityFilter,
  filteredFindingsCount,
  allFindings,
}: BulkReportHeaderProps) {
  const router = useRouter();
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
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
    } catch {
      setExportError(`Failed to export ${fmt.toUpperCase()} report.`);
    } finally {
      setExporting(null);
    }
  };

  const criticalCount = globalSeverityCounts['critical'] ?? 0;
  const highCount = globalSeverityCounts['high'] ?? 0;
  const successPct =
    report.total_targets > 0
      ? Math.round((report.completed_targets / report.total_targets) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* 1. Top Executive Navigation & Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/scans/bulk/${bulkId}`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-2xs no-underline"
          >
            <ArrowLeft size={14} />
            <span>Back to Telemetry</span>
          </Link>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            Batch ID: <strong className="text-[var(--text-primary)]">{bulkId}</strong>
          </span>
        </div>

        {/* Export Suite Dropdown */}
        <div className="relative self-start sm:self-auto">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExportOpen((v) => !v);
            }}
            disabled={Boolean(exporting)}
            className="inline-flex items-center gap-2.5 px-4.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-md shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {exporting ? (
              <>
                <span className="size-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Exporting {exporting.toUpperCase()}...</span>
              </>
            ) : (
              <>
                <Download size={15} strokeWidth={2.2} />
                <span>Export Executive Report ▾</span>
              </>
            )}
          </button>

          {exportOpen && (
            <div
              className="absolute right-0 top-full mt-2 z-30 min-w-[220px] rounded-2xl overflow-hidden shadow-xl border border-[var(--border-default)] bg-[var(--bg-card)] py-2 divide-y divide-[var(--border-subtle)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-2 bg-[var(--bg-elevated)]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                  Select Export Format
                </span>
              </div>
              <div className="py-1">
                {(['pdf', 'html', 'csv', 'json'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleExport(fmt)}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer flex items-center justify-between"
                  >
                    <span className="font-bold text-[var(--text-primary)]">{fmt.toUpperCase()} Report</span>
                    <span className="text-[10px] text-[var(--text-muted)] uppercase">
                      {fmt === 'pdf' ? 'Print Ready' : fmt === 'html' ? 'Branded Web' : fmt === 'csv' ? 'Spreadsheet' : 'Raw JSON'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {exportError && (
        <ErrorRetryBanner
          error={exportError}
          compact
          showRequestId={false}
          actions={
            <button
              type="button"
              onClick={() => setExportError(null)}
              className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          }
        />
      )}

      {/* 2. Hero Header Card (System Health Telemetry Style) */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col gap-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="size-12 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <FileText size={24} strokeWidth={2.4} />
              </div>
              <div>
                <h1 className="text-2xl sm:text-[30px] font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3.5 flex-wrap">
                  <span>Executive Bulk Scan Report</span>
                  <StatusBadge status={report.status} />
                  {(report.schedule_id || report.schedule_label) && (
                    <Link
                      href="/dashboard/scheduled-scans"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-2xs hover:bg-indigo-500/20 transition-colors no-underline"
                    >
                      <span>🗓️ Scheduled{report.schedule_label ? `: ${report.schedule_label}` : ''}</span>
                    </Link>
                  )}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-[14.5px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-3 pt-0.5">
              <span>{report.total_targets} Scope Targets</span>
              <span>·</span>
              <span>{totalFindings} Findings Total</span>
              <span>·</span>
              <span>{formatDate(report.started_at, true)}</span>
            </p>
          </div>

          {(criticalCount > 0 || highCount > 0) && (
            <div className="flex items-center gap-2.5 flex-wrap">
              {criticalCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
                  <span className="size-2 rounded-full bg-rose-400 animate-pulse" />
                  {criticalCount} Critical
                </span>
              )}
              {highCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-orange-500/15 text-orange-400 border border-orange-500/30 shadow-2xs">
                  <span className="size-2 rounded-full bg-orange-400" />
                  {highCount} High
                </span>
              )}
            </div>
          )}
        </div>

        {/* Tool Chips */}
        {report.tools.length > 0 && (
          <div className="flex items-center gap-2.5 pt-4 border-t border-[var(--border-subtle)] flex-wrap">
            <span className="text-[13px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5 mr-1">
              <Wrench size={14} className="text-indigo-400" />
              Engaged Scanners:
            </span>
            {report.tools.map((t) => (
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

      {/* 3. System Health Telemetry Metrics 4-Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-4.5">
        {/* Card 1: Total Targets */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
                <Layers3 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Total Scope</span>
                <span className="text-xs text-[var(--text-muted)]">Audit perimeter</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              100%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {report.total_targets}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Enqueued</span>
            <span className="text-[var(--text-secondary)] font-semibold">{report.total_targets} Targets</span>
          </div>
        </div>

        {/* Card 2: Completed Targets */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                <CheckCircle2 size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Completed</span>
                <span className="text-xs text-[var(--text-muted)]">Successfully finished</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {successPct}%
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-emerald-400 tabular-nums">
              {report.completed_targets}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Success Rate</span>
            <span className="text-emerald-400 font-semibold">{successPct}% Coverage</span>
          </div>
        </div>

        {/* Card 3: Failed Targets */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center justify-center">
                <AlertOctagon size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Failed / Unreachable</span>
                <span className="text-xs text-[var(--text-muted)]">Execution errors</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {report.failed_targets > 0 ? 'Action Req' : 'Clean'}
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-rose-400 tabular-nums">
              {report.failed_targets}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Failure Count</span>
            <span className="text-rose-400 font-semibold">{report.failed_targets} Targets</span>
          </div>
        </div>

        {/* Card 4: Total Findings */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                <ShieldAlert size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Vulnerabilities</span>
                <span className="text-xs text-[var(--text-muted)]">Aggregated findings</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
              {criticalCount + highCount} Severe
            </span>
          </div>

          <div className="pt-1">
            <div className="text-3xl sm:text-[34px] font-black tracking-tight text-amber-400 tabular-nums">
              {totalFindings}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Critical &amp; High</span>
            <span className="text-amber-400 font-semibold">{criticalCount + highCount} Issues</span>
          </div>
        </div>
      </div>

      {/* 4. Vulnerability Severity Distribution (System Health Interactive Cards) */}
      <section aria-labelledby="severity-breakdown-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2
            id="severity-breakdown-title"
            className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
          >
            <span className="size-2 rounded-full bg-rose-500" />
            Vulnerability Severity Distribution
          </h2>
          {severityFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onSeverityFilter('all')}
              className="text-xs sm:text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5 cursor-pointer bg-none border-none p-0"
            >
              <Filter size={13} />
              <span>Reset filter ({severityFilter})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {SEVERITY_CONFIG.map((cfg) => {
            const count = globalSeverityCounts[cfg.id] ?? 0;
            const isSelected = severityFilter === cfg.id;

            return (
              <button
                key={cfg.id}
                type="button"
                onClick={() => onSeverityFilter(isSelected ? 'all' : cfg.id)}
                className={`p-4 sm:p-5 rounded-2xl border text-left transition-all duration-200 cursor-pointer flex flex-col justify-between space-y-3 relative overflow-hidden group shadow-2xs ${
                  isSelected
                    ? cfg.activeRing
                    : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    <span className={`size-2.5 rounded-full ${cfg.dotColor}`} />
                    {cfg.label}
                  </span>
                  {isSelected && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                      Active
                    </span>
                  )}
                </div>

                <div>
                  <div className={`text-2xl sm:text-3xl font-black tracking-tight ${cfg.colorText}`}>
                    {count}
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1 m-0 truncate">
                    {cfg.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export { SEVERITY_CONFIG };

