'use client';
// src/features/dashboard/components/RecentReports.tsx
// FI-3.5 Section 8 — Recent Reports. Self-fetches completed scans that have
// a generated report and renders them as hoverable cards with a status pill
// (report ready), type badge (PDF), findings + tool counts, generated time,
// a quick view link, and a one-click PDF export. Per-scan severity isn't
// exposed by the scan list API, so findings count is shown instead —
// deliberate honesty, documented in the sprint report.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, ClipboardList, Clock3, Download, FileBadge, FileText, ScanLine, ShieldCheck } from 'lucide-react';
import { listScans } from '@/features/scans/services/scans.service';
import { downloadReport } from '@/features/reports/services/reports.service';
import type { Scan } from '@/features/scans/services/scans.service';
import { DashCard } from './DashCard';
import { MoreLink, EmptyState, WidgetState } from './DashBits';
import { timeAgo } from '@/lib/utils/time';

interface RecentReportsProps {
  className?: string;
}

export function RecentReports({ className }: RecentReportsProps) {
  const [reports, setReports] = useState<Scan[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'done'>('loading');

  useEffect(() => {
    let cancelled = false;
    listScans({ limit: 8, status: 'completed' })
      .then((res) => {
        if (cancelled) return;
        setReports(res.items.filter((s) => Boolean(s.report_generated_at)).slice(0, 4));
        setStatus('done');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <DashCard
      title="Recent security reports"
      subtitle="Exportable security assessments & compliance artifacts"
      actions={<MoreLink href="/dashboard/reports" label="All reports" />}
      className={`motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:260ms] ${className ?? ''}`}
      bodyClassName="pt-2"
    >
      {status === 'loading' ? (
        <WidgetState loading message="Loading recent reports…" />
      ) : status === 'error' ? (
        <div className="flex items-center justify-between p-4 text-xs text-[var(--text-muted)]">
          <span>Could not load recent reports.</span>
          <button
            type="button"
            onClick={() => {
              setStatus('loading');
              listScans({ limit: 8, status: 'completed' })
                .then((res) => {
                  setReports(res.items.filter((s) => Boolean(s.report_generated_at)).slice(0, 4));
                  setStatus('done');
                })
                .catch(() => setStatus('error'));
            }}
            className="font-bold text-[var(--accent-primary)] hover:underline"
          >
            Retry
          </button>
        </div>
      ) : reports.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-1.5 py-6 px-4 text-center">
          <div className="flex size-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
            <FileText size={16} strokeWidth={2} />
          </div>
          <p className="text-xs font-bold text-[var(--text-primary)] m-0 mt-1">No security reports generated yet</p>
          <p className="text-[11px] text-[var(--text-muted)] m-0 max-w-sm">Reports from completed scans will appear here for export and review.</p>
          <Link
            href="/dashboard/reports"
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-primary)] hover:underline no-underline"
          >
            <span>Go to reports</span>
            <ChevronRight size={11} strokeWidth={2.2} />
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-[var(--border-subtle)] list-none p-0 m-0">
          {reports.map((scan) => (
            <li
              key={scan.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 px-1 transition-colors hover:bg-[var(--bg-elevated)]/40 rounded-lg"
            >
              {/* Report Identity + Target */}
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)] shadow-2xs">
                  <FileText size={15} strokeWidth={2.2} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/dashboard/reports/${scan.id}`}
                      className="truncate font-mono text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline no-underline"
                    >
                      {scan.target}
                    </Link>
                    <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.2 font-mono text-[9px] font-bold text-[var(--text-secondary)]">
                      <FileBadge size={9} strokeWidth={2.2} className="text-[var(--text-muted)]" />
                      PDF
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <Clock3 size={11} strokeWidth={2} />
                      {timeAgo(scan.report_generated_at ?? scan.completed_at)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <ClipboardList size={11} strokeWidth={2} />
                      <strong className="font-mono text-[var(--text-secondary)]">{scan.findings_count}</strong> findings
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <ScanLine size={11} strokeWidth={2} />
                      {scan.tools.length} tools
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Pill + Export Actions */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success)]/10 border border-[var(--status-success)]/25 px-2 py-0.5 text-[10px] font-mono font-bold text-[var(--status-success)]">
                  <ShieldCheck size={11} strokeWidth={2.2} />
                  Ready
                </span>

                <div className="flex items-center gap-1">
                  <Link
                    href={`/dashboard/reports/${scan.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-all shadow-2xs no-underline"
                  >
                    <span>View</span>
                    <ChevronRight size={11} strokeWidth={2.2} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => downloadReport(scan.id, 'pdf')}
                    aria-label={`Download PDF report for ${scan.target}`}
                    title="Export PDF report"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all shadow-2xs cursor-pointer"
                  >
                    <Download size={12} strokeWidth={2.2} />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  );
}
