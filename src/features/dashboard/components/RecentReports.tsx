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
      title="Recent reports"
      subtitle="Generated security reports"
      actions={<MoreLink href="/dashboard/reports" label="View all" />}
      className={`motion-safe:animate-[ptk-slide-up_350ms_ease-out_both] [animation-delay:260ms] ${className ?? ''}`}
    >
      {status === 'loading' ? (
        <WidgetState loading message="Loading reports…" />
      ) : status === 'error' ? (
        <p className="text-xs text-muted-foreground">Could not load reports — check connection.</p>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<FileText size={18} />}
          title="No reports generated yet"
          description="When you generate a report from a completed scan, it will appear here."
          ctaLabel="Go to reports"
          ctaHref="/dashboard/reports"
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {reports.map((scan, i) => (
            <li key={scan.id} className="motion-safe:animate-[ptk-fade-in_300ms_ease-out_both]" style={{ animationDelay: `${80 + i * 60}ms` }}>
              <div className="group/report flex h-full flex-col gap-3 rounded-md border border-border bg-[var(--bg-elevated)] p-4 transition-[transform,box-shadow,border-color] duration-200 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-[var(--border-strong)] motion-safe:hover:shadow-md">
                {/* Icon tile — the report's visual anchor; fills on card hover */}
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)] transition-colors duration-200 ease-out group-hover/report:bg-[var(--accent-primary)] group-hover/report:text-[var(--text-inverse)]">
                    <FileText size={18} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[11px] font-semibold text-secondary-foreground">
                      <FileBadge size={11} strokeWidth={2} className="text-muted-foreground" />
                      PDF
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--status-success)_12%,transparent)] px-2 py-0.5 text-xs font-semibold text-[var(--status-success)]">
                      <ShieldCheck size={12} strokeWidth={2} />
                      Ready
                    </span>
                  </span>
                </div>

                {/* Title + generated-time subtitle — clear hierarchy */}
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-medium text-foreground">{scan.target}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock3 size={12} strokeWidth={2} className="shrink-0" />
                    Generated {timeAgo(scan.report_generated_at ?? scan.completed_at)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <ClipboardList size={12} strokeWidth={2} />
                    <b className="font-semibold text-foreground">{scan.findings_count}</b> findings
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ScanLine size={12} strokeWidth={2} />
                    {scan.tools.length} tools
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-2">
                  <Link
                    href={`/dashboard/reports/${scan.id}`}
                    className="group/view inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] no-underline transition-opacity hover:underline"
                  >
                    View report
                    <ChevronRight size={12} strokeWidth={2} className="transition-transform duration-150 ease-out group-hover/view:translate-x-0.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadReport(scan.id, 'pdf')}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:border-[var(--border-strong)] hover:bg-card motion-safe:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)]"
                  >
                    <Download size={12} strokeWidth={2} /> Export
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
