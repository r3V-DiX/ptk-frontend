'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeft,
  Lock,
  Layers,
  Sparkles,
  Download,
  Target,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  AlertTriangle,
  GitCompare,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { ptkClient } from '@/lib/api/client';
import { useAllTargetsGraph } from '@/features/graph/useTargetsGraph';
import { useAuth } from '@/contexts/auth-context';
import { useLinkTarget } from '../api/useThreatModels';
import { parseApiError } from '../api/parseApiError';
import { canLinkTarget, canPublish } from '../utils/roleHelpers';
import type { FreshnessSummary, ThreatModelQualitySummary } from '../types/threatStudio';
const PublishVersionModal = dynamic(
  () => import('./PublishVersionModal').then((m) => m.PublishVersionModal),
  { ssr: false }
);
const TargetLinkModal = dynamic(
  () => import('./TargetLinkModal').then((m) => m.TargetLinkModal),
  { ssr: false }
);
const VersionDiffDrawer = dynamic(
  () => import('./VersionDiffDrawer').then((m) => m.VersionDiffDrawer),
  { ssr: false }
);

interface StudioHeaderProps {
  model: {
    id?: string;
    name?: string;
    target_id?: string | null;
    archetype?: string;
    [key: string]: unknown;
  };
  version: {
    id?: string;
    version_num?: number;
    is_draft?: boolean;
    [key: string]: unknown;
  };
  componentsCount: number;
  threatsCount: number;
  onAutoLayout: () => void;
  onOpenExport: () => void;
  onRefresh: () => void;
  onRevalidate?: () => void;
  isRevalidating?: boolean;
  freshnessSummary?: FreshnessSummary | null;
  qualitySummary?: ThreatModelQualitySummary | null;
  onOpenQuality?: () => void;
}

export function formatArchetype(archetype?: string): string {
  if (!archetype) return 'General Architecture';
  switch (archetype.toLowerCase()) {
    case 'three_tier_web':
      return '3-Tier Web App';
    case 'cloud_native_microservices':
      return 'Cloud-Native Microservices';
    case 'iot_embedded_device':
      return 'IoT / Embedded Device';
    case 'enterprise_corporate_ad':
      return 'Enterprise AD / Corporate';
    default:
      return archetype
        .replace(/[_-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

export function StudioHeader({
  model,
  version,
  componentsCount,
  threatsCount,
  onAutoLayout,
  onOpenExport,
  onRefresh,
  onRevalidate,
  isRevalidating = false,
  freshnessSummary,
  qualitySummary,
  onOpenQuality,
}: StudioHeaderProps) {
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isTargetModalOpen, setIsTargetModalOpen] = useState(false);
  const [isDiffDrawerOpen, setIsDiffDrawerOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [targetError, setTargetError] = useState<string | null>(null);

  const isDraft = Boolean(version?.is_draft);
  const versionNumber = version?.version_num ?? 1;

  const { orgRole, isPlatformAdmin } = useAuth();
  const allowLinkTarget = canLinkTarget(orgRole, isPlatformAdmin) && isDraft;
  const allowPublish = canPublish(orgRole, isPlatformAdmin) && isDraft;

  const { targets, loading: targetsLoading } = useAllTargetsGraph();
  const linkMut = useLinkTarget(model?.id || '');

  const currentTarget = useMemo(() => {
    if (!model?.target_id) return null;
    return targets.find((t) => t.id === model.target_id) || null;
  }, [targets, model?.target_id]);

  const archetypeLabel = useMemo(
    () => formatArchetype(model?.archetype),
    [model?.archetype]
  );

  const handleSaveTarget = async (targetId: string | null) => {
    if (!model?.id) return;
    setTargetError(null);
    try {
      await linkMut.mutateAsync({ target_id: targetId });
      setIsTargetModalOpen(false);
      onRefresh();
    } catch (err) {
      setTargetError(parseApiError(err).message);
    }
  };

  const handleConfirmPublish = async () => {
    if (!model?.id) return;
    setPublishing(true);
    try {
      await ptkClient.post(`/api/v2/threat-models/${model.id}/publish`, {});
      setIsPublishModalOpen(false);
      onRefresh();
    } finally {
      setPublishing(false);
    }
  };

  return (
    <header className={`${TS_SURFACES.card} flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 shrink-0`}>
      {/* 1. Navigation & Metadata Group */}
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/threat-studio"
          className={`${TS_BUTTONS.secondary} h-8 px-2.5 text-xs shrink-0`}
          title="Back to Threat Modeling Hub"
          aria-label="Back to Threat Modeling Hub"
        >
          <ArrowLeft className="size-3.5" />
          <span>Hub</span>
        </Link>

        <div className="h-7 w-px bg-[var(--border-subtle)] shrink-0 hidden sm:block" />

        <div className="min-w-0">
          {/* Title Row with Status Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <h1
              className="text-[15px] font-bold text-[var(--text-primary)] truncate max-w-[220px] sm:max-w-[320px] md:max-w-[420px]"
              title={model?.name || 'Threat Model'}
            >
              {model?.name || 'Threat Model'}
            </h1>

            {/* Version badge + Diff trigger (only interactive when version > 1) */}
            {versionNumber > 1 ? (
              <button
                type="button"
                onClick={() => setIsDiffDrawerOpen(true)}
                aria-label={`Compare version v${versionNumber - 1} to v${versionNumber}`}
                aria-haspopup="dialog"
                aria-expanded={isDiffDrawerOpen}
                title={`Compare changes from v${versionNumber - 1} to v${versionNumber}`}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold font-mono tracking-tight transition-opacity hover:opacity-85 cursor-pointer ${
                  isDraft
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]'
                    : 'bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)]'
                }`}
              >
                {isDraft ? (
                  <span className="size-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                ) : (
                  <Lock className="size-2.5" />
                )}
                <span>v{versionNumber} {isDraft ? '(Draft)' : '(Locked)'}</span>
                <GitCompare className="size-2.5 ml-0.5 opacity-75" />
              </button>
            ) : (
              <span
                title="Publish a baseline version to enable version comparison"
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold font-mono tracking-tight ${
                  isDraft
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]'
                    : 'bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)]'
                }`}
              >
                {isDraft ? (
                  <span className="size-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                ) : (
                  <Lock className="size-2.5" />
                )}
                <span>v{versionNumber} {isDraft ? '(Draft)' : '(Locked)'}</span>
              </span>
            )}

            {/* Archetype badge */}
            <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)]">
              <Layers className="size-2.5 text-[var(--text-muted)]" />
              <span>{archetypeLabel}</span>
            </span>
          </div>

          {/* Sub-row: Counters & Linked Target Pill */}
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mt-0.5 flex-wrap">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
              <span className={TS_TYPOGRAPHY.monoMetric}>{componentsCount}</span>
              <span>{componentsCount === 1 ? 'node' : 'nodes'}</span>
            </span>

            <span>•</span>

            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
              <ShieldAlert className="size-3 text-[var(--sev-high)]" />
              <span className={TS_TYPOGRAPHY.monoMetric}>{threatsCount}</span>
              <span>{threatsCount === 1 ? 'threat' : 'threats'}</span>
            </span>

            <span>•</span>

            {/* Linked Target Scope Pill */}
            {currentTarget ? (
              <button
                type="button"
                onClick={() => {
                  if (allowLinkTarget) {
                    setTargetError(null);
                    setIsTargetModalOpen(true);
                  }
                }}
                disabled={!allowLinkTarget}
                title={
                  !isDraft
                    ? 'Cannot change target scope on a locked baseline snapshot'
                    : allowLinkTarget
                    ? `Linked Target: ${currentTarget.host}. Click to change.`
                    : 'Viewer role cannot modify linked target scope'
                }
                className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-subtle)]/70 border border-[var(--accent-border)]/70 px-2 py-0.5 text-[11px] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-75"
              >
                <Target className="size-3 text-[var(--accent-primary)] shrink-0" />
                <span className="truncate max-w-[140px] font-medium">
                  {currentTarget.name || currentTarget.host}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (allowLinkTarget) {
                    setTargetError(null);
                    setIsTargetModalOpen(true);
                  }
                }}
                disabled={!allowLinkTarget}
                title={
                  !isDraft
                    ? 'Cannot link target scope on a locked baseline snapshot'
                    : allowLinkTarget
                    ? 'Link an asset target to this threat model'
                    : 'Viewer role cannot modify linked target scope'
                }
                className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--border-default)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Target className="size-3" />
                <span>Link Target</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Action Controls Toolbar */}
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <button
          type="button"
          onClick={onAutoLayout}
          className={`${TS_BUTTONS.secondary} h-8 px-3 text-xs`}
          title="Arrange diagram using ELK compound hierarchical layout"
        >
          <Sparkles className="size-3.5 text-[var(--accent-primary-text)]" />
          <span>Auto-Layout</span>
        </button>

        {Boolean(model?.target_id) && onRevalidate && (
          <button
            type="button"
            onClick={onRevalidate}
            disabled={isRevalidating}
            className={`${
              freshnessSummary?.has_stale_or_expired
                ? 'inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold px-3 h-8 bg-[var(--sev-medium-subtle)] text-[var(--sev-medium)] border border-[var(--sev-medium-border)] hover:bg-[var(--sev-medium-subtle)]/80 transition-all cursor-pointer'
                : `${TS_BUTTONS.secondary} h-8 px-3 text-xs`
            }`}
            title={
              freshnessSummary?.has_stale_or_expired
                ? `${freshnessSummary.stale_count + freshnessSummary.expired_count} components have stale/expired evidence. Click to revalidate against latest scan.`
                : 'Revalidate architecture components against latest target scan'
            }
          >
            {freshnessSummary?.has_stale_or_expired ? (
              <AlertTriangle className="size-3.5 text-[var(--sev-medium)]" />
            ) : (
              <RefreshCw className={`size-3.5 ${isRevalidating ? 'animate-spin' : ''}`} />
            )}
            <span>
              {isRevalidating
                ? 'Revalidating...'
                : freshnessSummary?.has_stale_or_expired
                  ? `Revalidate (${freshnessSummary.stale_count + freshnessSummary.expired_count} Stale)`
                  : 'Revalidate'}
            </span>
          </button>
        )}

        {qualitySummary && onOpenQuality && (
          <button
            type="button"
            onClick={onOpenQuality}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold px-2.5 h-8 border transition-all cursor-pointer ${
              qualitySummary.quality_score >= 85
                ? 'bg-[var(--status-success)]/10 text-[var(--status-success)] border-[var(--status-success)]/30 hover:bg-[var(--status-success)]/20'
                : qualitySummary.quality_score >= 70
                ? 'bg-[var(--status-warning)]/10 text-[var(--status-warning)] border-[var(--status-warning)]/30 hover:bg-[var(--status-warning)]/20'
                : 'bg-[var(--status-error)]/10 text-[var(--status-error)] border-[var(--status-error)]/30 hover:bg-[var(--status-error)]/20'
            }`}
            title={`Threat Model Quality: ${qualitySummary.quality_score}/100. Evaluated Coverage: ${qualitySummary.coverage_percentage}%. ${qualitySummary.total_gaps} coverage gaps.`}
          >
            <ShieldCheck className="size-3.5" />
            <span>Quality: {qualitySummary.quality_score}%</span>
            {qualitySummary.total_gaps > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-black/20">
                {qualitySummary.total_gaps} gaps
              </span>
            )}
          </button>
        )}

        <div className="h-6 w-px bg-[var(--border-subtle)] mx-0.5 hidden sm:block" />

        <button
          type="button"
          onClick={onOpenExport}
          className={`${TS_BUTTONS.secondary} h-8 px-3 text-xs`}
          title="Export Open Threat Model (OTM) or Executive PDF Report"
        >
          <Download className="size-3.5" />
          <span>Export</span>
        </button>

        {isDraft && (
          <button
            type="button"
            onClick={() => setIsPublishModalOpen(true)}
            disabled={!allowPublish || publishing}
            title={
              allowPublish
                ? 'Freeze this draft as an immutable baseline snapshot'
                : 'Only admins and owners can publish threat model versions'
            }
            className={`${TS_BUTTONS.primary} h-8 px-3 text-xs`}
          >
            <Lock className="size-3.5" />
            <span>Publish Version</span>
          </button>
        )}
      </div>

      {/* 3. In-App Modals */}
      <PublishVersionModal
        isOpen={isPublishModalOpen}
        versionNum={versionNumber}
        componentsCount={componentsCount}
        threatsCount={threatsCount}
        isSubmitting={publishing}
        onClose={() => setIsPublishModalOpen(false)}
        onConfirm={handleConfirmPublish}
      />

      <TargetLinkModal
        isOpen={isTargetModalOpen}
        currentTargetId={model?.target_id || null}
        targets={targets}
        isLoadingTargets={targetsLoading}
        isSubmitting={linkMut.isPending}
        error={targetError}
        onClose={() => setIsTargetModalOpen(false)}
        onSave={handleSaveTarget}
      />

      <VersionDiffDrawer
        isOpen={isDiffDrawerOpen}
        modelId={model?.id || ''}
        baseVersion={versionNumber > 1 ? versionNumber - 1 : 1}
        targetVersion={versionNumber}
        isDraft={isDraft}
        onClose={() => setIsDiffDrawerOpen(false)}
      />
    </header>
  );
}

