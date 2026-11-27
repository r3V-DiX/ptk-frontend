'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Share2,
  Lock,
  Layers,
  Sparkles,
  Download,
  CheckCircle,
} from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { ptkClient } from '@/lib/api/client';
import { useAllTargetsGraph } from '@/features/graph/useTargetsGraph';
import { useAuth } from '@/contexts/auth-context';
import { useLinkTarget } from '../api/useThreatModels';
import { parseApiError } from '../api/parseApiError';
import { canLinkTarget, canPublish } from '../utils/roleHelpers';

interface StudioHeaderProps {
  model: any;
  version: any;
  componentsCount: number;
  threatsCount: number;
  onAutoLayout: () => void;
  onOpenExport: () => void;
  onRefresh: () => void;
}

export function StudioHeader({
  model,
  version,
  componentsCount,
  threatsCount,
  onAutoLayout,
  onOpenExport,
  onRefresh,
}: StudioHeaderProps) {
  const [publishing, setPublishing] = useState(false);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState(model?.target_id || '');
  const [linkError, setLinkError] = useState<string | null>(null);

  const { orgRole, isPlatformAdmin } = useAuth();
  const allowLinkTarget = canLinkTarget(orgRole, isPlatformAdmin);
  const allowPublish = canPublish(orgRole, isPlatformAdmin);
  const { targets } = useAllTargetsGraph();
  const linkMut = useLinkTarget(model?.id || '');

  const handleLinkTarget = async () => {
    if (!selectedTargetId || !model?.id) return;
    setLinkError(null);
    try {
      await linkMut.mutateAsync({ target_id: selectedTargetId });
      setShowLinkPicker(false);
      onRefresh();
    } catch (err) {
      setLinkError(parseApiError(err).message);
    }
  };

  const handlePublish = async () => {
    if (!confirm('Publish and freeze this draft version as an immutable snapshot?')) return;
    setPublishing(true);
    try {
      await ptkClient.post(`/api/v2/threat-models/${model.id}/publish`, {});
      onRefresh();
    } finally {
      setPublishing(false);
    }
  };

  return (
    <header className={`${TS_SURFACES.card} flex flex-wrap items-center justify-between gap-3 px-4 py-3 shrink-0`}>
      <div className="flex items-center gap-3">
        <Link href="/threat-studio" className={TS_BUTTONS.secondary}>
          <ArrowLeft className="size-4" />
          Hub
        </Link>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[16px] font-bold text-[var(--text-primary)]">
              {model.name}
            </h1>
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                version.is_draft
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)]'
                  : 'bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)]'
              }`}
            >
              v{version.version_num} {version.is_draft ? '(Draft)' : '(Locked)'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] mt-0.5">
            <span className="font-mono text-[11px]">{model.archetype}</span>
            <span>•</span>
            <span className={`${TS_TYPOGRAPHY.monoMetric} text-[11px]`}>
              {componentsCount} nodes
            </span>
            <span>•</span>
            <span className={`${TS_TYPOGRAPHY.monoMetric} text-[11px]`}>
              {threatsCount} threats
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={onAutoLayout}
          className={TS_BUTTONS.secondary}
          title="Hierarchical compound graph layout"
        >
          <Sparkles className="size-3.5 text-[var(--accent-primary-text)]" />
          Auto-Layout
        </button>

        <button
          type="button"
          onClick={() => {
            setLinkError(null);
            setShowLinkPicker(!showLinkPicker);
          }}
          className={TS_BUTTONS.secondary}
        >
          {model?.target_id ? 'Change Target' : 'Link Target'}
        </button>

        {showLinkPicker && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Select target to link"
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              className={`${TS_SURFACES.input} py-1 text-xs`}
            >
              <option value="">Select target...</option>
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name ? `${t.name} (${t.host})` : t.host}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleLinkTarget}
              disabled={!selectedTargetId || linkMut.isPending}
              className={TS_BUTTONS.primary}
            >
              {linkMut.isPending ? 'Saving...' : 'Save'}
            </button>
          </div>
        )}

        {linkError && (
          <span role="alert" className="text-xs text-red-400">
            {linkError}
          </span>
        )}

        <button
          type="button"
          onClick={onOpenExport}
          className={TS_BUTTONS.secondary}
        >
          <Download className="size-3.5" />
          Export
        </button>

        {version.is_draft && (
          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className={TS_BUTTONS.primary}
          >
            <Lock className="size-3.5" />
            {publishing ? 'Publishing...' : 'Publish Version'}
          </button>
        )}
      </div>
    </header>
  );
}
