'use client';
// src/app/dashboard/scans/bulk/[id]/page.tsx
// Authoritative Pentoolkit V2 Bulk Scan Execution page.

import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Layers3, AlertTriangle, ArrowLeft, RefreshCw, Building2 } from 'lucide-react';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { Finding, findingsAPI } from '@/features/findings/services/findings.service';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { useToast } from '@/contexts/toast-context';
import { extractApiError, extractApiErrorDetails } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { useAccountMismatch } from '@/features/auth/hooks/useAccountMismatch';
import { AccountMismatchBanner, AccountMismatchNotFoundCard } from '@/features/auth/components';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { getToolDisplayName } from '@/lib/config/tools';

import { BulkScanHeader } from './bulk-scan-header';
import { BulkScanConsole, VIEW_COLOR, type ToolProgress } from './bulk-scan-console';
import { BulkScanTargets, type RowFocus } from './bulk-scan-targets';
import { BulkScanTargetsPanel } from './bulk-scan-targets-panel';
import { describeFailure } from './bulk-failure';
import { BulkScanFindings } from './bulk-scan-findings';
import type { MatrixTool } from './bulk-target-row';
import {
  averageScore,
  childPhase,
  consolidateFindings,
  countGroups,
  deriveChecks,
  deriveCounts,
  deriveProgress,
  deriveToolOutcomes,
  deriveView,
  elapsedSeconds,
  isActiveBulkStatus,
  summariseTargets,
  toolState,
} from './bulk-scan-model';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import { deriveProfileId } from './bulk-scan-progress';
import { useScanPresets } from '@/features/scans/hooks/use-scan-presets';
import { useBulkScan } from './use-bulk-scan';
import { readToolStatuses, useChildToolStatuses, type ToolStatusMap } from './use-child-tool-statuses';
import { BulkFindingScope } from './bulk-finding-scope';
import { useMonotonic, useNow, useVisibleIds } from './use-page-utils';
import './bulk-scan.css';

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
  const hasPromptedMismatch = useRef(false);
  const { hasAccountMismatch, targetEmail, currentEmail, isSwitching, isDismissed, dismiss, handleSwitchAccount } = useAccountMismatch();

  const data = useBulkScan(bulkId);
  const { bulk, children, findings } = data;
  const { visibleIds, register } = useVisibleIds();

  const [selected, setSelected] = useState<{ finding: Finding; scope: readonly Finding[] } | null>(null);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isRescanning, setIsRescanning] = useState(false);
  const router = useRouter();
  const [rowFocus, setRowFocus] = useState<RowFocus | null>(null);
  /** Tool results: the child scan whose tool statuses the dropdown asked for, or null. */
  const [toolsScope, setToolsScope] = useState<string | null>(null);

  useEffect(() => {
    if (bulk?.org_mismatch && !hasPromptedMismatch.current) {
      hasPromptedMismatch.current = true;
      setShowSwitchOrgModal(true);
    }
  }, [bulk?.org_mismatch]);

  const now = useNow(data.isLive);
  const counts = useMemo(() => (bulk ? deriveCounts(bulk, children) : null), [bulk, children]);
  const { getPreset } = useScanPresets();
  const profileId = bulk ? deriveProfileId(bulk.options, children) : null;
  const profileLabel = profileId ? getPreset(profileId)?.label : null;
  const profile = profileLabel
    ? { label: profileLabel, ...(profileId === 'custom' ? { hint: `${pluralise(bulk?.tools.length ?? 0, 'tool')} selected` } : {}) }
    : null;
  const view = bulk && counts ? deriveView(bulk, counts) : null;

  const visibleChildren = useMemo(
    () => children.filter((child) => visibleIds.has(child.id)).map((child) => ({ id: child.id, phase: childPhase(child.status) })),
    [children, visibleIds],
  );
  // Children now carry their own tool statuses, so only children without them need a per-scan request.
  const inlineStatuses = useMemo<ToolStatusMap>(() => {
    const map: Record<string, NonNullable<ReturnType<typeof readToolStatuses>>> = {};
    for (const child of children) {
      const parsed = readToolStatuses(child.tool_statuses);
      if (parsed) map[child.id] = parsed;
    }
    return map;
  }, [children]);
  // Tool results asks for the statuses of its own scope, and only while it is open.
  const toolsChildren = useMemo(
    () =>
      toolsScope === null
        ? []
        : children.filter((child) => child.id === toolsScope).map((child) => ({ id: child.id, phase: childPhase(child.status) })),
    [children, toolsScope],
  );
  // A finished child with a failed tool is also fetched once: the error text only exists on the scan detail endpoint.
  const withFailedTool = useMemo(
    () => new Set(Object.entries(inlineStatuses).filter(([, tools]) => Object.values(tools).some((value) => toolState(value) === 'fail')).map(([id]) => id)),
    [inlineStatuses],
  );
  const missingStatuses = useMemo(() => {
    const wanted = new Map([...visibleChildren, ...toolsChildren].map((child) => [child.id, child]));
    return [...wanted.values()].filter((child) => !inlineStatuses[child.id] || (withFailedTool.has(child.id) && child.phase !== 'running'));
  }, [visibleChildren, toolsChildren, inlineStatuses, withFailedTool]);
  const fetched = useChildToolStatuses(missingStatuses, data.refreshCount);
  const toolStatuses = useMemo<ToolStatusMap>(() => ({ ...fetched.statuses, ...inlineStatuses }), [fetched.statuses, inlineStatuses]);

  const matrixTools = useMemo<MatrixTool[]>(
    () => (bulk?.tools ?? []).map((id) => ({ id, label: getToolDisplayName(id), caption: id.toUpperCase() })),
    [bulk?.tools],
  );

  const summaries = useMemo(() => summariseTargets(children, findings), [children, findings]);
  const groups = useMemo(() => consolidateFindings(findings), [findings]);
  const severityCounts = useMemo(() => countGroups(groups), [groups]);
  const findingsComplete = findings.length >= data.findingsTotal;

  // One checks tally feeds the ring, the stats, the per-tool bars and the targets bar, so they cannot disagree.
  const checks = useMemo(
    () => deriveChecks(children, toolStatuses, matrixTools.map((tool) => tool.id), counts?.total ?? 0),
    [children, toolStatuses, matrixTools, counts?.total],
  );
  const progress = useMonotonic(bulk && counts && view ? deriveProgress(bulk, checks, view) : 0);
  const starting = view === 'queued' || (view === 'running' && checks.done === 0 && Object.keys(toolStatuses).length === 0);
  const checksDone = Math.min(checks.total, Math.max(checks.done, Math.ceil((progress / 100) * checks.total)));
  const targetsDone = Math.max(checks.targetsDone, counts?.finished ?? 0);
  const outcomes = useMemo(() => deriveToolOutcomes(children, toolStatuses, matrixTools.map((tool) => tool.id)), [children, toolStatuses, matrixTools]);
  const toolProgress = useMemo<ToolProgress[]>(
    () =>
      matrixTools.map((tool) => ({
        tool: tool.id,
        label: tool.label,
        total: counts?.total ?? 0,
        finished: checks.perTool[tool.id] ?? 0,
        outcome: outcomes[tool.id] ?? 'skip',
      })),
    [matrixTools, checks, counts?.total, outcomes],
  );
  const finished = view !== null && view !== 'queued' && view !== 'running';
  // What the backend reported for each target that failed or had failing tools: shown in the hero's status tooltip.
  const failures = useMemo(
    () =>
      children
        .map((child) => ({ heading: child.target, entries: describeFailure(child, childPhase(child.status), fetched.errors[child.id], getToolDisplayName) }))
        .filter((group) => group.entries.length > 0),
    [children, fetched.errors],
  );

  const handleStatusChange = async (id: string, status: Finding['status']) => {
    try {
      const updated = await findingsAPI.update(id, { status });
      data.replaceFinding(updated);
      setSelected((prev) => (prev?.finding.id === id ? { ...prev, finding: { ...prev.finding, status } } : prev));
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
      data.refresh();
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

  // Same behaviour as the single-scan Re-scan: queue a new scan with the same targets and tools, then open it.
  const handleRescan = async () => {
    if (isRescanning || !bulk) return;
    if (bulk.org_mismatch) {
      setShowSwitchOrgModal(true);
      return;
    }
    const targets = bulk.targets?.length ? bulk.targets : children.map((child) => child.target);
    if (!targets.length) return;
    setIsRescanning(true);
    setActionError(null);
    try {
      const res = await bulkScansAPI.create({
        targets,
        tools: bulk.tools,
        ...(bulk.options && Object.keys(bulk.options).length ? { options: bulk.options } : {}),
      });
      const newId = res.bulk_scan_id ?? res.id;
      router.push(newId ? `/dashboard/scans/bulk/${newId}` : '/dashboard/scans');
    } catch (err) {
      const msg = extractApiError(err, 'Failed to start rescan');
      const details = extractApiErrorDetails(err);
      logger.error('[BulkScanDetail] Failed to rescan bulk scan', { bulkId, error: details });
      setActionError(msg);
      toast.error(msg, undefined, details.request_id ?? undefined);
    } finally {
      setIsRescanning(false);
    }
  };

  if (data.loading) {
    // Neutral skeleton: the real state (running, done, failed) is unknown until the data arrives, so nothing claims one.
    return (
      <div className="bs-root mx-auto flex w-full min-w-0 max-w-[1680px] flex-col gap-4 pb-20" aria-busy="true" aria-label="Loading bulk scan">
        <h1 className="m-0 flex items-center gap-2.5 text-[22px] font-bold tracking-tight text-[var(--text-primary)]">
          <Layers3 size={22} className="text-[var(--accent-primary)]" aria-hidden />
          Bulk Scan
        </h1>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs">
          <i className="bs-skel block size-32 rounded-full" />
          <div className="grid gap-3">
            <i className="bs-skel block h-3 w-40 rounded-md" />
            <i className="bs-skel block h-6 w-72 max-w-full rounded-md" />
            <i className="bs-skel block h-3 w-56 rounded-md" />
          </div>
        </div>
        {[0, 1].map((row) => (
          <i key={row} className="bs-skel block h-[88px] w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  if (data.fetchError) {
    return (
      <div className="w-full max-w-lg mx-auto my-24 p-8 rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] shadow-xs text-center space-y-4">
        <div className="size-12 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto shadow-2xs">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] m-0">Failed to Load Bulk Scan</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">{data.fetchError}</p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={data.refresh}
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

  if (!bulk || !counts || !view) {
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
          <p className="text-xs text-[var(--text-muted)] mt-1">The requested batch scan job does not exist or has been removed.</p>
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

  const active = isActiveBulkStatus(bulk.status);
  const status = (bulk.status || '').toLowerCase();
  const canCancel = bulk.capabilities?.can_cancel ?? active;
  const canExport = bulk.capabilities?.can_export ?? (status === 'completed' || status === 'failed');
  const average = averageScore(summaries, counts, findingsComplete);

  return (
    <div className="bs-root mx-auto flex w-full min-w-0 max-w-[1680px] flex-col gap-4 pb-20">
      {hasAccountMismatch && !isDismissed && targetEmail && currentEmail && (
        <AccountMismatchBanner
          targetEmail={targetEmail}
          currentEmail={currentEmail}
          isSwitching={isSwitching}
          onSwitchAccount={handleSwitchAccount}
          onDismiss={dismiss}
        />
      )}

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

      <BulkScanHeader
        bulkId={bulkId}
        active={active}
        canExport={canExport}
        canCancel={canCancel}
        isFetching={data.refreshing || data.findingsLoading}
        scheduleId={bulk.schedule_id}
        scheduleLabel={bulk.schedule_label}
        onRefresh={data.refresh}
        onCancelClick={() => setShowCancelConfirm(true)}
        canRescan={!active && (bulk.targets?.length ?? children.length) > 0}
        rescanning={isRescanning}
        onRescan={handleRescan}
      />

      <BulkScanConsole
        view={view}
        starting={starting}
        progress={progress}
        counts={counts}
        checksDone={checksDone}
        checksTotal={checks.total}
        targetsDone={targetsDone}
        issues={groups.length}
        severity={severityCounts}
        error={bulk.error}
        elapsedSeconds={elapsedSeconds(bulk, now)}
        totalTargets={counts.total}
        toolCount={bulk.tools.length}
        tools={toolProgress}
        consolidation={checks.consolidation}
        average={average}
        failures={failures}
        profile={profile}
        panel={
          <BulkScanTargetsPanel
            targets={bulk.targets ?? []}
            childScans={children}
            onSelect={(id) => setRowFocus((previous) => ({ id, seq: (previous?.seq ?? 0) + 1 }))}
          />
        }
      />


      <BulkScanTargets
        childScans={children}
        totalTargets={counts.total}
        finishedTargets={targetsDone}
        progress={progress}
        color={VIEW_COLOR[view]}
        findingsLoaded={data.findingsReady && findingsComplete}
        focus={rowFocus}
        finished={finished}
        starting={starting}
        pendingTargets={active ? (bulk.targets ?? []) : []}
        tools={matrixTools}
        summaries={summaries}
        toolStatuses={toolStatuses}
        toolErrors={fetched.errors}
        register={register}
        onViewTools={setToolsScope}
      />

      {data.findingsError && (
        <ErrorRetryBanner error="Failed to load findings stream." compact showRequestId={false} onRetry={data.refetchFindings} />
      )}

      <BulkScanFindings
        findings={findings}
        findingsTotal={data.findingsTotal}
        findingsReady={data.findingsReady}
        totalTargets={counts.total}
        severityFilter={severityFilter}
        severityCounts={severityCounts}
        severityPartialNote={findingsComplete ? null : `Counts from ${findings.length} of ${data.findingsTotal} loaded findings`}
        onSeverityFilter={setSeverityFilter}
        isLive={data.isLive}
        loading={data.findingsLoading || data.findingsRefreshing}
        onLoadMore={data.loadMoreFindings}
        onSelectFinding={(finding, scope) => setSelected({ finding, scope })}
      />

      {selected && (
        <FindingDetailModal
          finding={selected.finding}
          onClose={() => setSelected(null)}
          onStatusChange={handleStatusChange}
          findingsList={[...selected.scope]}
          onNavigateFinding={(finding) => setSelected((prev) => (prev ? { ...prev, finding } : prev))}
          scopeBanner={
            <BulkFindingScope
              finding={selected.finding}
              scope={selected.scope}
              onNavigate={(finding) => setSelected((prev) => (prev ? { ...prev, finding } : prev))}
            />
          }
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
    </div>
  );
}
