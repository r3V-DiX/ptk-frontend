'use client';
// src/features/dashboard/components/RecentReports.tsx
// Latest completed scans that have a generated report (GET /api/v2/scans).

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Eye, FileText, RotateCcw } from 'lucide-react';
import { listScans } from '@/features/scans/services/scans.service';
import { downloadReport } from '@/features/reports/services/reports.service';
import type { Scan } from '@/features/scans/services/scans.service';
import { timeAgo } from '@/lib/utils/time';
import { DashCard } from './DashCard';
import { MoreLink, EmptyState, WidgetState } from './DashBits';
import { stagger } from './dashboard-motion';

const GRID = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 md:grid-cols-[minmax(0,1.5fr)_0.9fr_0.7fr_0.6fr_0.8fr_auto]';

export function RecentReports({ className }: { className?: string }) {
  const [reports, setReports] = useState<Scan[]>([]);
  const [status, setStatus] = useState<'loading' | 'error' | 'done'>('loading');

  const load = useCallback(() => {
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

  useEffect(() => load(), [load]);

  const retry = () => {
    setStatus('loading');
    load();
  };

  return (
    <DashCard
      title="Recent security reports"
      subtitle="Exportable security assessments & compliance artifacts"
      actions={<MoreLink href="/dashboard/reports" label="All reports" />}
      className={className}
    >
      {status === 'loading' ? (
        <WidgetState loading message="Loading recent reports…" />
      ) : status === 'error' ? (
        <div className="flex items-center justify-between gap-3 p-4 text-xs text-[var(--text-muted)]">
          <span>Could not load recent reports.</span>
          <button type="button" onClick={retry} className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline">
            <RotateCcw size={11} aria-hidden="true" /> Retry
          </button>
        </div>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<FileText size={18} />}
          title="No security reports generated yet"
          description="Reports from completed scans will appear here for export and review."
          ctaLabel="Go to reports"
          ctaHref="/dashboard/reports"
          className="py-6"
        />
      ) : (
        <div className="-mx-2.5">
          <div className={`${GRID} border-b border-[var(--border-subtle)] px-2.5 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]`}>
            <span>Report</span>
            <span className="hidden md:block">Generated</span>
            <span className="hidden md:block">Findings</span>
            <span className="hidden md:block">Tools</span>
            <span className="hidden md:block">Status</span>
            <span className="w-[68px]" aria-hidden="true" />
          </div>
          <ul className="m-0 mt-1 list-none p-0">
            {reports.map((scan, i) => (
              <li key={scan.id} style={stagger(i)} className="db-in">
                <div className={`${GRID} db-row db-row-static px-2.5 py-2.5 text-[13px]`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-[30px] shrink-0 place-items-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                      <FileText size={15} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <Link href={`/dashboard/reports/${scan.id}`} className="block truncate font-mono text-[13px] font-semibold text-[var(--text-primary)] no-underline hover:text-[var(--accent-primary)]">
                        {scan.target}
                      </Link>
                      <span className="text-[11px] text-[var(--text-muted)] md:hidden">
                        {timeAgo(scan.report_generated_at ?? scan.completed_at)} · {scan.findings_count} findings
                      </span>
                    </div>
                    <span className="hidden shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-px font-mono text-[10px] font-medium text-[var(--text-muted)] ring-1 ring-inset ring-[var(--border-subtle)] sm:inline">PDF</span>
                  </div>
                  <span className="hidden text-[var(--text-muted)] md:block">{timeAgo(scan.report_generated_at ?? scan.completed_at)}</span>
                  <span className="hidden tabular-nums text-[var(--text-primary)] md:block">{scan.findings_count}</span>
                  <span className="hidden tabular-nums text-[var(--text-muted)] md:block">{scan.tools.length}</span>
                  <span className="hidden items-center gap-1.5 text-[12.5px] font-medium text-[var(--status-success)] md:inline-flex">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                    Ready
                  </span>
                  <div className="flex justify-end gap-1">
                    <Link
                      href={`/dashboard/reports/${scan.id}`}
                      aria-label={`View report for ${scan.target}`}
                      title="View"
                      className="db-btn grid size-[30px] place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]"
                    >
                      <Eye size={15} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => downloadReport(scan.id, 'pdf')}
                      aria-label={`Download PDF report for ${scan.target}`}
                      title="Download PDF"
                      className="db-btn grid size-[30px] cursor-pointer place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]"
                    >
                      <Download size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashCard>
  );
}
