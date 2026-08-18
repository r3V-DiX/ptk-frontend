'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ShieldCheck, AlertTriangle, ArrowRight, ScanSearch, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { OrgStats } from '../services/org.service';
import type { EffectiveOrganizationPolicy } from '@/types/entitlements.types';

interface OrgSecurityPostureProps {
  stats: OrgStats | null;
  policy: EffectiveOrganizationPolicy | undefined;
  loading: boolean;
}

export function OrgSecurityPosture({ stats, policy, loading }: OrgSecurityPostureProps) {
  const isSuspended = policy?.is_suspended ?? false;

  const severityCounts = useMemo(() => {
    const s = stats?.findings_by_severity || {};
    return {
      critical: s.critical ?? 0,
      high: s.high ?? 0,
      medium: s.medium ?? 0,
      low: s.low ?? 0,
      info: s.info ?? 0,
    };
  }, [stats?.findings_by_severity]);

  const hasCriticalOrHigh = severityCounts.critical > 0 || severityCounts.high > 0;
  const hasFindings = (stats?.findings ?? 0) > 0;
  const hasScans = (stats?.scans ?? 0) > 0;

  const statusState = useMemo(() => {
    if (isSuspended) {
      return {
        label: 'Workspace Suspended',
        subtext: 'Organization operations and security scanning are currently suspended.',
        color: 'var(--status-error)',
        bg: 'var(--status-error-bg)',
        border: 'var(--status-error)',
        Icon: ShieldAlert,
      };
    }
    if (hasCriticalOrHigh) {
      return {
        label: 'Action Required',
        subtext: `${severityCounts.critical} critical and ${severityCounts.high} high severity vulnerabilities require remediation.`,
        color: 'var(--sev-critical-text)',
        bg: 'var(--sev-critical-bg)',
        border: 'var(--sev-critical-border)',
        Icon: AlertTriangle,
      };
    }
    if (hasFindings) {
      return {
        label: 'Elevated Monitoring',
        subtext: `${stats?.findings} active findings recorded. No critical or high severity items detected.`,
        color: 'var(--status-warning)',
        bg: 'var(--warning-dim)',
        border: 'var(--warning-border)',
        Icon: AlertTriangle,
      };
    }
    if (hasScans) {
      return {
        label: 'Posture Healthy',
        subtext: 'Scans completed with 0 vulnerabilities detected across all monitored scopes.',
        color: 'var(--status-success)',
        bg: 'var(--status-success-bg)',
        border: 'var(--status-success)',
        Icon: CheckCircle2,
      };
    }
    return {
      label: 'Awaiting Initial Scan',
      subtext: 'No scans completed yet. Run your first target scan to establish posture telemetry.',
      color: 'var(--text-muted)',
      bg: 'var(--bg-elevated)',
      border: 'var(--border-default)',
      Icon: ShieldCheck,
    };
  }, [isSuspended, hasCriticalOrHigh, hasFindings, hasScans, severityCounts, stats?.findings]);

  if (loading) {
    return (
      <div className="p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] animate-pulse space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-5 w-40 bg-[var(--bg-elevated)] rounded" />
          <div className="h-8 w-28 bg-[var(--bg-elevated)] rounded" />
        </div>
        <div className="grid grid-cols-5 gap-3 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 bg-[var(--bg-elevated)] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const StatusIcon = statusState.Icon;

  return (
    <section
      aria-labelledby="security-posture-heading"
      className="p-6 sm:p-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs transition-all"
    >
      {/* Banner Top Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span id="security-posture-heading" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Security Posture
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono"
              style={{
                color: statusState.color,
                background: statusState.bg,
                border: `1px solid ${statusState.border}`,
              }}
            >
              <StatusIcon size={14} strokeWidth={2.4} />
              {statusState.label}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 leading-relaxed max-w-2xl">
            {statusState.subtext}
          </p>
        </div>

        {/* Primary Contextual CTA */}
        <div className="flex-shrink-0">
          {hasCriticalOrHigh ? (
            <Link
              href="/dashboard/findings"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical-border)] hover:text-[var(--text-inverse)] transition-all shadow-xs no-underline"
            >
              <span>Review Findings</span>
              <ArrowRight size={14} />
            </Link>
          ) : !hasScans ? (
            <Link
              href="/dashboard/scans/new"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all shadow-xs no-underline"
            >
              <ScanSearch size={16} />
              <span>Run First Scan</span>
            </Link>
          ) : (
            <Link
              href="/dashboard/findings"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-bold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-[var(--text-inverse)] transition-all no-underline shadow-2xs"
            >
              <span>Findings Repository</span>
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>

      {/* Severity Matrix Grid */}
      <div className="pt-6">
        <div className="flex items-center justify-between mb-3.5">
          <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Vulnerability Severity Distribution
          </span>
          {stats?.last_scan_at && (
            <span className="text-xs text-[var(--text-muted)] font-mono">
              Last scan: {new Date(stats.last_scan_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          {/* Critical */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--sev-critical-text)] uppercase tracking-wider">Critical</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--sev-critical)]" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {stats ? severityCounts.critical : '—'}
            </div>
          </div>

          {/* High */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--sev-high-text)] uppercase tracking-wider">High</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--sev-high)]" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {stats ? severityCounts.high : '—'}
            </div>
          </div>

          {/* Medium */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--sev-medium-text)] uppercase tracking-wider">Medium</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--sev-medium)]" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {stats ? severityCounts.medium : '—'}
            </div>
          </div>

          {/* Low */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--sev-low-text)] uppercase tracking-wider">Low</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--sev-low)]" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {stats ? severityCounts.low : '—'}
            </div>
          </div>

          {/* Info */}
          <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] col-span-2 sm:col-span-1 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Info</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--text-muted)]" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] font-mono tracking-tight">
              {stats ? severityCounts.info : '—'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
