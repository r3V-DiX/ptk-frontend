'use client';

import React, { useState } from 'react';
import {
  Mail,
  ShieldAlert,
  VolumeX,
  Filter,
  FileText,
  GitCompare,
  Pencil,
  X,
} from 'lucide-react';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';
import { cn } from '@/lib/cn';
import { AlertPoliciesEditPanel } from './AlertPoliciesEditPanel';

interface ScheduledScanAlertPoliciesCardProps {
  scan: ScheduledScan;
  recipientEmails: string[];
  onUpdateSuccess?: (updatedScan: ScheduledScan) => void;
}

export function ScheduledScanAlertPoliciesCard({
  scan,
  recipientEmails,
  onUpdateSuccess,
}: ScheduledScanAlertPoliciesCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
      {/* ── Card Header with Quick-Edit Button ── */}
      <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
            <Mail size={15} />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 truncate">
              {isEditing ? 'Configure Alert & Delivery Rules' : 'Report Delivery & Alerts'}
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5 truncate">
              {isEditing
                ? 'Tune smart alerting thresholds, drift gating & deliverables'
                : 'Automated notifications dispatched upon completion'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsEditing(!isEditing)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs shrink-0"
        >
          {isEditing ? (
            <>
              <X size={12} />
              <span>Cancel</span>
            </>
          ) : (
            <>
              <Pencil size={12} />
              <span>Edit Rules</span>
            </>
          )}
        </button>
      </div>

      {/* ── Conditional Body: Interactive Edit Panel vs Read-Only Telemetry ── */}
      {isEditing ? (
        <AlertPoliciesEditPanel
          scan={scan}
          recipientEmails={recipientEmails}
          onCancel={() => setIsEditing(false)}
          onSaveSuccess={(updated) => {
            setIsEditing(false);
            onUpdateSuccess?.(updated);
          }}
        />
      ) : (
        <div className="p-4 sm:p-4.5 space-y-2.5">
          {/* Completion Reports */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-primary)] font-medium">Completion Reports</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.notify_on_complete
                    ? 'bg-emerald-600/80 dark:bg-emerald-400/80'
                    : 'bg-[var(--text-muted)] opacity-50'
                )}
              />
              <span className={scan.notify_on_complete ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}>
                {scan.notify_on_complete ? 'Enabled' : 'Disabled'}
              </span>
            </span>
          </div>

          {/* Failure & Error Alerts */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-primary)] font-medium">Failure &amp; Error Alerts</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.notify_on_failure
                    ? 'bg-emerald-600/80 dark:bg-emerald-400/80'
                    : 'bg-[var(--text-muted)] opacity-50'
                )}
              />
              <span className={scan.notify_on_failure ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}>
                {scan.notify_on_failure ? 'Enabled' : 'Disabled'}
              </span>
            </span>
          </div>

          {/* Critical Port Alerts */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <ShieldAlert size={14} className="text-rose-500 shrink-0" />
              <span className="text-[var(--text-primary)] font-medium">Critical Port Exposure Alerts</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.alert_on_critical_ports !== false
                    ? 'bg-rose-500 shadow-xs shadow-rose-500/50'
                    : 'bg-[var(--text-muted)] opacity-50'
                )}
              />
              <span className={scan.alert_on_critical_ports !== false ? 'text-rose-500 font-semibold' : 'text-[var(--text-muted)]'}>
                {scan.alert_on_critical_ports !== false ? 'Immediate Escalation' : 'Standard'}
              </span>
            </span>
          </div>

          {/* Min Finding Severity */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <Filter size={14} className="text-indigo-500 shrink-0" />
              <span className="text-[var(--text-primary)] font-medium">Severity Gate</span>
            </div>
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)] uppercase">
              {scan.min_alert_severity ? `${scan.min_alert_severity}+` : 'All Severities'}
            </span>
          </div>

          {/* Clean Scan Suppression */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <VolumeX size={14} className="text-indigo-400 shrink-0" />
              <span className="text-[var(--text-primary)] font-medium">Clean Scan Noise Filter</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.suppress_clean_scans
                    ? 'bg-indigo-500'
                    : 'bg-[var(--text-muted)] opacity-50'
                )}
              />
              <span className={scan.suppress_clean_scans ? 'text-indigo-400 font-semibold' : 'text-[var(--text-muted)]'}>
                {scan.suppress_clean_scans ? 'Muted (Zero Findings)' : 'Normal Delivery'}
              </span>
            </span>
          </div>

          {/* PDF Deliverable Attachment */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <FileText size={14} className="text-emerald-500 shrink-0" />
              <span className="text-[var(--text-primary)] font-medium">PDF Deliverable</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.attach_pdf_report !== false
                    ? 'bg-emerald-500 shadow-xs shadow-emerald-500/50'
                    : 'bg-[var(--text-muted)] opacity-50'
                )}
              />
              <span className={scan.attach_pdf_report !== false ? 'text-emerald-500 font-semibold' : 'text-[var(--text-muted)]'}>
                {scan.attach_pdf_report !== false ? 'Attached (.pdf)' : 'Disabled'}
              </span>
            </span>
          </div>

          {/* Drift Gating */}
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <GitCompare size={14} className="text-violet-500 shrink-0" />
              <span className="text-[var(--text-primary)] font-medium">Drift Gating</span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.alert_on_changes_only
                    ? 'bg-violet-500 shadow-xs shadow-violet-500/50'
                    : 'bg-[var(--text-muted)] opacity-50'
                )}
              />
              <span className={scan.alert_on_changes_only ? 'text-violet-500 font-semibold' : 'text-[var(--text-muted)]'}>
                {scan.alert_on_changes_only ? 'Changes Only (Drift)' : 'Every Execution'}
              </span>
            </span>
          </div>

          {/* Recipient Emails */}
          <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)] block">
              Report Recipients
            </span>
            {recipientEmails.length > 0 ? (
              <div className="space-y-1.5 pt-0.5">
                {recipientEmails.map((email) => (
                  <div
                    key={email}
                    className="px-2.5 py-1.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-xs font-mono font-medium text-[var(--text-primary)] flex items-center gap-2 truncate shadow-2xs"
                  >
                    <Mail size={12} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <span className="truncate">{email}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 pt-0.5 text-xs font-mono font-medium text-[var(--text-primary)]">
                <Mail size={13} className="text-indigo-500 dark:text-indigo-400 shrink-0" />
                <span>Account Owner Email (Default)</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
