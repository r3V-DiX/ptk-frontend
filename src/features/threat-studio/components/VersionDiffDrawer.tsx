'use client';

import React from 'react';
import { X, GitCompare, PlusCircle, MinusCircle, RefreshCw, Loader2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES } from '../constants/theme';
import { useVersionDiff, useDriftMerge } from '../api/useThreatModels';

interface VersionDiffDrawerProps {
  isOpen: boolean;
  modelId: string;
  baseVersion: number;
  targetVersion: number;
  isDraft: boolean;
  onClose: () => void;
}

export function VersionDiffDrawer({
  isOpen,
  modelId,
  baseVersion,
  targetVersion,
  isDraft,
  onClose,
}: VersionDiffDrawerProps) {
  const { data, isLoading, isError } = useVersionDiff(modelId, baseVersion, targetVersion, isOpen && baseVersion !== targetVersion);
  const driftMerge = useDriftMerge(modelId);

  if (!isOpen) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="diff-drawer-title" className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className={`${TS_SURFACES.card} w-full max-w-md h-full border-l border-[var(--border-subtle)] p-6 flex flex-col gap-4 overflow-y-auto`}>
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <GitCompare className="size-4 text-[var(--accent-primary-text)]" />
            <h2 id="diff-drawer-title" className="text-sm font-bold text-[var(--text-primary)]">
              Version Diff (v{baseVersion} → v{targetVersion})
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="size-4" />
          </button>
        </div>

        {baseVersion === targetVersion && (
          <p className="text-xs text-[var(--text-muted)]">Publish a baseline version to compare changes across versions.</p>
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="size-4 animate-spin" /> Computing diff...
          </div>
        )}

        {isError && (
          <p className="text-xs text-[var(--sev-critical-text)]">Failed to load version diff.</p>
        )}

        {data && (
          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[var(--text-secondary)]">Components</h3>
              {data.added_components.map((c: string) => (
                <div key={`add-${c}`} className="flex items-center gap-1.5 text-[var(--status-success)]">
                  <PlusCircle className="size-3.5 shrink-0" /> {c}
                </div>
              ))}
              {data.removed_components.map((c: string) => (
                <div key={`rem-${c}`} className="flex items-center gap-1.5 text-[var(--sev-critical-text)]">
                  <MinusCircle className="size-3.5 shrink-0" /> {c}
                </div>
              ))}
              {data.added_components.length === 0 && data.removed_components.length === 0 && (
                <p className="text-[var(--text-muted)]">No component changes.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="font-semibold text-[var(--text-secondary)]">Threats</h3>
              {data.added_threats.map((t: string, i: number) => (
                <div key={`add-t-${i}`} className="flex items-center gap-1.5 text-[var(--status-success)]">
                  <PlusCircle className="size-3.5 shrink-0" /> {t}
                </div>
              ))}
              {data.removed_threats.map((t: string, i: number) => (
                <div key={`rem-t-${i}`} className="flex items-center gap-1.5 text-[var(--sev-critical-text)]">
                  <MinusCircle className="size-3.5 shrink-0" /> {t}
                </div>
              ))}
              {data.added_threats.length === 0 && data.removed_threats.length === 0 && (
                <p className="text-[var(--text-muted)]">No threat changes.</p>
              )}
            </div>
          </div>
        )}

        {isDraft && (
          <div className="mt-auto pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => driftMerge.mutate()}
              disabled={driftMerge.isPending}
              className={`${TS_BUTTONS.secondary} w-full`}
            >
              {driftMerge.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
              Merge Target Scan Drift
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
