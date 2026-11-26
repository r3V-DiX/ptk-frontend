'use client';

import React, { useState, useMemo } from 'react';
import {
  Mail,
  ShieldAlert,
  VolumeX,
  Filter,
  FileText,
  GitCompare,
  Check,
  X,
  Plus,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import type { ScheduledScanV2 as ScheduledScan, UpdateScheduledScanPayload } from '@/features/scheduled-scans/types';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import { extractApiError } from '@/lib/utils/api-error';
import { cn } from '@/lib/cn';

interface AlertPoliciesEditPanelProps {
  scan: ScheduledScan;
  recipientEmails: string[];
  onCancel: () => void;
  onSaveSuccess: (updatedScan: ScheduledScan) => void;
}

type SeverityOption = 'all' | 'low' | 'medium' | 'high' | 'critical';

export function AlertPoliciesEditPanel({
  scan,
  recipientEmails,
  onCancel,
  onSaveSuccess,
}: AlertPoliciesEditPanelProps) {
  // Form State
  const [notifyOnComplete, setNotifyOnComplete] = useState<boolean>(scan.notify_on_complete);
  const [notifyOnFailure, setNotifyOnFailure] = useState<boolean>(scan.notify_on_failure);
  const [alertOnCriticalPorts, setAlertOnCriticalPorts] = useState<boolean>(scan.alert_on_critical_ports !== false);
  const [minAlertSeverity, setMinAlertSeverity] = useState<SeverityOption>(
    (scan.min_alert_severity as SeverityOption) || 'all'
  );
  const [suppressCleanScans, setSuppressCleanScans] = useState<boolean>(Boolean(scan.suppress_clean_scans));
  const [attachPdfReport, setAttachPdfReport] = useState<boolean>(scan.attach_pdf_report !== false);
  const [alertOnChangesOnly, setAlertOnChangesOnly] = useState<boolean>(Boolean(scan.alert_on_changes_only));

  // Email state
  const [recipients, setRecipients] = useState<string[]>(recipientEmails);
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);

  // Saving / API state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Detect dirty state
  const isDirty = useMemo(() => {
    if (notifyOnComplete !== scan.notify_on_complete) return true;
    if (notifyOnFailure !== scan.notify_on_failure) return true;
    if (alertOnCriticalPorts !== (scan.alert_on_critical_ports !== false)) return true;
    if (minAlertSeverity !== ((scan.min_alert_severity as SeverityOption) || 'all')) return true;
    if (suppressCleanScans !== Boolean(scan.suppress_clean_scans)) return true;
    if (attachPdfReport !== (scan.attach_pdf_report !== false)) return true;
    if (alertOnChangesOnly !== Boolean(scan.alert_on_changes_only)) return true;
    if (JSON.stringify(recipients) !== JSON.stringify(recipientEmails)) return true;
    return false;
  }, [
    notifyOnComplete,
    notifyOnFailure,
    alertOnCriticalPorts,
    minAlertSeverity,
    suppressCleanScans,
    attachPdfReport,
    alertOnChangesOnly,
    recipients,
    scan,
    recipientEmails,
  ]);

  const handleAddEmail = () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (recipients.includes(trimmed)) {
      setEmailError('Email already in list.');
      return;
    }
    if (recipients.length >= 10) {
      setEmailError('Maximum 10 recipient emails permitted.');
      return;
    }
    setRecipients([...recipients, trimmed]);
    setEmailInput('');
    setEmailError(null);
  };

  const handleRemoveEmail = (target: string) => {
    setRecipients(recipients.filter((e) => e !== target));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddEmail();
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);

    const payload: UpdateScheduledScanPayload = {
      notify_on_complete: notifyOnComplete,
      notify_on_failure: notifyOnFailure,
      alert_on_critical_ports: alertOnCriticalPorts,
      min_alert_severity: minAlertSeverity === 'all' ? null : minAlertSeverity,
      suppress_clean_scans: suppressCleanScans,
      attach_pdf_report: attachPdfReport,
      alert_on_changes_only: alertOnChangesOnly,
      recipient_emails: recipients,
    };

    try {
      const updated = await scheduledScansAPI.update(scan.id, payload);
      onSaveSuccess(updated);
    } catch (err: unknown) {
      const msg = extractApiError(err, 'Failed to update alert policies.');
      setSaveError(msg);
      setSaving(false);
    }
  };

  const severityOptions: { value: SeverityOption; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'low', label: 'Low+' },
    { value: 'medium', label: 'Med+' },
    { value: 'high', label: 'High+' },
    { value: 'critical', label: 'Crit' },
  ];

  return (
    <div className="p-4 sm:p-5 space-y-4">
      {/* ── Section 1: Notification Triggers ── */}
      <div className="space-y-2">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
          Dispatch Triggers
        </span>

        {/* Completion Reports Toggle */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
          <div>
            <div className="text-[var(--text-primary)] font-medium">Completion Reports</div>
            <div className="text-[11px] text-[var(--text-muted)]">Dispatch email when a scan cycle completes</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notifyOnComplete}
            onClick={() => setNotifyOnComplete(!notifyOnComplete)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              notifyOnComplete ? 'bg-indigo-600' : 'bg-[var(--border-default)]'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                notifyOnComplete ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        </div>

        {/* Failure & Error Alerts Toggle */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
          <div>
            <div className="text-[var(--text-primary)] font-medium">Failure &amp; Error Alerts</div>
            <div className="text-[11px] text-[var(--text-muted)]">Alert immediately if an execution encounters errors</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notifyOnFailure}
            onClick={() => setNotifyOnFailure(!notifyOnFailure)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              notifyOnFailure ? 'bg-indigo-600' : 'bg-[var(--border-default)]'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                notifyOnFailure ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        </div>
      </div>

      {/* ── Section 2: Smart Alert Engine ── */}
      <div className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
          Smart Alert Engine
        </span>

        {/* Critical Port Escalation Toggle */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
          <div className="pr-2">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <ShieldAlert size={14} className="text-rose-500 shrink-0" />
              <span>Critical Port Escalation</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Immediate alert on SSH (22), RDP (3389), Redis (6379), SMB (445), K8s
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={alertOnCriticalPorts}
            onClick={() => setAlertOnCriticalPorts(!alertOnCriticalPorts)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              alertOnCriticalPorts ? 'bg-rose-500' : 'bg-[var(--border-default)]'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                alertOnCriticalPorts ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        </div>

        {/* Severity Gate Segmented Selector */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <Filter size={14} className="text-indigo-500 shrink-0" />
              <span>Minimum Finding Severity Gate</span>
            </div>
            <span className="font-mono text-xs font-bold text-indigo-400 uppercase">
              {minAlertSeverity === 'all' ? 'All' : `${minAlertSeverity}+`}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1 pt-0.5">
            {severityOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMinAlertSeverity(opt.value)}
                className={cn(
                  'h-7 px-1.5 rounded-md text-[11px] font-mono font-medium border transition cursor-pointer flex items-center justify-center',
                  minAlertSeverity === opt.value
                    ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 font-bold shadow-2xs'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Scan Noise Filter Toggle */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
          <div className="pr-2">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <VolumeX size={14} className="text-indigo-400 shrink-0" />
              <span>Clean Scan Noise Filter</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Mute notification delivery when scan finds zero vulnerabilities
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={suppressCleanScans}
            onClick={() => setSuppressCleanScans(!suppressCleanScans)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              suppressCleanScans ? 'bg-indigo-600' : 'bg-[var(--border-default)]'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                suppressCleanScans ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        </div>
      </div>

      {/* ── Section 3: Delivery & Drift Gating ── */}
      <div className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-muted)] block">
          Delivery &amp; Drift Detection
        </span>

        {/* PDF Deliverable Toggle */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
          <div className="pr-2">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <FileText size={14} className="text-emerald-500 shrink-0" />
              <span>PDF Deliverable Attachment</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Attach sealed pentoolkit-report-.pdf directly to email
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={attachPdfReport}
            onClick={() => setAttachPdfReport(!attachPdfReport)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              attachPdfReport ? 'bg-emerald-500' : 'bg-[var(--border-default)]'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                attachPdfReport ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        </div>

        {/* Drift Gating Toggle */}
        <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-between text-xs">
          <div className="pr-2">
            <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
              <GitCompare size={14} className="text-violet-500 shrink-0" />
              <span>Alert on Changes Only (Drift Detection)</span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Suppress alert if open ports and findings match the previous baseline
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={alertOnChangesOnly}
            onClick={() => setAlertOnChangesOnly(!alertOnChangesOnly)}
            className={cn(
              'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none',
              alertOnChangesOnly ? 'bg-violet-500' : 'bg-[var(--border-default)]'
            )}
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
                alertOnChangesOnly ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </button>
        </div>
      </div>

      {/* ── Section 4: Report Recipients ── */}
      <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Report Recipients ({recipients.length}/10)
          </span>
          {recipients.length === 0 && (
            <span className="text-[11px] text-[var(--text-muted)]">Default: Account owner</span>
          )}
        </div>

        {/* Existing recipients chips */}
        {recipients.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {recipients.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-xs font-mono text-[var(--text-primary)] shadow-2xs"
              >
                <Mail size={11} className="text-indigo-400 shrink-0" />
                <span>{email}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveEmail(email)}
                  className="size-4 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-red-400 transition flex items-center justify-center cursor-pointer"
                  title="Remove recipient"
                >
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Add Email input */}
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => {
                setEmailInput(e.target.value);
                setEmailError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Add recipient email..."
              className="flex-1 h-8 px-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={handleAddEmail}
              disabled={!emailInput.trim()}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer disabled:opacity-40"
            >
              <Plus size={12} />
              <span>Add</span>
            </button>
          </div>
          {emailError && (
            <p className="text-[11px] text-red-400 m-0">{emailError}</p>
          )}
        </div>
      </div>

      {/* ── Save Error Banner ── */}
      {saveError && (
        <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-xs flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      {/* ── Action Footer ── */}
      <div className="pt-2 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="h-8 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition cursor-pointer disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !isDirty}
          className={cn(
            'inline-flex items-center gap-1.5 h-8 px-4 rounded-lg text-xs font-semibold transition shadow-xs',
            saving || !isDirty
              ? 'bg-indigo-600/40 text-white/50 cursor-not-allowed shadow-none'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
          )}
        >
          {saving ? (
            <>
              <Loader2 size={12} className="animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <Check size={12} />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
