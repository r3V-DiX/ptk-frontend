'use client';
// Path: src/app/dashboard/scheduled-scans/[id]/page.tsx
// Authoritative Pentoolkit V2 Scheduled Scan Detail Workspace
// High-Fidelity Enterprise Information Architecture inspired by Linear & Vercel

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Copy,
  Check,
  Building2,
  Activity,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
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
import {
  ScheduledScanHero,
  ScheduledScanMetricsGrid,
  ScheduledScanTargetScopeCard,
  ScheduledScanEnginesCard,
  ScheduledScanAlertPoliciesCard,
  ScheduledScanForecastCard,
  ScheduledScanMetadataCard,
  ScheduledScanDeleteCard,
} from '@/components/scheduled-scans/detail';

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
      <SkeletonContainer label="Loading schedule configuration" className="flex flex-col gap-6 w-full pb-20">
        <div className="flex items-center justify-between gap-3">
          <Skeleton width={160} height={32} radius={8} />
          <div className="flex gap-2">
            <Skeleton width={88} height={32} radius={8} />
            <Skeleton width={88} height={32} radius={8} />
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
          <Skeleton width={240} height={22} />
          <Skeleton width={180} height={13} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} width="100%" height={40} radius={8} />
            ))}
          </div>
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-3">
            <Skeleton width={140} height={16} />
            <Skeleton width="100%" height={120} radius={10} />
          </div>
        </div>
      </SkeletonContainer>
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

      {/* ── Hero Command Card ── */}
      <ScheduledScanHero
        id={id}
        scan={scan}
        displayTitle={displayTitle}
        cronDescription={cronDescription}
        isBulk={isBulk}
        targetCount={targetCount}
        triggering={triggering}
        togglingState={togglingState}
        onRunNow={handleRunNow}
        onToggleState={handleToggleState}
        onDeleteClick={() => setShowDeleteConfirm(true)}
      />

      {/* ── 4 Telemetry Metrics Tiles ── */}
      <ScheduledScanMetricsGrid
        scan={scan}
        cronDescription={cronDescription}
        isBulk={isBulk}
        targetCount={targetCount}
      />

      {/* ── 2-Column Configuration Breakdown ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* Left Column: Scope, Fleet & Report Alerts */}
        <div className="space-y-5 min-w-0">
          <ScheduledScanTargetScopeCard
            targets={targetsList}
            isBulk={isBulk}
          />

          <ScheduledScanEnginesCard
            tools={scan.tools}
          />

          <ScheduledScanAlertPoliciesCard
            scan={scan}
            recipientEmails={recipientEmails}
            onUpdateSuccess={(updated) => {
              setScan(updated);
              setToast({ type: 'success', message: 'Alert policies updated successfully.' });
            }}
          />
        </div>

        {/* Right Column: Upcoming Forecast, Metadata & Delete Action */}
        <div className="space-y-5 min-w-0">
          <ScheduledScanForecastCard
            upcomingRuns={scan.upcoming_runs}
          />

          <ScheduledScanMetadataCard
            timezone={scan.timezone}
            createdAt={scan.created_at}
            runCount={scan.run_count}
            orgName={scan.org_name}
            isPersonal={scan.is_personal}
          />

          <ScheduledScanDeleteCard
            onDeleteClick={() => setShowDeleteConfirm(true)}
          />
        </div>
      </div>

      {/* ── Execution History Section ── */}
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
