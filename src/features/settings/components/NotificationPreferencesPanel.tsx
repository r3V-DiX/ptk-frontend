'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bell,
  ShieldAlert,
  GitCompare,
  FileText,
  Mail,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  SlidersHorizontal,
  Flame,
  VolumeX,
  Layers,
  Globe,
  Loader2,
} from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { useToast } from '@/contexts/toast-context';
import { cn } from '@/lib/cn';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import {
  type NotificationPrefs,
  type PrefsResponse,
  SEVERITY_OPTIONS,
  Toggle,
} from './SettingsUiPrimitives';

interface Props {
  initialPrefs?: NotificationPrefs | null;
  onPreferencesChange?: (prefs: NotificationPrefs) => void;
  className?: string;
}

export function NotificationPreferencesPanel({
  initialPrefs,
  onPreferencesChange,
  className,
}: Props) {
  const { success, error: toastError } = useToast();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(initialPrefs ?? null);
  const [loading, setLoading] = useState(!initialPrefs);
  const [saving, setSaving] = useState(false);
  const [recipientInput, setRecipientInput] = useState('');
  const [recipientsDirty, setRecipientsDirty] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch preferences if not passed as props
  useEffect(() => {
    if (initialPrefs) {
      setPrefs(initialPrefs);
      setRecipientInput(initialPrefs.recipient_emails || '');
      setLoading(false);
      return;
    }

    let isMounted = true;
    ptkClient
      .get<PrefsResponse>(API.PREFERENCES_V2.GET)
      .then((r) => {
        if (!isMounted) return;
        const fetched = r.data.notifications;
        setPrefs(fetched);
        setRecipientInput(fetched.recipient_emails || '');
      })
      .catch(() => {
        if (isMounted) toastError('Failed to load notification preferences');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [initialPrefs, toastError]);

  // Persist preference update to backend
  const persistPrefs = useCallback(
    async (updated: NotificationPrefs) => {
      setSaving(true);
      setPrefs(updated);
      onPreferencesChange?.(updated);
      try {
        await ptkClient.patch(API.PREFERENCES_V2.UPDATE, { notifications: updated });
        success('Preferences saved');
      } catch {
        toastError('Failed to save notification preferences');
      } finally {
        setSaving(false);
      }
    },
    [onPreferencesChange, success, toastError]
  );

  const handleToggle = (key: keyof Omit<NotificationPrefs, 'min_severity' | 'recipient_emails'>, val: boolean) => {
    if (!prefs) return;
    const updated: NotificationPrefs = { ...prefs, [key]: val };
    persistPrefs(updated);
  };

  const handleSeverityChange = (val: NotificationPrefs['min_severity']) => {
    if (!prefs) return;
    const updated: NotificationPrefs = { ...prefs, min_severity: val };
    persistPrefs(updated);
  };

  const handleRecipientsBlur = () => {
    if (!prefs || !recipientsDirty) return;
    const cleanRecipients = recipientInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');

    setRecipientInput(cleanRecipients);
    setRecipientsDirty(false);
    const updated: NotificationPrefs = { ...prefs, recipient_emails: cleanRecipients };
    persistPrefs(updated);
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await ptkClient.delete(API.PREFERENCES_V2.RESET);
      const res = await ptkClient.get<PrefsResponse>(API.PREFERENCES_V2.GET);
      const resetNotifs = res.data.notifications;
      setPrefs(resetNotifs);
      setRecipientInput(resetNotifs.recipient_emails || '');
      setRecipientsDirty(false);
      onPreferencesChange?.(resetNotifs);
      success('Notification preferences reset to defaults');
    } catch {
      toastError('Failed to reset notification preferences');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SkeletonContainer label="Loading notification preferences" className="space-y-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <Skeleton width={36} height={36} radius={8} />
              <div className="space-y-1.5 flex-1">
                <Skeleton width={200} height={16} />
                <Skeleton width={280} height={12} />
              </div>
            </div>
            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <Skeleton width="100%" height={48} radius={10} />
              <Skeleton width="100%" height={48} radius={10} />
            </div>
          </div>
        ))}
      </SkeletonContainer>
    );
  }

  return (
    <div className={cn('w-full space-y-6', className)}>
      {/* ── Top Header & Actions ───────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-500/20">
            <Bell size={18} strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                Security Alert &amp; Notification Preferences
              </h2>
              {saving ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 animate-pulse">
                  <Loader2 size={10} className="animate-spin" /> Saving…
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 size={10} /> Active
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 leading-relaxed">
              Global notification routing, smart noise suppression, and delta drift gates for automated &amp; manual security scans.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-40"
          >
            <RotateCcw size={12} />
            <span>Reset to Defaults</span>
          </button>
        </div>
      </div>

      {/* ── Card 1: Core Scan Lifecycle Event Triggers ─────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Layers size={16} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                Scan Lifecycle Event Triggers
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                Choose which scan outcomes dispatch email and in-app notifications.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Manual Scans */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Globe size={13} className="text-indigo-400" />
                <span>Manual Dashboard Scans</span>
              </span>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                On-Demand
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                <div className="min-w-0 pr-3">
                  <span className="text-xs font-semibold text-[var(--text-primary)] block">On Completion</span>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Summary when manual audit succeeds</span>
                </div>
                <Toggle
                  checked={prefs?.manual_complete ?? true}
                  onChange={(v) => handleToggle('manual_complete', v)}
                  disabled={saving}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                <div className="min-w-0 pr-3">
                  <span className="text-xs font-semibold text-[var(--text-primary)] block">On Execution Failure</span>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Alert when manual audit fails</span>
                </div>
                <Toggle
                  checked={prefs?.manual_failed ?? true}
                  onChange={(v) => handleToggle('manual_failed', v)}
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          {/* Scheduled Scans */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Bell size={13} className="text-indigo-400" />
                <span>Scheduled Perimeter Scans</span>
              </span>
              <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                Recurring Cron
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                <div className="min-w-0 pr-3">
                  <span className="text-xs font-semibold text-[var(--text-primary)] block">On Completion</span>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Digest when scheduled routine runs</span>
                </div>
                <Toggle
                  checked={prefs?.scheduled_complete ?? true}
                  onChange={(v) => handleToggle('scheduled_complete', v)}
                  disabled={saving}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]">
                <div className="min-w-0 pr-3">
                  <span className="text-xs font-semibold text-[var(--text-primary)] block">On Execution Failure</span>
                  <span className="text-[11px] text-[var(--text-muted)] block truncate">Alert on timeouts or runner errors</span>
                </div>
                <Toggle
                  checked={prefs?.scheduled_failed ?? true}
                  onChange={(v) => handleToggle('scheduled_failed', v)}
                  disabled={saving}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Card 2: Smart Signal-to-Noise & Noise Suppression ───────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center shrink-0">
              <GitCompare size={16} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                Signal-to-Noise &amp; Attack Surface Drift Gating
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                Eliminate alert fatigue by muting zero-change scans and setting severity thresholds.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Severity Threshold */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <SlidersHorizontal size={13} className="text-violet-400" />
                <span>Minimum Finding Severity Threshold</span>
              </label>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Only alert if findings meet or exceed this tier
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SEVERITY_OPTIONS.map((opt) => {
                const active = (prefs?.min_severity ?? null) === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => handleSeverityChange(opt.value)}
                    className={cn(
                      'flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer select-none',
                      active
                        ? 'bg-violet-500/15 border-violet-500/40 text-violet-300 shadow-xs ring-1 ring-violet-500/20'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    <span
                      className="size-2 rounded-full shrink-0"
                      style={{ backgroundColor: opt.color }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
            {/* Suppress Clean Scans */}
            <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <div className="space-y-1 pr-2">
                <div className="flex items-center gap-2">
                  <VolumeX size={14} className="text-cyan-400" />
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Suppress Routine Clean Scans
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    Noise Free
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                  Silences email delivery when a scan completes with zero vulnerabilities and no new open ports discovered. Keeps your inbox clean and reserved strictly for actionable security events.
                </p>
              </div>
              <Toggle
                checked={prefs?.suppress_clean_scans ?? false}
                onChange={(v) => handleToggle('suppress_clean_scans', v)}
                disabled={saving}
              />
            </div>

            {/* Alert on Changes Only / Drift Gating */}
            <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
              <div className="space-y-1 pr-2">
                <div className="flex items-center gap-2">
                  <GitCompare size={14} className="text-violet-400" />
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Alert on Changes Only (Attack Surface Drift Detection)
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-violet-500/10 text-violet-400 border border-violet-500/20">
                    Baseline Guard
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                  Compares current scan results against the target&apos;s baseline inventory. Only dispatches alerts when delta state changes occur (new ports opened, new CVEs emerged, or existing findings resolved).
                </p>
              </div>
              <Toggle
                checked={prefs?.alert_on_changes_only ?? false}
                onChange={(v) => handleToggle('alert_on_changes_only', v)}
                disabled={saving}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Card 3: Critical Port Exposure Alerts ─────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert size={16} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                High-Risk Critical Exposure Alerts
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                Immediate high-priority alert triggers for dangerous internet-facing assets.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-rose-500/20 bg-rose-500/5">
            <div className="space-y-1 pr-2">
              <div className="flex items-center gap-2">
                <Flame size={14} className="text-rose-400" />
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  Alert on Critical Port Exposure
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                  Immediate Alert
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                Dispatches an immediate high-priority warning whenever high-risk administrative or database ports are detected publicly accessible (RDP 3389, SSH 22, Telnet 23, MySQL 3306, Postgres 5432, Redis 6379, MongoDB 27017, Elasticsearch 9200).
              </p>
            </div>
            <Toggle
              checked={prefs?.alert_on_critical_ports ?? true}
              onChange={(v) => handleToggle('alert_on_critical_ports', v)}
              disabled={saving}
            />
          </div>
        </div>
      </div>

      {/* ── Card 4: Report Deliverables & Dispatch Routing ─────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-3">
            <span className="size-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <FileText size={16} />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                Report Deliverables &amp; Dispatch Routing
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                Sealed executive PDF deliverable generation and notification distribution channels.
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Attach Sealed PDF */}
          <div className="flex items-start justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
            <div className="space-y-1 pr-2">
              <div className="flex items-center gap-2">
                <FileText size={14} className="text-emerald-400" />
                <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  Attach Sealed PDF Deliverable Report
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Audit-Ready
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                Automatically attaches the tamper-evident sealed PDF assessment deliverable report (<code className="font-mono text-[11px]">pentoolkit-report-*.pdf</code>) directly to scan completion notification emails.
              </p>
            </div>
            <Toggle
              checked={prefs?.attach_pdf_report ?? true}
              onChange={(v) => handleToggle('attach_pdf_report', v)}
              disabled={saving}
            />
          </div>

          {/* Default Recipient Dispatch Routing */}
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="default-recipient-emails"
                className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <Mail size={13} className="text-emerald-400" />
                <span>Default Notification Recipients</span>
              </label>
              {recipientsDirty && (
                <span className="text-[10px] font-mono text-amber-400 font-semibold">
                  Press enter or blur field to save
                </span>
              )}
            </div>
            <input
              id="default-recipient-emails"
              type="text"
              value={recipientInput}
              onChange={(e) => {
                setRecipientInput(e.target.value);
                setRecipientsDirty(true);
              }}
              onBlur={handleRecipientsBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              placeholder="e.g. secops@example.com, alerts@company.org"
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] font-mono text-xs sm:text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all shadow-2xs"
            />
            <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
              Comma-separated list of additional team mailboxes or webhook-connected email inboxes to receive scan digests and security alerts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
