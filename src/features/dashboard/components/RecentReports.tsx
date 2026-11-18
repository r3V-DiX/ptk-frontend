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
import { AlertTriangle, ChevronRight, Clock3, Download, FileText, ScanLine, ShieldCheck } from 'lucide-react';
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
        <div className="flex flex-col">
          {/* Table Column Headers (Desktop) */}
          <div className="hidden md:grid md:grid-cols-12 items-center gap-3 px-3 py-2 text-[10.5px] font-mono uppercase tracking-wider text-[var(--text-muted)] border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 rounded-lg mb-1">
            <div className="md:col-span-3">Target Asset</div>
            <div className="md:col-span-3">Assessment Scope</div>
            <div className="md:col-span-2">Findings Profile</div>
            <div className="md:col-span-2">Coverage</div>
            <div className="md:col-span-2 text-right">Report Artifact</div>
          </div>

          <ul className="flex flex-col divide-y divide-[var(--border-subtle)] list-none p-0 m-0">
            {reports.map((scan) => {
              const hasFindings = scan.findings_count > 0;
              const scopeLabel = scan.preset
                ? scan.preset.replace(/[_-]/g, ' ')
                : 'Full Network & Web Audit';

              return (
                <li
                  key={scan.id}
                  className="py-3 px-3 transition-colors hover:bg-[var(--bg-elevated)]/50 rounded-xl"
                >
                  <div className="flex flex-col md:grid md:grid-cols-12 md:items-center gap-3">
                    {/* Col 1: Target Asset & Format */}
                    <div className="md:col-span-3 flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/dashboard/reports/${scan.id}`}
                          className="truncate font-mono text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline no-underline"
                        >
                          {scan.target}
                        </Link>
                        <span className="inline-flex items-center rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[var(--text-secondary)] shadow-2xs">
                          PDF
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-[var(--text-muted)]">
                        <Clock3 size={11.5} className="shrink-0" />
                        <span>{timeAgo(scan.report_generated_at ?? scan.completed_at)}</span>
                      </div>
                    </div>

                    {/* Col 2: Assessment Scope / Preset */}
                    <div className="md:col-span-3 flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-[var(--text-primary)] capitalize truncate">
                        {scopeLabel}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] mt-0.5 block truncate">
                        {scan.scan_mode ? `${scan.scan_mode} scan mode` : 'Automated baseline audit'}
                      </span>
                    </div>

                    {/* Col 3: Findings Profile */}
                    <div className="md:col-span-2 flex items-center min-w-0">
                      {hasFindings ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[color-mix(in_srgb,var(--sev-high)_12%,transparent)] border border-[color-mix(in_srgb,var(--sev-high)_25%,transparent)] px-2.5 py-1 text-xs font-mono font-bold text-[var(--sev-high)] shadow-2xs truncate">
                          <AlertTriangle size={12} strokeWidth={2.4} className="shrink-0" />
                          <span>{scan.findings_count} flaws detected</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[color-mix(in_srgb,var(--status-success)_10%,transparent)] border border-[color-mix(in_srgb,var(--status-success)_20%,transparent)] px-2.5 py-1 text-xs font-mono font-semibold text-[var(--status-success)] shadow-2xs">
                          <ShieldCheck size={12} strokeWidth={2.4} className="shrink-0" />
                          <span>Clean (0 flaws)</span>
                        </span>
                      )}
                    </div>

                    {/* Col 4: Coverage / Tools */}
                    <div className="md:col-span-2 flex items-center min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] font-medium">
                          <ScanLine size={12} className="shrink-0 text-[var(--text-muted)]" />
                          <span><strong className="font-mono font-semibold text-[var(--text-primary)]">{scan.tools.length}</strong> tools executed</span>
                        </span>
                      </div>
                    </div>

                    {/* Col 5: Status & Actions */}
                    <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2.5 shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success)] px-2.5 py-1 text-[11px] font-mono font-bold text-white shadow-xs">
                        <ShieldCheck size={12} strokeWidth={2.5} className="text-white" />
                        <span>Ready</span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/dashboard/reports/${scan.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all shadow-2xs no-underline"
                        >
                          <span>View</span>
                          <ChevronRight size={12} strokeWidth={2.2} />
                        </Link>

                        <button
                          type="button"
                          onClick={() => downloadReport(scan.id, 'pdf')}
                          aria-label={`Download PDF report for ${scan.target}`}
                          title="Export PDF report"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] transition-all shadow-2xs cursor-pointer"
                        >
                          <Download size={13} strokeWidth={2.2} />
                          <span className="hidden xl:inline">Export</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </DashCard>
  );
}
