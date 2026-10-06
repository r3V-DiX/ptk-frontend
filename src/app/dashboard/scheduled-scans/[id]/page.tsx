'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  AlertTriangle,
  Sliders,
  Calendar,
  Sparkles,
  Building2,
} from 'lucide-react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { ScheduledScanV2 as ScheduledScan } from '@/features/scheduled-scans/types';
import { useScheduledScansRealtime } from '@/features/scheduled-scans/hooks/use-scheduled-scans-realtime';
import ScheduledScanHistory from '@/components/scheduled-scans/ScheduledScanHistory';
import { describeLocal } from '@/components/scheduled-scans/CronPreview';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { cn } from '@/lib/cn';
import { useAccountMismatch } from '@/features/auth/hooks/useAccountMismatch';
import { AccountMismatchBanner, AccountMismatchNotFoundCard } from '@/features/auth/components';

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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [copiedTarget, setCopiedTarget] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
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
    } catch {
      setError('Failed to load scheduled scan details.');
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
    } catch (err: any) {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Failed to trigger scan.',
      });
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
    } catch (err: any) {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Failed to toggle schedule state.',
      });
    } finally {
      setTogglingState(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await scheduledScansAPI.delete(id);
      router.push('/dashboard/scheduled-scans');
    } catch (err: any) {
      setToast({
        type: 'error',
        message: err?.response?.data?.message || 'Failed to delete scheduled scan.',
      });
      setDeleting(false);
      setShowDeleteConfirm(false);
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 size={24} className="animate-spin text-indigo-400" />
        <span className="text-xs font-semibold text-[var(--text-muted)]">
          Loading schedule details...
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
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-center px-4">
        <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center shadow-2xs">
          <AlertTriangle size={24} />
        </div>
        <p className="text-sm font-bold text-rose-400 m-0">
          {error ?? 'Scheduled scan not found'}
        </p>
        <Link
          href="/dashboard/scheduled-scans"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer"
        >
          <ArrowLeft size={13} />
          <span>Back to Scheduled Scans</span>
        </Link>
      </div>
    );
  }

  const rawTargets = (scan as any).targets as string[] | undefined;
  const isBulk = Boolean(
    (rawTargets && rawTargets.length > 0) ||
    (scan as any).is_bulk ||
    scan.target_group_id
  );
  const targetsList: string[] = isBulk && rawTargets && rawTargets.length > 0
    ? rawTargets
    : scan.target
    ? [scan.target]
    : [];
  const targetCount = scan.target_count ?? (targetsList.length || 1);

  const cronDescription = scan.cron_description || describeLocal(scan.cron_expression);

  const recipientEmails: string[] = (scan as any).recipient_emails ||
    (scan.options && Array.isArray((scan.options as any).recipient_emails) ? (scan.options as any).recipient_emails : []);

  const displayTitle = scan.label || (
    scan.target_group_name
      ? `${scan.target_group_name} (${targetCount} hosts)`
      : isBulk
      ? `Fleet Scan (${targetCount} Targets)`
      : scan.target
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            'fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl border shadow-xl flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md transition-all animate-in fade-in slide-in-from-top-2 duration-200',
            toast.type === 'success'
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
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

      {/* ── Top Navigation & Back Link ── */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/dashboard/scheduled-scans"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] transition cursor-pointer shadow-2xs"
        >
          <ArrowLeft size={13} />
          <span>Scheduled Scans</span>
        </Link>

        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono text-[11px]">ID: {id}</span>
          <button
            type="button"
            onClick={handleCopyId}
            className="p-1 rounded-md hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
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
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm shadow-xs">
          <div className="flex items-center gap-2.5">
            <Building2 size={16} className="text-amber-400 shrink-0" />
            <span>
              This scheduled scan belongs to <strong>{scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'another workspace')}</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSwitchOrgModal(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-colors cursor-pointer"
          >
            Switch to {scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'Workspace')}
          </button>
        </div>
      )}

      {/* ── Active Execution Live Banner ── */}
      {scan.active_execution && (
        <div className="p-4 sm:p-5 rounded-3xl border border-indigo-500/30 bg-indigo-500/10 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-300">
          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <Loader2 size={20} className="animate-spin text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  <span className="size-1.5 rounded-full bg-indigo-400 animate-pulse" />
                  Live Execution Active
                </span>
                <span className="text-xs font-mono font-bold text-indigo-200">
                  {scan.active_execution.progress_percent}% Complete
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] m-0 mt-1">
                This scheduled scan is currently running ({scan.active_execution.type === 'bulk' ? 'Fleet Bulk Scan' : 'Single Target Scan'}).
              </p>
            </div>
          </div>

          <Link
            href={scan.active_execution.type === 'bulk' ? `/dashboard/scans/bulk/${scan.active_execution.id}` : `/dashboard/scans/${scan.active_execution.id}`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
          >
            <span>View Live Scan Console →</span>
          </Link>
        </div>
      )}

      {/* ── Hero Header Card ── */}
      <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border',
                scan.is_active
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              )}
            >
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  scan.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                )}
              />
              {scan.is_active ? 'Active Cadence' : 'Schedule Paused'}
            </span>

            {isBulk ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Layers size={11} />
                Bulk Fleet ({targetCount} targets)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Globe size={11} />
                Single Target
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] m-0 tracking-tight">
            {displayTitle}
          </h1>

          <p className="text-xs sm:text-sm text-[var(--text-muted)] flex items-center gap-2 m-0">
            <CalendarClock size={15} className="text-indigo-400 shrink-0" />
            <span>
              {cronDescription} <span className="font-mono text-[var(--text-secondary)] font-bold">({scan.cron_expression})</span>
            </span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleRunNow}
            disabled={triggering}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            {triggering ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Triggering...</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>Run Now</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleState}
            disabled={togglingState}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer disabled:opacity-50"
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer"
          >
            <Pencil size={13} />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center justify-center size-9 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-400 transition cursor-pointer"
            title="Delete schedule"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* ── 4 Key Metric / Status Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Cadence */}
        <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
            <span>Recurrence Cadence</span>
            <CalendarClock size={15} className="text-indigo-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">
            {cronDescription}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] font-mono">
            <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              {scan.cron_expression}
            </span>
            <span>{scan.timezone || 'UTC'}</span>
          </div>
        </div>

        {/* Card 2: Target Fleet */}
        <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
            <span>Target Scope</span>
            <Target size={15} className="text-emerald-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0 truncate font-mono">
            {isBulk ? `${targetCount} Target Domains` : scan.target}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] m-0">
            {isBulk ? 'Multi-host automated fleet' : 'Dedicated single target'}
          </p>
        </div>

        {/* Card 3: Security Tools */}
        <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
            <span>Configured Tools</span>
            <Wrench size={15} className="text-purple-400" />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            {scan.tools.slice(0, 3).map((t) => (
              <span
                key={t}
                className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] uppercase"
              >
                {t}
              </span>
            ))}
            {scan.tools.length > 3 && (
              <span className="text-[10px] font-bold text-[var(--text-muted)]">
                +{scan.tools.length - 3} more
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] m-0">
            {scan.tools.length} active engine modules
          </p>
        </div>

        {/* Card 4: Historical Runs */}
        <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[var(--text-muted)] text-[11px] font-bold uppercase tracking-wider">
            <span>Execution Stats</span>
            <Clock size={15} className="text-amber-400" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)] m-0">
            {scan.run_count} {scan.run_count === 1 ? 'Total Run' : 'Total Runs'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)] m-0">
            {scan.last_run_at ? `Last run ${new Date(scan.last_run_at).toLocaleDateString()}` : 'Never executed yet'}
          </p>
        </div>
      </div>

      {/* ── 2-Column Configuration Breakdown ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Scope & Tools (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Target Scope Fleet Card */}
          <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0 shadow-2xs">
                  <Target size={16} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                    Target Scope ({targetsList.length})
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)] m-0">
                    Hostnames and domains scheduled for automated assessment
                  </p>
                </div>
              </div>

              {targetsList.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleCopyTarget(targetsList.join('\n'))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[11px] font-bold text-[var(--text-secondary)] transition cursor-pointer"
                >
                  {copiedTarget ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>Copy List</span>
                </button>
              )}
            </div>

            <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
              {targetsList.map((t, idx) => (
                <div
                  key={`${t}-${idx}`}
                  className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs font-mono group hover:border-[var(--border-default)] transition"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-[10px] text-[var(--text-muted)] size-5 rounded-md bg-[var(--bg-card)] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-[var(--text-primary)] font-medium truncate">
                      {t}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyTarget(t)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                    title="Copy hostname"
                  >
                    <Copy size={11} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Active Security Engines Card */}
          <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
              <div className="size-8 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center shrink-0 shadow-2xs">
                <Wrench size={16} strokeWidth={2.2} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Configured Security Tools ({scan.tools.length})
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] m-0">
                  Automated security scanners and recon tools invoked per cycle
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {scan.tools.map((tool) => (
                <div
                  key={tool}
                  className="p-3 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center gap-2.5"
                >
                  <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                    <Shield size={12} />
                  </div>
                  <span className="font-mono text-xs font-bold uppercase text-[var(--text-primary)] truncate">
                    {tool}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Notifications & Metadata (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Notifications & Report Delivery Card */}
          <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] pb-3">
              <div className="size-8 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0 shadow-2xs">
                <Mail size={16} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Report Delivery &amp; Alerts
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] m-0">
                  Email notifications dispatched upon execution
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)] font-medium">Completion Reports</span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full font-bold text-[10px]',
                    scan.notify_on_complete
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                  )}
                >
                  {scan.notify_on_complete ? 'Enabled' : 'Disabled'}
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)] font-medium">Failure &amp; Error Alerts</span>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full font-bold text-[10px]',
                    scan.notify_on_failure
                      ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                  )}
                >
                  {scan.notify_on_failure ? 'Enabled' : 'Disabled'}
                </span>
              </div>

              {/* Recipient Emails */}
              <div className="p-3.5 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                  Report Recipients (Direct &amp; CC)
                </span>
                {recipientEmails.length > 0 ? (
                  <div className="space-y-1.5">
                    {recipientEmails.map((email) => (
                      <div
                        key={email}
                        className="px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] flex items-center gap-2 truncate"
                      >
                        <Mail size={12} className="text-indigo-400 shrink-0" />
                        <span className="truncate">{email}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] font-mono m-0">
                    Account Owner Email (Default)
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Schedule Metadata Card */}
          <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
              Schedule Metadata
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Timezone</span>
                <span className="font-bold text-[var(--text-primary)] font-mono">{scan.timezone || 'UTC'}</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Created</span>
                <span className="font-medium text-[var(--text-secondary)]">
                  {scan.created_at
                    ? new Date(scan.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-[var(--text-muted)]">Total Runs Recorded</span>
                <span className="font-bold text-indigo-400 font-mono">{scan.run_count}</span>
              </div>
            </div>
          </div>

          {/* Upcoming Recurrence Forecast Card */}
          {scan.upcoming_runs && scan.upcoming_runs.length > 0 && (
            <div className="p-5 sm:p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3">
              <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <Calendar className="text-indigo-400" size={15} />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                  Upcoming Recurrence Forecast
                </h3>
              </div>
              <div className="space-y-2">
                {scan.upcoming_runs.map((runIso, idx) => {
                  const runDate = new Date(runIso);
                  const isFirst = idx === 0;
                  return (
                    <div
                      key={runIso}
                      className={cn(
                        'p-2.5 rounded-xl border flex items-center justify-between text-xs font-mono',
                        isFirst
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300'
                          : 'bg-[var(--bg-elevated)]/60 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn('size-1.5 rounded-full', isFirst ? 'bg-indigo-400 animate-pulse' : 'bg-[var(--text-muted)]')} />
                        <span>{isFirst ? 'Next: ' : `#${idx + 1}: `}</span>
                        <span>{runDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                      </div>
                      <span className="font-bold">
                        {runDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Execution History Section ── */}
      <div className="pt-2">
        <ScheduledScanHistory
          scheduledScanId={id}
          onRunNow={handleRunNow}
          isTriggering={triggering}
        />
      </div>

      {/* ── Delete Confirmation Modal ── */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md p-6 rounded-3xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl space-y-4">
            <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center">
              <Trash2 size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                Delete Scheduled Scan?
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed m-0">
                Are you sure you want to permanently delete this recurring scan schedule? Existing completed scan reports and findings will remain preserved in your history.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-bold text-[var(--text-secondary)] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-sm cursor-pointer disabled:opacity-50"
              >
                {deleting && <Loader2 size={13} className="animate-spin" />}
                <span>{deleting ? 'Deleting...' : 'Delete Schedule'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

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

