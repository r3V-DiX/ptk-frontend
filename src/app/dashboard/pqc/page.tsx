'use client';
// Path: src/app/dashboard/pqc/page.tsx
// PQC Projects & Readiness Overview page, gated by PTK 'pqc' entitlement.

import React, { useState } from 'react';
import Link from 'next/link';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Plus, RefreshCw, ArrowRight, Clock, Globe, Pencil, Activity, Trash2, AlertTriangle } from 'lucide-react';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { usePqcProjects, usePqcScans, usePqcScanReadiness, useDeletePqcProject } from '@/features/pqc/hooks';
import type { PqcProject } from '@/features/pqc/types';
import { PqcLockedPreview, PqcCreateProjectModal } from '@/features/pqc/components';
import { extractApiError } from '@/lib/utils/api-error';

const POLICY_PACK_LABELS: Record<string, string> = {
  nist_ir_8547: 'NIST IR 8547',
  cnsa_2_0: 'NSA CNSA 2.0',
  india_dst_2026: 'India DST 2026',
};

const EXPOSURE_LEVEL_LABELS: Record<string, string> = {
  internet_facing: 'Internet Facing',
  device: 'Device / Embedded',
  internal: 'Internal Network',
};

const DATA_SENSITIVITY_LABELS: Record<string, string> = {
  confidential: 'Confidential',
  restricted: 'Restricted',
  internal: 'Internal',
};

function formatLabel(value: string, labels: Record<string, string>): string {
  return labels[value] ?? value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function PqcOverviewPage() {
  const { isEntitled, isLoading } = useEntitlement('pqc');

  if (isLoading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-3">
        <div className="size-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin" />
        <span className="text-xs font-medium text-[var(--text-muted)]">Verifying PQC entitlement...</span>
      </div>
    );
  }

  if (!isEntitled) {
    return <PqcLockedPreview />;
  }

  return <PqcProjectsContent />;
}

function PqcProjectsContent() {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PqcProject | null>(null);
  const [deletingProject, setDeletingProject] = useState<PqcProject | null>(null);
  const [deleteError, setDeleteError] = useState('');
  const { data, isLoading, error, refetch, isFetching } = usePqcProjects(true);
  const deleteProjectMutation = useDeletePqcProject();

  const projects = data?.items ?? [];

  const openCreateModal = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const openEditModal = (project: PqcProject) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const openDeleteModal = (project: PqcProject) => {
    setDeleteError('');
    setDeletingProject(project);
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    setDeleteError('');
    try {
      await deleteProjectMutation.mutateAsync(deletingProject.id);
      setDeletingProject(null);
    } catch (err) {
      setDeleteError(extractApiError(err, 'Failed to delete PQC project.'));
      setDeletingProject(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Header */}
      <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
              <ShieldCheck size={16} strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                  PQC Readiness
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                  {data?.total ?? projects.length} Project{(data?.total ?? projects.length) !== 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate hidden sm:block">
                Inventory cryptographic assets, assess Harvest-Now-Decrypt-Later exposure, and migrate to NIST PQC standards.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={isFetching ? 'animate-spin text-indigo-700 dark:text-indigo-400' : 'text-[var(--text-muted)]'} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus size={13} />
              <span>New Project</span>
            </button>
          </div>
        </div>
      </div>

      {(error || deleteError) && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
          {deleteError || extractApiError(error, 'Failed to load PQC projects.')}
        </div>
      )}

      {/* How PQC Readiness Works */}
      <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3 sm:px-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
            How PQC Readiness Works
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-xs text-[var(--text-secondary)]">
            <div className="flex items-center gap-2">
              <span className="size-5 rounded-full bg-indigo-500/15 border border-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                1
              </span>
              <span>Create Project &amp; Set Compliance</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-5 rounded-full bg-indigo-500/15 border border-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                2
              </span>
              <span>Add &amp; Scan Websites, Code, or Certs</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="size-5 rounded-full bg-indigo-500/15 border border-indigo-500/25 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                3
              </span>
              <span>Review Risks &amp; Export Reports</span>
            </div>
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <SkeletonContainer label="Loading PQC projects" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Skeleton width={140} height={18} />
                <Skeleton width={64} height={22} radius={999} />
              </div>
              <Skeleton width="80%" height={12} />
              <Skeleton width="100%" height={34} radius={8} />
            </div>
          ))}
        </SkeletonContainer>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-10 text-center flex flex-col items-center gap-3">
          <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-400 flex items-center justify-center">
            <ShieldCheck size={22} />
          </div>
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">No PQC projects yet</h2>
          <p className="text-xs text-[var(--text-muted)] max-w-md m-0">
            Create a PQC readiness project to configure your data secrecy lifetime, add TLS endpoints, Git repositories, or certificates, and generate CycloneDX 1.6 CBOMs.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus size={14} />
            <span>Create First PQC Project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <PqcProjectCard
              key={project.id}
              project={project}
              onEdit={openEditModal}
              onDelete={openDeleteModal}
            />
          ))}
        </div>
      )}

      <PqcCreateProjectModal
        open={modalOpen}
        project={editingProject}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onCreated={(id) => router.push(`/dashboard/pqc/projects/${id}`)}
        onUpdated={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
      />

      {deletingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={16} />
              </div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">Delete PQC Project?</h2>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                Are you sure you want to delete <span className="font-semibold text-[var(--text-primary)]">{deletingProject.name}</span>? All scans and findings in this project will be permanently removed.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={deleteProjectMutation.isPending}
                  onClick={() => setDeletingProject(null)}
                  className="h-9 px-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleteProjectMutation.isPending}
                  onClick={handleConfirmDelete}
                  className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {deleteProjectMutation.isPending ? 'Deleting...' : 'Delete Project'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getScanStatusBadge(totalScans: number, latestStatus?: string) {
  if (totalScans === 0) {
    return {
      label: 'No scans yet',
      className: 'bg-slate-500/10 border-slate-500/20 text-slate-700 dark:text-slate-300',
    };
  }
  if (latestStatus === 'running' || latestStatus === 'queued') {
    return {
      label: 'Running',
      className: 'bg-sky-500/15 border-sky-500/30 text-sky-700 dark:text-sky-400',
    };
  }
  if (latestStatus === 'failed') {
    return {
      label: 'Failed',
      className: 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-400',
    };
  }
  if (latestStatus === 'completed') {
    return {
      label: 'Completed',
      className: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400',
    };
  }
  return {
    label: latestStatus ?? 'Unknown',
    className: 'bg-slate-500/10 border-slate-500/20 text-slate-700 dark:text-slate-300',
  };
}

function getReadinessBadgeClass(score: number): string {
  if (score >= 80) {
    return 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400';
  }
  if (score >= 50) {
    return 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300';
  }
  return 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-400';
}

function PqcProjectCard({
  project,
  onEdit,
  onDelete,
}: {
  project: PqcProject;
  onEdit: (project: PqcProject) => void;
  onDelete: (project: PqcProject) => void;
}) {
  const { data: scansData } = usePqcScans(project.id);
  const scans = scansData?.items ?? [];
  const totalScans = scansData?.total ?? scans.length;
  const latestScan = scans[0];
  const latestCompleted = scans.find((s) => s.status === 'completed');

  const { data: readiness } = usePqcScanReadiness(
    project.id,
    latestCompleted?.id ?? '',
    Boolean(latestCompleted?.id),
  );

  const score = readiness?.readiness_score ?? readiness?.score;
  const grade = readiness?.grade;
  const statusBadge = getScanStatusBadge(totalScans, latestScan?.status);

  return (
    <Link
      href={`/dashboard/pqc/projects/${project.id}`}
      className="group rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500/40 p-5 flex flex-col justify-between gap-4 transition-all no-underline shadow-2xs"
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors m-0">
            {project.name}
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-semibold">
              {formatLabel(project.policy_pack_id, POLICY_PACK_LABELS)}
            </span>
            <button
              type="button"
              title="Edit project settings"
              aria-label={`Edit ${project.name} settings`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEdit(project);
              }}
              className="p-1 rounded-md border border-transparent hover:border-[var(--border-default)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              title="Delete project"
              aria-label={`Delete ${project.name}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete(project);
              }}
              className="p-1 rounded-md border border-transparent hover:border-rose-500/30 hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-700 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <Globe size={11} />
            {formatLabel(project.exposure_level, EXPOSURE_LEVEL_LABELS)}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            <Clock size={11} />
            Protects data for {project.secrecy_lifetime_years}y • {project.migration_time_years}y upgrade window
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-medium ${statusBadge.className}`}>
            <Activity size={11} />
            {totalScans > 0 ? `${totalScans} scan${totalScans === 1 ? '' : 's'} • ${statusBadge.label}` : statusBadge.label}
          </span>
          {typeof score === 'number' && (
            <span className={`inline-flex items-center px-2 py-0.5 rounded border font-semibold ${getReadinessBadgeClass(score)}`}>
              {Math.round(score)}%{grade ? ` • Grade ${grade}` : ''}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs">
        <span className="text-[var(--text-muted)]">
          {formatLabel(project.data_sensitivity, DATA_SENSITIVITY_LABELS)} data
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
          <span>Open Workspace</span>
          <ArrowRight size={13} />
        </span>
      </div>
    </Link>
  );
}
