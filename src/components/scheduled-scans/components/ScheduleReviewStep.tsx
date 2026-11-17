'use client';

import React from 'react';
import Link from 'next/link';
import { Target, Clock, Wrench, Bell, CheckCircle2, Mail, ShieldCheck, ShieldAlert, FileText, Filter, VolumeX, GitCompare } from 'lucide-react';
import { getToolDisplayName } from '@/lib/config/tools';
import type { RecoveryAction } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { describeLocal } from '../CronPreview';
import { cn } from '@/lib/cn';

interface Props {
  target: string;
  targetMode?: 'single' | 'bulk' | 'group';
  targetCount?: number;
  targetGroupName?: string | null;
  label: string;
  activeCron: string;
  selectedTools: string[];
  recipientEmails?: string;
  setRecipientEmails?: (v: string) => void;
  notifyComplete: boolean;
  setNotifyComplete: (v: boolean) => void;
  notifyFail: boolean;
  setNotifyFail: (v: boolean) => void;
  alertOnCriticalPorts?: boolean;
  setAlertOnCriticalPorts?: (v: boolean) => void;
  minAlertSeverity?: string | null;
  setMinAlertSeverity?: (v: string | null) => void;
  suppressCleanScans?: boolean;
  setSuppressCleanScans?: (v: boolean) => void;
  attachPdfReport?: boolean;
  setAttachPdfReport?: (v: boolean) => void;
  alertOnChangesOnly?: boolean;
  setAlertOnChangesOnly?: (v: boolean) => void;
  submitError: string | null;
  submitErrorAction?: RecoveryAction | null;
  isEdit: boolean;
  timezone?: string;
}

export default function ScheduleReviewStep({
  target,
  targetMode,
  targetCount,
  targetGroupName,
  label,
  activeCron,
  selectedTools,
  recipientEmails,
  setRecipientEmails,
  notifyComplete,
  setNotifyComplete,
  notifyFail,
  setNotifyFail,
  alertOnCriticalPorts = true,
  setAlertOnCriticalPorts,
  minAlertSeverity = 'all',
  setMinAlertSeverity,
  suppressCleanScans = false,
  setSuppressCleanScans,
  attachPdfReport = true,
  setAttachPdfReport,
  alertOnChangesOnly = false,
  setAlertOnChangesOnly,
  submitError,
  submitErrorAction,
  isEdit,
  timezone,
}: Props) {
  const cronDescription = activeCron ? describeLocal(activeCron) : 'Not configured';
  const userTimezone = timezone || (typeof Intl !== 'undefined'
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : 'UTC');

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
      {/* ── Left / Notifications & Delivery Card ──────────────────────── */}
      <div className="flex-1 w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
            <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wider font-mono">
              Final Verification
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
            {isEdit ? 'Save Changes to Schedule' : 'Review & Activate Schedule'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 mb-0 leading-relaxed">
            Configure automated report delivery, verify scanner configuration, and launch recurring routine.
          </p>
        </div>

        {/* ── Email Notifications ───────────────────────────────────── */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Bell size={14} className="text-indigo-500" />
            <span>Email Alert Triggers</span>
          </label>

          <div className="space-y-2.5">
            {[
              {
                id: 'notify-complete',
                label: 'On Scan Completion',
                desc: 'Send comprehensive findings report when each scheduled scan finishes successfully.',
                value: notifyComplete,
                onChange: setNotifyComplete,
              },
              {
                id: 'notify-fail',
                label: 'On Execution Failure',
                desc: 'Alert administrator immediately if a scan encounters an error or timeouts.',
                value: notifyFail,
                onChange: setNotifyFail,
              },
            ].map((row) => (
              <label
                key={row.id}
                htmlFor={row.id}
                className={cn(
                  'flex items-start justify-between gap-4 p-4 rounded-xl border transition-all cursor-pointer select-none',
                  row.value
                    ? 'border-indigo-500/40 bg-indigo-500/5'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block">
                    {row.label}
                  </span>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-normal">
                    {row.desc}
                  </p>
                </div>

                <input
                  id={row.id}
                  type="checkbox"
                  checked={row.value}
                  onChange={(e) => row.onChange(e.target.checked)}
                  className="size-4 rounded border-[var(--border-strong)] text-indigo-600 focus:ring-indigo-500 shrink-0 mt-0.5 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* ── Recipient Emails ──────────────────────────────────────── */}
        {setRecipientEmails && (
          <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
            <label
              htmlFor="recipient-emails"
              className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <Mail size={14} className="text-indigo-500" />
              <span>Report Delivery Emails</span>
              <span className="text-[var(--text-muted)] font-normal">(optional)</span>
            </label>
            <input
              id="recipient-emails"
              type="text"
              value={recipientEmails || ''}
              onChange={(e) => setRecipientEmails(e.target.value)}
              placeholder="e.g. security-team@company.com, alerts@company.com"
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] font-mono text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all shadow-2xs"
            />
            <p className="text-[11px] text-[var(--text-muted)] m-0">
              Comma-separated email addresses to receive notification reports when scans complete.
            </p>
          </div>
        )}

        {/* ── Smart Monitoring & Alert Controls ──────────────────────── */}
        <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
          <div>
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 mb-1">
              <ShieldAlert size={14} className="text-rose-500" />
              <span>Smart Monitoring &amp; Alert Controls</span>
            </label>
            <p className="text-xs text-[var(--text-muted)] m-0">
              Enterprise triage rules: prioritize dangerous exposures and prevent routine alert fatigue.
            </p>
          </div>

          <div className="space-y-2.5">
            {/* Critical Ports Immediate Alert */}
            {setAlertOnCriticalPorts && (
              <label
                htmlFor="alert-critical-ports"
                className={cn(
                  'flex items-start justify-between gap-4 p-4 rounded-xl border transition-all cursor-pointer select-none',
                  alertOnCriticalPorts
                    ? 'border-rose-500/40 bg-rose-500/5'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block">
                      Critical Port Exposure Escalation
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                      Zero-Tolerance
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-normal">
                    Triggers immediate high-priority alerts whenever dangerous perimeter services (SSH 22, RDP 3389, SMB 445, Redis 6379, MySQL 3306, MongoDB 27017, Docker API 2375, K8s) are found exposed, overriding routine filters.
                  </p>
                </div>
                <input
                  id="alert-critical-ports"
                  type="checkbox"
                  checked={alertOnCriticalPorts}
                  onChange={(e) => setAlertOnCriticalPorts(e.target.checked)}
                  className="size-4 rounded border-[var(--border-strong)] text-rose-600 focus:ring-rose-500 shrink-0 mt-0.5 cursor-pointer"
                />
              </label>
            )}

            {/* Minimum Severity Filter */}
            {setMinAlertSeverity && (
              <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Filter size={14} className="text-indigo-500" />
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      Minimum Finding Severity Filter
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    Notification threshold
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0">
                  Only notify when discovered vulnerabilities meet or exceed this risk level (critical port exposures always alert).
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
                  {[
                    { key: 'all', label: 'All Findings', badge: 'Normal' },
                    { key: 'low', label: 'Low & Above', badge: 'Low+' },
                    { key: 'medium', label: 'Medium+', badge: 'Med+' },
                    { key: 'high', label: 'High & Above', badge: 'High+' },
                    { key: 'critical', label: 'Critical Only', badge: 'Crit' },
                  ].map((lvl) => (
                    <button
                      key={lvl.key}
                      type="button"
                      onClick={() => setMinAlertSeverity(lvl.key === 'all' ? null : lvl.key)}
                      className={cn(
                        'px-2.5 py-2 rounded-lg text-xs font-semibold transition border text-center cursor-pointer',
                        (minAlertSeverity === lvl.key || (!minAlertSeverity && lvl.key === 'all'))
                          ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500 font-bold shadow-2xs'
                          : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      )}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Noise Reduction - Clean Scan Suppression */}
            {setSuppressCleanScans && (
              <label
                htmlFor="suppress-clean-scans"
                className={cn(
                  'flex items-start justify-between gap-4 p-4 rounded-xl border transition-all cursor-pointer select-none',
                  suppressCleanScans
                    ? 'border-indigo-500/40 bg-indigo-500/5'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <VolumeX size={14} className="text-indigo-400" />
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block">
                      Mute Routine Clean Scans (Zero Findings &amp; No Open Critical Ports)
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-normal">
                    Eliminates inbox clutter during continuous monitoring by suppressing routine success emails when everything is clean.
                  </p>
                </div>
                <input
                  id="suppress-clean-scans"
                  type="checkbox"
                  checked={suppressCleanScans}
                  onChange={(e) => setSuppressCleanScans(e.target.checked)}
                  className="size-4 rounded border-[var(--border-strong)] text-indigo-600 focus:ring-indigo-500 shrink-0 mt-0.5 cursor-pointer"
                />
              </label>
            )}

            {/* PDF Report Deliverable */}
            {setAttachPdfReport && (
              <label
                htmlFor="attach-pdf-report"
                className={cn(
                  'flex items-start justify-between gap-4 p-4 rounded-xl border transition-all cursor-pointer select-none',
                  attachPdfReport
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <FileText size={14} className="text-emerald-500" />
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block">
                      Attach Sealed PDF Deliverable Report
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                      Audit-Ready
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-normal">
                    Attaches the tamper-evident PDF assessment report (<code className="font-mono text-[11px]">pentoolkit-report-*.pdf</code>) directly to the completion notification email.
                  </p>
                </div>
                <input
                  id="attach-pdf-report"
                  type="checkbox"
                  checked={attachPdfReport}
                  onChange={(e) => setAttachPdfReport(e.target.checked)}
                  className="size-4 rounded border-[var(--border-strong)] text-emerald-600 focus:ring-emerald-500 shrink-0 mt-0.5 cursor-pointer"
                />
              </label>
            )}

            {/* Drift Gating - Alert on Changes Only */}
            {setAlertOnChangesOnly && (
              <label
                htmlFor="alert-on-changes-only"
                className={cn(
                  'flex items-start justify-between gap-4 p-4 rounded-xl border transition-all cursor-pointer select-none',
                  alertOnChangesOnly
                    ? 'border-violet-500/40 bg-violet-500/5'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <GitCompare size={14} className="text-violet-500" />
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block">
                      Alert on Changes Only (Attack Surface Drift Detection)
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-violet-500/10 text-violet-500 border border-violet-500/20">
                      Noise Free
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] m-0 leading-normal">
                    Compares each run against the target&apos;s baseline. Suppresses routine emails when findings and open ports are unchanged. Alerts immediately when new ports open, new vulnerabilities appear, or issues are resolved.
                  </p>
                </div>
                <input
                  id="alert-on-changes-only"
                  type="checkbox"
                  checked={alertOnChangesOnly}
                  onChange={(e) => setAlertOnChangesOnly(e.target.checked)}
                  className="size-4 rounded border-[var(--border-strong)] text-violet-600 focus:ring-violet-500 shrink-0 mt-0.5 cursor-pointer"
                />
              </label>
            )}
          </div>
        </div>

        {/* ── Error Banner ──────────────────────────────────────────── */}
        {submitError && (
          <ErrorRetryBanner
            error={submitError}
            compact
            showRequestId={false}
            actions={
              submitErrorAction ? (
                <Link
                  href={submitErrorAction.href}
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-bold no-underline"
                >
                  {submitErrorAction.label}
                </Link>
              ) : null
            }
          />
        )}
      </div>

      {/* ── Right / Configuration Summary Card ────────────────────────── */}
      <div className="w-full lg:w-96 shrink-0 space-y-4">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span>Schedule Configuration Summary</span>
          </div>

          <div className="space-y-4">
            {/* Target */}
            <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider flex items-center gap-1.5">
                  <Target size={12} className="text-indigo-500" />
                  Target Scope
                </span>
                <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  Allowance: ≤ 2 Unverified
                </span>
              </div>
              <span className="font-mono text-sm font-bold text-[var(--text-primary)] block truncate">
                {targetMode === 'bulk'
                  ? `${targetCount ?? 0} Bulk Targets Registered`
                  : targetMode === 'group'
                  ? `Target Group: ${targetGroupName || 'Group Scope'}`
                  : target || 'No target specified'}
              </span>
            </div>

            {/* Recurrence Cadence */}
            <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-1">
              <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block flex items-center gap-1.5">
                <Clock size={12} className="text-indigo-500" />
                Recurrence Cadence
              </span>
              <span className="text-sm font-bold text-[var(--text-primary)] block">
                {cronDescription}
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)] block">
                Cron: <strong className="text-[var(--text-secondary)]">{activeCron || '—'}</strong>
              </span>
            </div>

            {/* Pipeline Modules */}
            <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-2">
              <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block flex items-center gap-1.5">
                <Wrench size={12} className="text-indigo-500" />
                Active Pipeline ({selectedTools.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedTools.map((id) => (
                  <span
                    key={id}
                    className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[var(--bg-card)] border border-[var(--border-default)] text-indigo-400"
                  >
                    {getToolDisplayName(id)}
                  </span>
                ))}
              </div>
            </div>

            {/* Smart Alerting Summary */}
            <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-2">
              <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block flex items-center gap-1.5">
                <ShieldAlert size={12} className="text-rose-500" />
                Alerting &amp; Deliverables
              </span>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-[var(--text-muted)]">Critical Ports:</span>
                  <span className={cn('font-mono font-bold text-[11px]', alertOnCriticalPorts ? 'text-rose-500' : 'text-[var(--text-muted)]')}>
                    {alertOnCriticalPorts ? 'Immediate Alert' : 'Standard'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--text-muted)]">Min Severity:</span>
                  <span className="font-mono font-bold text-[11px] text-[var(--text-primary)] uppercase">
                    {minAlertSeverity || 'All'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--text-muted)]">Clean Scans:</span>
                  <span className={cn('font-mono font-bold text-[11px]', suppressCleanScans ? 'text-indigo-400' : 'text-[var(--text-primary)]')}>
                    {suppressCleanScans ? 'Muted' : 'Normal'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--text-muted)]">PDF Report:</span>
                  <span className={cn('font-mono font-bold text-[11px]', attachPdfReport ? 'text-emerald-500' : 'text-[var(--text-muted)]')}>
                    {attachPdfReport ? 'Attached (.pdf)' : 'Disabled'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[var(--text-muted)]">Drift Gating:</span>
                  <span className={cn('font-mono font-bold text-[11px]', alertOnChangesOnly ? 'text-violet-500' : 'text-[var(--text-muted)]')}>
                    {alertOnChangesOnly ? 'Changes Only' : 'Every Run'}
                  </span>
                </div>
              </div>
            </div>

            {/* Label */}
            {label && (
              <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-1">
                <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block">
                  Schedule Title
                </span>
                <span className="text-xs font-bold text-[var(--text-primary)] block truncate">
                  {label}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
