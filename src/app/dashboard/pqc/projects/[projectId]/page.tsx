'use client';
// Path: src/app/dashboard/pqc/projects/[projectId]/page.tsx
// PQC Project Detail: Targets (URL/TLS, repo, ZIP, cert), Scan trigger & live status, Diffs & Exports.

import React, { useState } from 'react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Play,
  Trash2,
  RefreshCw,
  Square,
  ExternalLink,
  ShieldCheck,
  Settings,
} from 'lucide-react';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import {
  useCancelPqcScan,
  useDeletePqcProject,
  useDeletePqcTarget,
  usePqcProject,
  usePqcScans,
  usePqcTargets,
  useTriggerPqcScan,
} from '@/features/pqc/hooks';
import {
  PqcCreateProjectModal,
  PqcDiffPanel,
  PqcExportButtons,
  PqcLockedPreview,
  PqcTargetForms,
} from '@/features/pqc/components';
import { extractApiError } from '@/lib/utils/api-error';
import { StatusBadge } from '@/components/ui/status/StatusBadge';

const POLICY_PACK_LABELS: Record<string, string> = {
  nist_ir_8547: 'NIST IR 8547',
  cnsa_2_0: 'NSA CNSA 2.0',
  india_dst_2026: 'India DST 2026',
};

const DATA_SENSITIVITY_LABELS: Record<string, string> = {
  confidential: 'Confidential',
  restricted: 'Restricted',
  internal: 'Internal',
};

const EXPOSURE_LEVEL_LABELS: Record<string, string> = {
  internet_facing: 'Internet Facing',
  device: 'Device / Embedded',
  internal: 'Internal Network',
};

const STAGE_LABELS: Record<string, string> = {
  queued: 'Queued',
  discovering: 'Discovering Assets',
  scanning: 'Scanning',
  analyzing: 'Analyzing Results',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

function formatMetaLabel(value: string, map: Record<string, string>): string {
  return (
    map[value] ??
    value
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

export default function PqcProjectDetailPage() {
  const { isEntitled, isLoading } = useEntitlement('pqc');
  if (isLoading) {
    return (
      <div className="p-12 flex items-center justify-center">
        <div className="size-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
      </div>
    );
  }
  if (!isEntitled) return <PqcLockedPreview />;
  return <PqcProjectDetailContent />;
}

function PqcProjectDetailContent() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params?.projectId ?? '';

  const [activeTab, setActiveTab] = useState<'targets' | 'scans' | 'diffs'>('targets');
  const [actionError, setActionError] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  const { data: project, isLoading: projectLoading, error: projectError } = usePqcProject(projectId);
  const { data: targetsData, isLoading: targetsLoading } = usePqcTargets(projectId);
  const { data: scansData, isLoading: scansLoading, refetch: refetchScans } = usePqcScans(projectId);

  const triggerScan = useTriggerPqcScan(projectId);
  const deleteTarget = useDeletePqcTarget(projectId);
  const cancelScan = useCancelPqcScan(projectId);
  const deleteProject = useDeletePqcProject();

  const targets = targetsData?.items ?? [];
  const scans = scansData?.items ?? [];

  const handleTriggerScan = async (targetId: string) => {
    setActionError('');
    try {
      await triggerScan.mutateAsync(targetId);
      setActiveTab('scans');
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to trigger scan.'));
    }
  };

  const handleDeleteTarget = async (targetId: string) => {
    setActionError('');
    try {
      await deleteTarget.mutateAsync(targetId);
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to remove target.'));
    }
  };

  const handleCancelScan = async (scanId: string) => {
    setActionError('');
    try {
      await cancelScan.mutateAsync(scanId);
    } catch (err) {
      setActionError(extractApiError(err, 'Failed to cancel scan.'));
    }
  };

  const handleDeleteProject = async () => {
    setActionError('');
    try {
      await deleteProject.mutateAsync(projectId);
      setDeleteModalOpen(false);
      router.push('/dashboard/pqc');
    } catch (err) {
      setDeleteModalOpen(false);
      setActionError(extractApiError(err, 'Failed to delete project.'));
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Breadcrumb & Header */}
      <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-5 py-4 shadow-2xs flex flex-col gap-3">
        <Link
          href="/dashboard/pqc"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] no-underline w-fit"
        >
          <ArrowLeft size={13} />
          <span>Back to PQC Projects</span>
        </Link>

        {projectLoading ? (
          <SkeletonContainer label="Loading project" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton width={36} height={36} radius={8} />
              <div className="space-y-2">
                <Skeleton width={180} height={18} />
                <Skeleton width={260} height={12} />
              </div>
            </div>
            <Skeleton width={116} height={32} radius={8} />
          </SkeletonContainer>
        ) : projectError ? (
          <div className="text-xs text-rose-700 dark:text-rose-400">{extractApiError(projectError, 'Failed to load project.')}</div>
        ) : project ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  {project.name}
                </h1>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-secondary)]">
                    Standard: {formatMetaLabel(project.policy_pack_id, POLICY_PACK_LABELS)}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-secondary)]">
                    {formatMetaLabel(project.data_sensitivity, DATA_SENSITIVITY_LABELS)} Data
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-secondary)]">
                    {formatMetaLabel(project.exposure_level, EXPOSURE_LEVEL_LABELS)}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-secondary)]">
                    {project.secrecy_lifetime_years}y Data Protection
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Settings size={13} />
                <span>Edit Settings</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-700 dark:text-rose-400 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Delete Project</span>
              </button>
              <button
                type="button"
                onClick={() => refetchScans()}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Refresh Scans</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {actionError && (
        <div className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
          {actionError}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2">
        {[
          { key: 'targets', label: `Targets & Upload (${targets.length})` },
          { key: 'scans', label: `Scans & Exports (${scans.length})` },
          { key: 'diffs', label: 'Scan-to-Scan Diffs' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as 'targets' | 'scans' | 'diffs')}
            className={`h-8 px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === t.key
                ? 'bg-indigo-600 text-white'
                : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'targets' && (
        <div className="flex flex-col gap-5">
          <PqcTargetForms projectId={projectId} onScanStarted={() => setActiveTab('scans')} />

          <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
            <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">Configured Targets</h2>
              <span className="text-xs text-[var(--text-muted)] font-mono">{targets.length} active</span>
            </div>

            {targetsLoading ? (
              <SkeletonContainer label="Loading targets" className="divide-y divide-[var(--border-subtle)]">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2">
                        <Skeleton width={56} height={18} radius={4} />
                        <Skeleton width={150} height={14} />
                      </div>
                      <Skeleton width={220} height={11} />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton width={88} height={32} radius={8} />
                      <Skeleton width={32} height={32} radius={8} />
                    </div>
                  </div>
                ))}
              </SkeletonContainer>
            ) : targets.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--text-muted)]">
                No targets configured yet. Add an endpoint, Git repository, or ZIP archive above.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {targets.map((target) => (
                  <div key={target.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                          {target.type}
                        </span>
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {target.label}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[var(--text-muted)] mt-1 m-0 truncate">
                        {target.location}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={triggerScan.isPending}
                        onClick={() => handleTriggerScan(target.id)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                      >
                        <Play size={12} className="fill-current" />
                        <span>Run Scan</span>
                      </button>
                      <button
                        type="button"
                        disabled={deleteTarget.isPending}
                        onClick={() => handleDeleteTarget(target.id)}
                        className="inline-flex items-center justify-center size-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-rose-500/10 hover:text-rose-700 dark:hover:text-rose-400 text-[var(--text-muted)] cursor-pointer"
                        title="Remove target"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'scans' && (
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden">
          <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">Scan History & Live Status</h2>
            <span className="text-xs text-[var(--text-muted)] font-mono">
              Auto-polls every 3s while active
            </span>
          </div>

          {scansLoading ? (
            <SkeletonContainer label="Loading scans" className="divide-y divide-[var(--border-subtle)]">
              {[0, 1, 2].map((i) => (
                <div key={i} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <Skeleton width={76} height={20} radius={999} />
                      <Skeleton width={140} height={14} />
                    </div>
                    <Skeleton width={180} height={11} />
                  </div>
                  <Skeleton width={96} height={30} radius={8} />
                </div>
              ))}
            </SkeletonContainer>
          ) : scans.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No scans run yet. Trigger a scan from the Targets tab or upload a certificate.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {scans.map((scan) => (
                <div key={scan.id} className="px-5 py-4 flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <StatusBadge status={scan.status} />
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {scan.source}
                        </span>
                        {scan.stage && (
                          <span className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-secondary)]">
                            {formatMetaLabel(scan.stage, STAGE_LABELS)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {new Date(scan.created_at).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {(scan.status === 'queued' || scan.status === 'running') && (
                        <button
                          type="button"
                          onClick={() => handleCancelScan(scan.id)}
                          className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                        >
                          <Square size={11} />
                          <span>Cancel</span>
                        </button>
                      )}
                      <Link
                        href={`/dashboard/pqc/scans/${scan.id}?projectId=${encodeURIComponent(projectId)}`}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white no-underline"
                      >
                        <span>View Results</span>
                        <ExternalLink size={12} />
                      </Link>
                    </div>
                  </div>

                  {scan.status === 'completed' && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between flex-wrap gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                        Download Reports:
                      </span>
                      <PqcExportButtons
                        projectId={projectId}
                        scanId={scan.id}
                        compact
                        onError={(msg) => setActionError(msg)}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'diffs' && <PqcDiffPanel projectId={projectId} scans={scans} />}

      <PqcCreateProjectModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        project={project ?? null}
      />

      {deleteModalOpen && project && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl overflow-hidden p-5 flex flex-col gap-4">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">Delete PQC Project?</h2>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 mb-0">
                Are you sure you want to delete <span className="font-semibold text-[var(--text-primary)]">{project.name}</span>? All scans and findings in this project will be permanently removed.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                disabled={deleteProject.isPending}
                onClick={() => setDeleteModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteProject.isPending}
                onClick={() => void handleDeleteProject()}
                className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {deleteProject.isPending ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
