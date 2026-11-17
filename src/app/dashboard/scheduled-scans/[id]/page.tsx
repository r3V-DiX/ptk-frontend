'use client';
// Path: src/app/dashboard/scheduled-scans/[id]/page.tsx
// Authoritative Pentoolkit V2 Scheduled Scan Detail Workspace
// High-Fidelity Enterprise Information Architecture inspired by Linear & Vercel

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Play,
  Pencil,
  Clock,
  Target,
  Wrench,
  CalendarClock,
  Loader2,
  ArrowLeft,
  Pause,
  Trash2,
  Layers,
  Mail,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Globe,
  Shield,
  Calendar,
  Building2,
  Search,
  Bell,
  Radio,
  FileText,
  Activity,
  Terminal,
  ShieldAlert,
  VolumeX,
  Filter,
  GitCompare,
} from 'lucide-react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';
import { useScheduledScansRealtime } from '@/features/scheduled-scans/hooks/use-scheduled-scans-realtime';
import ScheduledScanHistory from '@/components/scheduled-scans/ScheduledScanHistory';
import { describeLocal } from '@/components/scheduled-scans/CronPreview';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { cn } from '@/lib/cn';
import { useAccountMismatch } from '@/features/auth/hooks/useAccountMismatch';
import { AccountMismatchBanner, AccountMismatchNotFoundCard } from '@/features/auth/components';

// ── Tool Category Descriptor ──────────────────────────────────────────────────
function getToolDescriptor(tool: string): { label: string; tag: string } {
  const t = tool.toLowerCase();
  switch (t) {
    case 'nmap':
      return { label: 'Nmap Port & Host Recon', tag: 'Network & Port Auditor' };
    case 'subfinder':
      return { label: 'Subfinder Discovery', tag: 'Subdomain Recon' };
    case 'nuclei':
      return { label: 'Nuclei Security Engine', tag: 'Vulnerability Scanner' };
    case 'wpscan':
      return { label: 'WPScan WordPress Engine', tag: 'CMS Security Audit' };
    case 'nikto':
      return { label: 'Nikto Web Scanner', tag: 'Web Server Auditor' };
    case 'sqlmap':
      return { label: 'SQLMap Exploitation', tag: 'SQL Injection Engine' };
    case 'zap':
      return { label: 'OWASP ZAP Dynamic Engine', tag: 'DAST Security Scanner' };
    case 'ffuf':
      return { label: 'FFUF High-Speed Fuzzer', tag: 'Endpoint & Directory Recon' };
    case 'dirsearch':
      return { label: 'Dirsearch Discovery', tag: 'Content Discovery' };
    case 'testssl':
      return { label: 'TestSSL Cryptographic Audit', tag: 'TLS / SSL Auditor' };
    case 'trivy':
      return { label: 'Trivy Software Engine', tag: 'Container & CVE Scanner' };
    default:
      return { label: `${tool.toUpperCase()} Scanner`, tag: 'Automated Module' };
  }
}

// ── Human Relative Time Helper ────────────────────────────────────────────────
function getRelativeTime(isoString: string): string {
  try {
    const target = new Date(isoString).getTime();
    const now = Date.now();
    const diffMs = target - now;
    if (diffMs < 0) return 'Just passed';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `in ${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `in ${hours}h`;
    const days = Math.floor(hours / 24);
    return `in ${days}d`;
  } catch {
    return '';
  }
}

export default function ScheduledScanDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <FeatureGate
      feature="scheduled_scans"
      featureName="Scheduled Scan Details"
      description="Configure recurring automated security scan cadence and notifications."
      requiredTier="pro"
    >
      <ScheduledScanDetailContent id={id} />
    </FeatureGate>
  );
}

function ScheduledScanDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const { switchOrg, activeOrg } = useOrgs();
  const [showSwitchOrgModal, setShowSwitchOrgModal] = useState(false);
  const hasPromptedMismatch = React.useRef(false);
  const {
    hasAccountMismatch,
    targetEmail,
    currentEmail,
    isSwitching,
    isDismissed,
    dismiss,
    handleSwitchAccount,
  } = useAccountMismatch();

  const [scan, setScan] = useState<ScheduledScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);
  const [togglingState, setTogglingState] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [targetSearch, setTargetSearch] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (scan?.org_mismatch && !hasPromptedMismatch.current) {
      hasPromptedMismatch.current = true;
      setShowSwitchOrgModal(true);
    }
  }, [scan?.org_mismatch]);

  useSetBreadcrumb(id, (scan?.label ?? scan?.target) || undefined);

  const fetchScan = useCallback(async () => {
    try {
      const data = await scheduledScansAPI.getById(id);
      setScan(data);
      setError(null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load scheduled scan details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchScan();
  }, [fetchScan]);

  useScheduledScansRealtime(id, useCallback(() => {
    fetchScan();
  }, [fetchScan]));

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleRunNow = async () => {
    if (!id || triggering) return;
    setTriggering(true);
    setToast(null);
    try {
      const res = await scheduledScansAPI.runNow(id);
      const scanId = res.scan_id;
      setToast({ type: 'success', message: 'Scan successfully triggered!' });
      if (scanId) {
        setTimeout(() => {
          const isBulk = scanId.startsWith('bulk:') || scanId.startsWith('bulk_');
          const cleanId = scanId.replace(/^bulk:/, '');
          if (isBulk) {
            router.push(`/dashboard/scans/bulk/${cleanId}`);
          } else {
            router.push(`/dashboard/scans/${cleanId}`);
          }
        }, 1200);
      }
    } catch (err: unknown) {
      const message = extractApiError(err, 'Failed to trigger scan.');
      setToast({ type: 'error', message });
    } finally {
      setTriggering(false);
    }
  };

  const handleToggleState = async () => {
    if (!scan || togglingState) return;
    setTogglingState(true);
    try {
      if (scan.is_active) {
        const updated = await scheduledScansAPI.pause(id);
        setScan(updated);
        setToast({ type: 'success', message: 'Scheduled scan paused.' });
      } else {
        const updated = await scheduledScansAPI.resume(id);
        setScan(updated);
        setToast({ type: 'success', message: 'Scheduled scan resumed.' });
      }
    } catch (err: unknown) {
      const message = extractApiError(err, 'Failed to toggle schedule state.');
      setToast({ type: 'error', message });
    } finally {
      setTogglingState(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await scheduledScansAPI.delete(id);
      // Navigation is deferred to onAfterClose so it doesn't unmount this
      // page before the modal's close animation finishes.
      setShowDeleteConfirm(false);
    } catch (err: unknown) {
      const message = extractApiError(err, 'Failed to delete scheduled scan.');
      setDeleteError(message);
      setDeleting(false);
    }
  };

  const handleCopyTarget = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTarget(true);
    setTimeout(() => setCopiedTarget(false), 2000);
  };

  const handleCopyId = () => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // ── Target Normalization ────────────────────────────────────────────────────
  const rawTargets = (scan as unknown as { targets?: string[] })?.targets;
  const isBulk = Boolean(
    (rawTargets && rawTargets.length > 0) ||
    (scan as unknown as { is_bulk?: boolean })?.is_bulk ||
    scan?.target_group_id
  );

  const targetsList: string[] = useMemo(() => {
    if (!scan) return [];
    if (isBulk && rawTargets && rawTargets.length > 0) return rawTargets;
    if (scan.target) return [scan.target];
    return [];
  }, [scan, isBulk, rawTargets]);

  const targetCount = scan?.target_count ?? (targetsList.length || 1);

  const filteredTargets = useMemo(() => {
    if (!targetSearch.trim()) return targetsList;
    const q = targetSearch.toLowerCase().trim();
    return targetsList.filter((t) => t.toLowerCase().includes(q));
  }, [targetsList, targetSearch]);

  const cronDescription = scan?.cron_description || (scan ? describeLocal(scan.cron_expression) : '');

  const recipientEmails: string[] = useMemo(() => {
    if (!scan) return [];
    if (scan.recipient_emails && Array.isArray(scan.recipient_emails)) {
      return scan.recipient_emails;
    }
    const optRecipients = (scan.options as { recipient_emails?: string[] })?.recipient_emails;
    if (Array.isArray(optRecipients)) {
      return optRecipients;
    }
    return [];
  }, [scan]);

  const displayTitle = useMemo(() => {
    if (!scan) return '';
    return (
      scan.label ||
      (scan.target_group_name
        ? `${scan.target_group_name} (${targetCount} hosts)`
        : isBulk
        ? `Fleet Scan (${targetCount} Targets)`
        : scan.target || 'Scheduled Scan')
    );
  }, [scan, targetCount, isBulk]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 size={24} className="animate-spin text-indigo-500" />
        <span className="text-xs font-semibold text-[var(--text-muted)]">
          Loading schedule configuration…
        </span>
      </div>
    );
  }

  if (error || !scan) {
    if (hasAccountMismatch && targetEmail && currentEmail) {
      return (
        <AccountMismatchNotFoundCard
          targetEmail={targetEmail}
          currentEmail={currentEmail}
          isSwitching={isSwitching}
          onSwitchAccount={handleSwitchAccount}
          title="Scheduled Scan Not Found in Current Account"
          backHref="/dashboard/scheduled-scans"
          backLabel="Back to Scheduled Scans"
        />
      );
    }
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-12 space-y-4">
        <ErrorRetryBanner
          error={error ?? 'Scheduled scan configuration not found.'}
          title="Failed to load scheduled scan"
          onRetry={fetchScan}
        />
        <Link
          href="/dashboard/scheduled-scans"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition cursor-pointer"
        >
          <ArrowLeft size={13} />
          <span>Back to Scheduled Scans</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            'fixed top-6 right-6 z-50 px-4 py-3 rounded-xl border shadow-xl flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-2 duration-200',
            toast.type === 'success'
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
          )}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          ) : (
            <XCircle size={16} className="text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── Top Navigation & Breadcrumb ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] min-w-0">
          <Link
            href="/dashboard/scheduled-scans"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition shadow-2xs shrink-0"
          >
            <ArrowLeft size={13} />
            <span>Scheduled Scans</span>
          </Link>
          <span className="text-[var(--border-default)]">/</span>
          <span className="font-semibold text-[var(--text-primary)] truncate max-w-[200px] sm:max-w-md">
            {displayTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--text-muted)] px-2 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {id}
          </span>
          <button
            type="button"
            onClick={handleCopyId}
            className="p-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
            title="Copy Schedule ID"
          >
            {copiedId ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          </button>
        </div>
      </div>

      {/* ── Account Mismatch Notification Banner ── */}
      {hasAccountMismatch && !isDismissed && targetEmail && currentEmail && (
        <AccountMismatchBanner
          targetEmail={targetEmail}
          currentEmail={currentEmail}
          isSwitching={isSwitching}
          onSwitchAccount={handleSwitchAccount}
          onDismiss={dismiss}
        />
      )}

      {/* ── Context Mismatch Banner ── */}
      {scan.org_mismatch && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-300 text-xs sm:text-sm shadow-xs">
          <div className="flex items-center gap-2.5">
            <Building2 size={16} className="text-amber-400 shrink-0" />
            <span>
              This scheduled scan belongs to <strong>{scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'another workspace')}</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSwitchOrgModal(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition cursor-pointer"
          >
            Switch to {scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'Workspace')}
          </button>
        </div>
      )}

      {/* ── Active Live Execution Banner ── */}
      {scan.active_execution && (
        <div className="p-4 sm:p-5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-10 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <Activity size={18} className="animate-spin text-indigo-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  <span className="size-1.5 rounded-full bg-indigo-400 animate-pulse" />
                  Live Execution Running
                </span>
                <span className="text-xs font-mono font-bold text-indigo-300">
                  {scan.active_execution.progress_percent}% Complete
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] m-0 mt-1 truncate">
                Dispatched job ({scan.active_execution.type === 'bulk' ? 'Fleet Bulk Batch' : 'Single Target Run'}) is actively processing findings.
              </p>
            </div>
          </div>

          <Link
            href={
              scan.active_execution.type === 'bulk'
                ? `/dashboard/scans/bulk/${scan.active_execution.id}`
                : `/dashboard/scans/${scan.active_execution.id}`
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-xs whitespace-nowrap shrink-0"
          >
            <span>Live Scan Console</span>
            <span>→</span>
          </Link>
        </div>
      )}

      {/* ── Hero Command Card (Linear / Vercel style) ── */}
      <div className="p-5 sm:p-6 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 min-w-0 flex-1">
          {/* Status Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border',
                scan.is_active
                  ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border-amber-500/20'
              )}
            >
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                )}
              />
              {scan.is_active ? 'Active Cadence' : 'Schedule Paused'}
            </span>

            {isBulk ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Layers size={11} />
                Bulk Fleet ({targetCount} targets)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Globe size={11} />
                Single Target
              </span>
            )}

            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              {scan.timezone || 'UTC'}
            </span>
          </div>

          {/* Heading */}
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] m-0 tracking-tight truncate">
            {displayTitle}
          </h1>

          {/* Recurrence Subtitle */}
          <p className="text-xs sm:text-sm text-[var(--text-muted)] flex items-center gap-2 m-0 flex-wrap">
            <CalendarClock size={14} className="text-indigo-400 shrink-0" />
            <span>{cronDescription}</span>
            <code className="font-mono text-xs px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] font-bold">
              {scan.cron_expression}
            </code>
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {(() => {
            const isPaused = !scan?.is_active;
            const isRunning = !!scan?.active_execution;
            const runNowDisabled = triggering || isPaused || isRunning;
            const runNowTitle = isPaused
              ? 'Cannot trigger a paused schedule. Resume it first.'
              : isRunning
              ? `Scan is actively running (${scan?.active_execution?.progress_percent ?? 0}%)`
              : 'Trigger scan immediately';

            return (
              <button
                type="button"
                onClick={handleRunNow}
                disabled={runNowDisabled}
                title={runNowTitle}
                aria-label={runNowTitle}
                className={cn(
                  'inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold transition shadow-xs',
                  runNowDisabled
                    ? 'bg-indigo-600/40 text-white/50 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                )}
              >
                {triggering ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Triggering…</span>
                  </>
                ) : (
                  <>
                    <Play size={13} />
                    <span>Run Now</span>
                  </>
                )}
              </button>
            );
          })()}

          <button
            type="button"
            onClick={handleToggleState}
            disabled={togglingState}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer disabled:opacity-50"
          >
            {togglingState ? (
              <Loader2 size={13} className="animate-spin text-indigo-400" />
            ) : scan.is_active ? (
              <>
                <Pause size={13} />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={13} />
                <span>Resume</span>
              </>
            )}
          </button>

          <Link
            href={`/dashboard/scheduled-scans/${id}/edit`}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
          >
            <Pencil size={13} />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center justify-center size-9 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-500 transition cursor-pointer"
            title="Delete schedule"
            aria-label="Delete schedule"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* ── 4 Telemetry Metrics Tiles ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tile 1: Recurrence Cadence */}
        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
            <span>Recurrence Cadence</span>
            <CalendarClock size={15} className="text-indigo-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">
            {cronDescription}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono pt-0.5">
            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-bold text-[var(--text-secondary)]">
              {scan.cron_expression}
            </span>
            <span>{scan.timezone || 'UTC'}</span>
          </div>
        </div>

        {/* Tile 2: Target Scope */}
        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
            <span>Target Scope</span>
            <Target size={15} className="text-emerald-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate font-mono">
            {isBulk ? `${targetCount} Target Hosts` : scan.target}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] m-0 pt-0.5">
            {isBulk ? 'Multi-target automated fleet' : 'Dedicated single target'}
          </p>
        </div>

        {/* Tile 3: Configured Tools */}
        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
            <span>Configured Tools</span>
            <Wrench size={15} className="text-purple-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0">
            {scan.tools.length} Scanner {scan.tools.length === 1 ? 'Engine' : 'Engines'}
          </p>
          <div className="flex items-center gap-1 flex-wrap pt-0.5">
            {scan.tools.slice(0, 3).map((t) => (
              <span
                key={t}
                className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase"
              >
                {t}
              </span>
            ))}
            {scan.tools.length > 3 && (
              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                +{scan.tools.length - 3}
              </span>
            )}
          </div>
        </div>

        {/* Tile 4: Execution Stats */}
        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-mono font-medium uppercase tracking-wider">
            <span>Execution Stats</span>
            <Clock size={15} className="text-amber-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0">
            {scan.run_count} {scan.run_count === 1 ? 'Total Run' : 'Total Runs'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] m-0 pt-0.5">
            {scan.last_run_at
              ? `Last run ${new Date(scan.last_run_at).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : 'Never executed yet'}
          </p>
        </div>
      </div>

      {/* ── 2-Column Configuration Breakdown (Balanced Height) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left Column: Scope, Fleet & Report Alerts */}
        <div className="space-y-5 min-w-0">
          {/* Target Scope Fleet Card */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <Target size={15} strokeWidth={2.2} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                      Target Scope
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                      {targetsList.length} {targetsList.length === 1 ? 'host' : 'hosts'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
                    Hostnames, domains, and CIDR targets evaluated on each cycle
                  </p>
                </div>
              </div>

              {targetsList.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleCopyTarget(targetsList.join('\n'))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer shadow-2xs"
                >
                  {copiedTarget ? (
                    <>
                      <Check size={11} className="text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={11} />
                      <span>Copy All</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Target Filter (if multiple targets) */}
            {targetsList.length > 5 && (
              <div className="p-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40">
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={targetSearch}
                    onChange={(e) => setTargetSearch(e.target.value)}
                    placeholder="Filter targets…"
                    className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* Target List */}
            <div className="p-3 sm:p-4 max-h-[280px] overflow-y-auto space-y-1.5">
              {filteredTargets.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-4 m-0">
                  No targets match your filter.
                </p>
              ) : (
                filteredTargets.map((t, idx) => (
                  <div
                    key={`${t}-${idx}`}
                    className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong,var(--border-default))] flex items-center justify-between gap-3 text-xs group transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[10px] text-[var(--text-muted)] font-mono size-5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-mono text-[var(--text-primary)] font-medium truncate">
                        {t}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopyTarget(t)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition shrink-0"
                      title="Copy host"
                      aria-label={`Copy host ${t}`}
                    >
                      <Copy size={11} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Configured Security Engines Fleet Card */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0">
                  <Wrench size={15} strokeWidth={2.2} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                      Configured Security Fleet
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                      {scan.tools.length} {scan.tools.length === 1 ? 'module' : 'modules'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
                    Automated security scanners and recon engines executed on schedule
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-4.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {scan.tools.map((tool) => {
                const { label, tag } = getToolDescriptor(tool);
                return (
                  <div
                    key={tool}
                    className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center gap-3 group transition"
                  >
                    <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                      <Shield size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold uppercase text-[var(--text-primary)] truncate">
                          {tool}
                        </span>
                        <span className="text-[9px] font-mono font-medium px-1.5 py-0.2 rounded bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)] shrink-0">
                          Active
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] m-0 truncate">
                        {tag}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Report Delivery & Alerts Card (High contrast in both light & dark modes) */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
                <Mail size={15} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Report Delivery &amp; Alerts
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
                  Automated notifications dispatched upon completion
                </p>
              </div>
            </div>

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
          </div>
        </div>

        {/* Right Column: Upcoming Forecast, Metadata & Delete Action */}
        <div className="space-y-5 min-w-0">
          {/* Upcoming Recurrence Forecast Card */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Calendar size={15} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Upcoming Recurrence Forecast
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)] m-0 mt-0.5">
                  Estimated automated dispatches according to cron cadence
                </p>
              </div>
            </div>

            <div className="p-4 sm:p-4.5 space-y-2">
              {scan.upcoming_runs && scan.upcoming_runs.length > 0 ? (
                scan.upcoming_runs.map((runIso, idx) => {
                  const runDate = new Date(runIso);
                  const isFirst = idx === 0;
                  const rel = getRelativeTime(runIso);

                  return (
                    <div
                      key={runIso}
                      className={cn(
                        'p-2.5 rounded-lg border flex items-center justify-between gap-2 text-xs font-mono transition',
                        isFirst
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                          : 'bg-[var(--bg-elevated)]/40 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'size-1.5 rounded-full shrink-0',
                            isFirst ? 'bg-indigo-400 animate-pulse' : 'bg-[var(--text-muted)]'
                          )}
                        />
                        <span className="font-semibold truncate">
                          {isFirst ? 'Next: ' : `#${idx + 1}: `}
                          {runDate.toLocaleDateString(undefined, {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        {rel && (
                          <span className="text-[10px] text-[var(--text-muted)]">
                            ({rel})
                          </span>
                        )}
                      </div>

                      <span className="font-bold text-[var(--text-primary)] shrink-0">
                        {runDate.toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-[var(--text-muted)] text-center py-3 m-0">
                  No upcoming runs calculated. Schedule may be paused.
                </p>
              )}
            </div>
          </div>

          {/* Schedule Metadata & Audit Card */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
            <div className="p-4 sm:p-4.5 border-b border-[var(--border-subtle)]">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
                Schedule Metadata
              </h3>
            </div>

            <div className="p-4 sm:p-4.5 space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Timezone</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">
                  {scan.timezone || 'UTC'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Created</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {scan.created_at
                    ? new Date(scan.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)]">Total Dispatches</span>
                <span className="font-bold text-indigo-500 dark:text-indigo-400 font-mono">
                  {scan.run_count}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[var(--text-secondary)]">Workspace Profile</span>
                <span className="font-medium text-[var(--text-primary)] truncate max-w-[180px]">
                  {scan.org_name || (scan.is_personal ? 'Personal' : 'Tenant Workspace')}
                </span>
              </div>
            </div>
          </div>

          {/* Delete Schedule Card (Compact, neutral enterprise style with understated action) */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs p-4 sm:p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <h4 className="text-xs font-semibold text-[var(--text-primary)] m-0">
                Delete Schedule
              </h4>
              <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
                Permanently terminate recurring dispatches. Historical scan runs remain preserved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-red-500/30 text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-400 text-xs font-medium transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <Trash2 size={12} />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Execution History Section (Full-Width Master Audit Table) ── */}
      <div className="w-full">
        <ScheduledScanHistory
          scheduledScanId={id}
          onRunNow={handleRunNow}
          isTriggering={triggering}
          isActive={scan?.is_active}
          hasActiveExecution={Boolean(scan?.active_execution)}
        />
      </div>

      {/* ── Delete Confirmation Modal ── */}
      <ActionConfirmModal
        open={showDeleteConfirm}
        intent="danger"
        title="Delete scan schedule"
        description="Are you sure you want to permanently delete this recurring scan schedule?"
        consequences={[
          { icon: 'lose', text: 'The scan schedule will be permanently deleted' },
          { icon: 'lose', text: 'Future scans will no longer run on this schedule' },
          { icon: 'gain', text: 'Existing completed scan reports and findings will remain preserved' },
          { icon: 'neutral', text: 'This action cannot be undone' },
        ]}
        confirmLabel="Delete Schedule"
        cancelLabel="Cancel"
        error={deleteError}
        loading={deleting}
        onConfirm={handleDelete}
        onAfterClose={() => router.push('/dashboard/scheduled-scans')}
        onCancel={() => { setShowDeleteConfirm(false); setDeleteError(null); }}
        onOpenChange={setShowDeleteConfirm}
      />

      {/* ── Switch Workspace Profile Modal ── */}
      {scan && (
        <ConfirmDialog
          open={showSwitchOrgModal}
          title="Switch Workspace Profile"
          message={`This scheduled scan belongs to ${scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'another profile')}.`}
          detail={`Your active workspace is currently "${activeOrg?.name || 'Personal Workspace'}". Switch to ${scan.org_name || 'the schedule’s workspace'} to access execution history and modify this schedule under the appropriate profile.`}
          confirmLabel={`Switch to ${scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'Workspace')}`}
          cancelLabel="Stay in Current Profile"
          variant="info"
          onConfirm={() => {
            setShowSwitchOrgModal(false);
            switchOrg(scan.is_personal ? null : (scan.org_id ?? null));
          }}
          onCancel={() => setShowSwitchOrgModal(false)}
        />
      )}
    </div>
  );
}
