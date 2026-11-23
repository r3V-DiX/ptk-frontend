'use client';
// src/app/dashboard/scans/bulk/[id]/page.tsx
// Authoritative Pentoolkit V2 Bulk Scan Detail Page (System Health Style)

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Layers3, AlertTriangle, ArrowLeft, RefreshCw, Building2 } from 'lucide-react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { Finding, findingsAPI } from '@/features/findings/services/findings.service';
import { bulkScansAPI, BulkScanDetail } from '@/features/bulk-scans/services/bulk-scans.service';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { useToast } from '@/contexts/toast-context';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

import { BulkScanHeader } from './bulk-scan-header';
import { BulkScanMetrics } from './bulk-scan-metrics';
import { BulkScanSeverityCards } from './bulk-scan-severity-cards';
import { BulkScanTargets, ChildScan } from './bulk-scan-targets';
import { BulkScanFindings } from './bulk-scan-findings';
import { useAccountMismatch } from '@/features/auth/hooks/useAccountMismatch';
import { AccountMismatchBanner, AccountMismatchNotFoundCard } from '@/features/auth/components';

export default function BulkScanDetailPage() {
  const params = useParams();
  const bulkId = params.id as string;

  useSetBreadcrumb(bulkId, 'Bulk Scan');

  return (
    <FeatureGate
      feature="bulk_scans"
      featureName="Bulk Scan Details"
      description="View detailed execution progress and vulnerability findings across target batches."
      requiredTier="pro"
    >
      <BulkScanDetailContent bulkId={bulkId} />
    </FeatureGate>
  );
}

function BulkScanDetailContent({ bulkId }: { bulkId: string }) {
  const toast = useToast();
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
  const [bulk, setBulk] = useState<BulkScanDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [findLoading, setFindLoading] = useState(false);
  const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [targetFilter, setTargetFilter] = useState('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [bulkFetchError, setBulkFetchError] = useState<string | null>(null);
  const [findingsError, setFindingsError] = useState(false);

  useEffect(() => {
    if (bulk?.org_mismatch && !hasPromptedMismatch.current) {
      hasPromptedMismatch.current = true;
      setShowSwitchOrgModal(true);
    }
  }, [bulk?.org_mismatch]);

  const fetchBulk = useCallback(async () => {
    setBulkFetchError(null);
    try {
      const res = await bulkScansAPI.getById(bulkId);
      setBulk(res);
    } catch (e: any) {
      const status = e?.error?.status_code ?? e?.response?.status ?? 0;
      if (status === 404) {
        setBulk(null);
      } else if (status === 403) {
        setBulkFetchError('You do not have permission to view this bulk scan.');
      } else if (status >= 500) {
        setBulkFetchError('A server error occurred while loading this scan. Please try again.');
      } else {
        setBulkFetchError('Unable to load this bulk scan. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  }, [bulkId]);

  const fetchFindings = useCallback(async () => {
    setFindLoading(true);
    setFindingsError(false);
    try {
      const res = await bulkScansAPI.getFindings(bulkId);
      setFindings(res.items || []);
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to load batch findings');
      logger.error('[BulkScanDetail] Failed to fetch findings', { bulkId, error: parsed });
      setFindingsError(true);
    } finally {
      setFindLoading(false);
    }
  }, [bulkId]);

  useEffect(() => {
    fetchBulk();
    fetchFindings();
  }, [fetchBulk, fetchFindings]);

  useEffect(() => {
    if (!bulk) return;
    const isActive =
      bulk.status === 'running' ||
      bulk.status === 'queued' ||
      (bulk.child_scans ?? bulk.scans ?? []).some((s) => s.status === 'running' || s.status === 'queued' || s.status === 'merging');

    if (!isActive) return;

    const t = setInterval(async () => {
      try {
        const st = await bulkScansAPI.getStatus(bulkId);
        if (
          st.status !== bulk.status ||
          st.progress_percent !== bulk.progress_percent ||
          st.completed_targets !== bulk.completed_targets
        ) {
          fetchBulk();
          fetchFindings();
        }
      } catch (err) {
        logger.warn('[BulkScanDetail] Background status poll error', { bulkId, err });
        fetchBulk();
      }
    }, 4000);

    return () => clearInterval(t);
  }, [bulk, bulkId, fetchBulk, fetchFindings]);

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      const updated = await findingsAPI.update(id, { status });
      setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
      if (selectedFinding?.id === id) {
        setSelectedFinding((prev) => (prev ? { ...prev, status } : null));
      }
      return { success: true };
    } catch (err: unknown) {
      const parsed = extractApiError(err, 'Failed to update status');
      logger.error('[BulkScanDetail] Failed to update finding status', { findingId: id, status, error: parsed });
      return { success: false, error: parsed };
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    setActionError(null);
    try {
      await bulkScansAPI.cancel(bulkId);
      toast.success('Bulk scan cancellation requested');
      fetchBulk();
      setShowCancelConfirm(false);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to cancel bulk scan execution');
      const details = extractApiErrorDetails(err);
      logger.error('[BulkScanDetail] Failed to cancel bulk scan execution', { bulkId, error: details });
      setActionError(msg);
      toast.error(msg, undefined, details.request_id ?? undefined);
    } finally {
      setIsCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <div className="size-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
        <span className="text-xs font-medium text-[var(--text-muted)]">Loading batch telemetry...</span>
      </div>
    );
  }

  if (bulkFetchError) {
    return (
      <div className="w-full max-w-lg mx-auto my-24 p-8 rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] shadow-xs text-center space-y-4">
        <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto shadow-2xs">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">Failed to Load Bulk Scan</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {bulkFetchError}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={fetchBulk}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-2xs cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>Retry Connection</span>
          </button>
          <Link
            href="/dashboard/scans"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-all no-underline"
          >
            <ArrowLeft size={13} />
            <span>Back to Scans</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!bulk) {
    if (hasAccountMismatch && targetEmail && currentEmail) {
      return (
        <AccountMismatchNotFoundCard
          targetEmail={targetEmail}
          currentEmail={currentEmail}
          isSwitching={isSwitching}
          onSwitchAccount={handleSwitchAccount}
          title="Bulk Scan Not Found in Current Account"
        />
      );
    }
    return (
      <div className="w-full max-w-lg mx-auto my-24 p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs text-center space-y-4">
        <div className="size-12 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-muted)] flex items-center justify-center mx-auto shadow-2xs">
          <Layers3 size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">Bulk Scan Not Found</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            The requested batch scan job does not exist or has been removed.
          </p>
        </div>
        <Link
          href="/dashboard/scans"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-500 transition-all shadow-2xs no-underline"
        >
          <ArrowLeft size={13} />
          <span>Back to Scans</span>
        </Link>
      </div>
    );
  }

  const childScans = (bulk.child_scans ?? bulk.scans ?? []) as unknown as ChildScan[];
  const isActive = bulk.status === 'running' || bulk.status === 'queued';
  const completedPct =
    bulk.total_targets > 0 ? Math.round((bulk.completed_targets / bulk.total_targets) * 100) : 0;
  const targets = [...new Set(findings.map((f) => (f as any).target ?? '').filter(Boolean))];
  const filteredFindings = findings.filter((f) => {
    if (severityFilter !== 'all' && f.severity?.toLowerCase() !== severityFilter.toLowerCase()) return false;
    if (targetFilter !== 'all' && (f as any).target !== targetFilter) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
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

      {/* Context Mismatch Banner */}
      {bulk.org_mismatch && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm shadow-xs">
          <div className="flex items-center gap-2.5">
            <Building2 size={16} className="text-amber-400 shrink-0" />
            <span>
              This bulk scan belongs to <strong>{bulk.org_name || (bulk.is_personal ? 'Personal Workspace' : 'another workspace')}</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSwitchOrgModal(true)}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-colors cursor-pointer"
          >
            Switch to {bulk.org_name || (bulk.is_personal ? 'Personal Workspace' : 'Workspace')}
          </button>
        </div>
      )}

      {/* Optional action error alert */}
      {actionError && (
        <ErrorRetryBanner
          error={actionError}
          compact
          showRequestId={false}
          actions={
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          }
        />
      )}

      {/* 1. Header with Controls */}
      <BulkScanHeader
        bulkId={bulkId}
        status={bulk.status}
        totalTargets={bulk.total_targets}
        completedTargets={bulk.completed_targets}
        failedTargets={bulk.failed_targets}
        runningCount={childScans.filter((s) => s.status === 'running' || s.status === 'merging').length}
        findingsCount={findings.length}
        tools={bulk.tools || []}
        isActive={isActive}
        completedPct={completedPct}
        startedAt={bulk.started_at}
        completedAt={bulk.completed_at}
        isFetching={findLoading}
        scheduleId={bulk.schedule_id}
        scheduleLabel={bulk.schedule_label}
        onRefresh={() => {
          fetchBulk();
          fetchFindings();
        }}
        onCancelClick={() => setShowCancelConfirm(true)}
      />

      {/* 2. Execution Telemetry & Cluster Overview (5 Bold Cards) */}
      <BulkScanMetrics
        totalTargets={bulk.total_targets}
        completedTargets={bulk.completed_targets}
        failedTargets={bulk.failed_targets}
        runningCount={childScans.filter((s) => s.status === 'running' || s.status === 'merging').length}
        findingsCount={findings.length}
        isActive={isActive}
        completedPct={completedPct}
      />

      {/* 3. Vulnerability Severity Breakdown (Interactive Filter Cards) */}
      <BulkScanSeverityCards
        findings={findings}
        severityFilter={severityFilter}
        onSeverityFilter={setSeverityFilter}
      />

      {/* 4. Per-Target Execution Telemetry Table */}
      <BulkScanTargets childScans={childScans} />

      {/* 5. Findings Table */}
      {findingsError && (
        <ErrorRetryBanner
          error="Failed to load findings stream."
          compact
          showRequestId={false}
          onRetry={fetchFindings}
        />
      )}

      <BulkScanFindings
        findings={findings}
        filteredFindings={filteredFindings}
        severityFilter={severityFilter}
        targetFilter={targetFilter}
        targets={targets}
        isActive={isActive}
        findLoading={findLoading}
        onSeverityFilter={setSeverityFilter}
        onTargetFilter={setTargetFilter}
        onClearFilters={() => {
          setSeverityFilter('all');
          setTargetFilter('all');
        }}
        onRefresh={fetchFindings}
        onSelectFinding={setSelectedFinding}
      />

      {/* Modals & Dialogs */}
      {selectedFinding && (
        <FindingDetailModal
          finding={selectedFinding}
          onClose={() => setSelectedFinding(null)}
          onStatusChange={handleStatusChange}
          findingsList={findings}
          onNavigateFinding={setSelectedFinding}
        />
      )}

      <ActionConfirmModal
        open={showCancelConfirm}
        intent="warning"
        animation="stop-scan"
        title="Cancel Bulk Scan?"
        description="This will stop all running child scanner tasks for this batch immediately."
        consequences={[
          { icon: 'lose', text: 'All active scanner tasks in this batch will be terminated' },
          { icon: 'gain', text: 'Findings collected so far will be preserved' },
          { icon: 'neutral', text: 'The bulk scan can be re-run later' },
        ]}
        confirmLabel={isCancelling ? 'Cancelling...' : 'Yes, Cancel Scan'}
        cancelLabel="Keep Running"
        loading={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => setShowCancelConfirm(false)}
        onOpenChange={setShowCancelConfirm}
      />

      {/* Switch Workspace Profile Modal */}
      {bulk && (
        <ConfirmDialog
          open={showSwitchOrgModal}
          title="Switch Workspace Profile"
          message={`This bulk scan belongs to ${bulk.org_name || (bulk.is_personal ? 'Personal Workspace' : 'another profile')}.`}
          detail={`Your active workspace is currently "${activeOrg?.name || 'Personal Workspace'}". Switch to ${bulk.org_name || 'the scan’s workspace'} to access reports, insights, and run actions under the appropriate profile.`}
          confirmLabel={`Switch to ${bulk.org_name || (bulk.is_personal ? 'Personal Workspace' : 'Workspace')}`}
          cancelLabel="Stay in Current Profile"
          variant="info"
          onConfirm={() => {
            setShowSwitchOrgModal(false);
            switchOrg(bulk.is_personal ? null : (bulk.org_id ?? null));
          }}
          onCancel={() => setShowSwitchOrgModal(false)}
        />
      )}
    </div>
  );
}
