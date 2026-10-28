'use client';

import React from 'react';
import Link from 'next/link';
import { Target, Clock, Wrench, Bell, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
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
            <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-1">
              <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block flex items-center gap-1.5">
                <Target size={12} className="text-indigo-500" />
                Target Scope
              </span>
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
