'use client';
// Path: src/app/dashboard/pqc/page.tsx
// PQC Projects & Readiness Overview page, gated by PTK 'pqc' entitlement.

import React, { useState } from 'react';
import Link from 'next/link';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Plus, RefreshCw, ArrowRight, Clock, Globe } from 'lucide-react';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { usePqcProjects } from '@/features/pqc/hooks';
import { PqcLockedPreview, PqcCreateProjectModal } from '@/features/pqc/components';
import { extractApiError } from '@/lib/utils/api-error';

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
  const { data, isLoading, error, refetch, isFetching } = usePqcProjects(true);

  const projects = data?.items ?? [];

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Header */}
      <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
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
              <RefreshCw size={13} className={isFetching ? 'animate-spin text-indigo-400' : 'text-[var(--text-muted)]'} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus size={13} />
              <span>New Project</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {extractApiError(error, 'Failed to load PQC projects.')}
        </div>
      )}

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
          <div className="size-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <ShieldCheck size={22} />
          </div>
          <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">No PQC projects yet</h2>
          <p className="text-xs text-[var(--text-muted)] max-w-md m-0">
            Create a PQC readiness project to configure your data secrecy lifetime, add TLS endpoints, Git repositories, or certificates, and generate CycloneDX 1.6 CBOMs.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus size={14} />
            <span>Create First PQC Project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/dashboard/pqc/projects/${project.id}`}
              className="group rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500/40 p-5 flex flex-col justify-between gap-4 transition-all no-underline shadow-2xs"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-indigo-400 transition-colors m-0">
                    {project.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-mono text-[10px] font-semibold uppercase shrink-0">
                    {project.policy_pack_id.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)] mt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                    <Globe size={11} />
                    {project.exposure_level.replace(/_/g, ' ')}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                    <Clock size={11} />
                    Secrecy: {project.secrecy_lifetime_years}y / Migration: {project.migration_time_years}y
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs">
                <span className="text-[var(--text-muted)] capitalize">
                  {project.data_sensitivity} data
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-indigo-400 group-hover:translate-x-0.5 transition-transform">
                  <span>Open Workspace</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <PqcCreateProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(id) => router.push(`/dashboard/pqc/projects/${id}`)}
      />
    </div>
  );
}
