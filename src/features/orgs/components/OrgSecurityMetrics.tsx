'use client';

import Link from 'next/link';
import { AlertTriangle, Crosshair, ScanSearch, Users, FileText, Briefcase, ChevronRight } from 'lucide-react';
import type { OrgStats } from '../services/org.service';

interface OrgSecurityMetricsProps {
  stats: OrgStats | null;
  loading: boolean;
}

export function OrgSecurityMetrics({ stats, loading }: OrgSecurityMetricsProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-12 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg animate-pulse" />
      </div>
    );
  }

  const findings = stats?.findings ?? 0;
  const targets = stats?.targets ?? 0;
  const scans = stats?.scans ?? 0;
  const members = stats?.members ?? 0;
  const reports = stats?.reports ?? 0;
  const engagements = stats?.engagements ?? 0;

  return (
    <section aria-labelledby="org-metrics-heading" className="space-y-4">
      {/* Primary Security Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Open Findings */}
        <Link
          href="/dashboard/findings"
          className="group relative p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--sev-critical-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs overflow-hidden no-underline"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Open Findings
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] flex items-center justify-center shadow-2xs">
              <AlertTriangle size={17} strokeWidth={2} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {findings.toLocaleString()}
            </div>
            <span className="text-xs text-[var(--sev-critical-text)] font-bold flex items-center gap-1 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
              <span>View findings</span>
              <ChevronRight size={13} strokeWidth={2.5} />
            </span>
          </div>
        </Link>

        {/* Active Targets */}
        <Link
          href="/dashboard/targets"
          className="group relative p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--sev-low-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs overflow-hidden no-underline"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Monitored Targets
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--sev-low-bg)] text-[var(--sev-low-text)] border border-[var(--sev-low-border)] flex items-center justify-center shadow-2xs">
              <Crosshair size={17} strokeWidth={2} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {targets.toLocaleString()}
            </div>
            <span className="text-xs text-[var(--sev-low-text)] font-bold flex items-center gap-1 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
              <span>Manage scope</span>
              <ChevronRight size={13} strokeWidth={2.5} />
            </span>
          </div>
        </Link>

        {/* Executed Scans */}
        <Link
          href="/dashboard/scans"
          className="group relative p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs overflow-hidden no-underline"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Executed Scans
            </span>
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center shadow-2xs">
              <ScanSearch size={17} strokeWidth={2} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl sm:text-4xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {scans.toLocaleString()}
            </div>
            <span className="text-xs text-[var(--accent-primary-text)] font-bold flex items-center gap-1 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
              <span>Scan history</span>
              <ChevronRight size={13} strokeWidth={2.5} />
            </span>
          </div>
        </Link>
      </div>

      {/* Secondary Operational Assets Bar */}
      <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-4 text-xs shadow-xs">
        <div className="flex items-center gap-6 sm:gap-8 flex-wrap">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Users size={15} className="text-[var(--text-muted)]" />
            <span className="font-medium">Team Members:</span>
            <span className="font-black text-[var(--text-primary)] font-mono text-sm">{members}</span>
          </div>

          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <FileText size={15} className="text-[var(--text-muted)]" />
            <span className="font-medium">Reports Generated:</span>
            <span className="font-black text-[var(--text-primary)] font-mono text-sm">{reports}</span>
          </div>

          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Briefcase size={15} className="text-[var(--text-muted)]" />
            <span className="font-medium">Active Engagements:</span>
            <span className="font-black text-[var(--text-primary)] font-mono text-sm">{engagements}</span>
          </div>
        </div>

        {stats?.last_scan_tool && (
          <div className="text-[var(--text-muted)] text-xs">
            Engine: <span className="font-mono text-[var(--text-secondary)] font-bold">{stats.last_scan_tool}</span>
          </div>
        )}
      </div>
    </section>
  );
}
