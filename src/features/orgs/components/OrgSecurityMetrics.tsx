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
    <section aria-labelledby="org-metrics-heading" className="space-y-3">
      {/* Primary Security Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Open Findings */}
        <Link
          href="/dashboard/findings"
          className="group relative p-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--sev-critical-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Open Findings
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] flex items-center justify-center">
              <AlertTriangle size={15} strokeWidth={2} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {findings.toLocaleString()}
            </div>
            <span className="text-xs text-[var(--sev-critical-text)] font-semibold flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              View findings <ChevronRight size={12} strokeWidth={2.5} />
            </span>
          </div>
        </Link>

        {/* Active Targets */}
        <Link
          href="/dashboard/targets"
          className="group relative p-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--sev-low-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Monitored Targets
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--sev-low-bg)] text-[var(--sev-low-text)] border border-[var(--sev-low-border)] flex items-center justify-center">
              <Crosshair size={15} strokeWidth={2} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {targets.toLocaleString()}
            </div>
            <span className="text-xs text-[var(--sev-low-text)] font-semibold flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              Manage scope <ChevronRight size={12} strokeWidth={2.5} />
            </span>
          </div>
        </Link>

        {/* Executed Scans */}
        <Link
          href="/dashboard/scans"
          className="group relative p-5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all shadow-xs overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Executed Scans
            </span>
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] border border-[var(--accent-border)] flex items-center justify-center">
              <ScanSearch size={15} strokeWidth={2} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {scans.toLocaleString()}
            </div>
            <span className="text-xs text-[var(--accent-primary-text)] font-semibold flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
              Scan history <ChevronRight size={12} strokeWidth={2.5} />
            </span>
          </div>
        </Link>
      </div>

      {/* Secondary Operational Assets Bar */}
      <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-4 text-xs shadow-xs">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Users size={14} className="text-[var(--text-muted)]" />
            <span>Team Members:</span>
            <span className="font-bold text-[var(--text-primary)] font-mono">{members}</span>
          </div>

          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <FileText size={14} className="text-[var(--text-muted)]" />
            <span>Reports Generated:</span>
            <span className="font-bold text-[var(--text-primary)] font-mono">{reports}</span>
          </div>

          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Briefcase size={14} className="text-[var(--text-muted)]" />
            <span>Active Engagements:</span>
            <span className="font-bold text-[var(--text-primary)] font-mono">{engagements}</span>
          </div>
        </div>

        {stats?.last_scan_tool && (
          <div className="text-[var(--text-muted)]">
            Engine: <span className="font-mono text-[var(--text-secondary)] font-medium">{stats.last_scan_tool}</span>
          </div>
        )}
      </div>
    </section>
  );
}
