'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-targets-panel.tsx
// Every target in the batch, from the bulk record's own list (not the truncated child list). A dot shows each target's
// scan status once its child scan is known; clicking a target jumps to its row in the matrix.

import React, { useMemo, useState } from 'react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { getAssetTypeLabel } from '@/features/assets/shared/utils';
import TypeBadge from '@/components/targets/TypeBadge';
import { useMediaQuery } from '@/hooks/use-media-query';
import { childPhase, targetKind, type ChildPhase, type TargetKind } from './bulk-scan-model';

const PAGE = 50;
const COLLAPSED = 5;

const PHASE_LABEL: Record<ChildPhase, string> = {
  queued: 'Queued',
  running: 'Running',
  done: 'Done',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

const PHASE_COLOR: Record<ChildPhase, string> = {
  queued: 'var(--text-muted)',
  running: 'var(--accent-primary)',
  done: 'var(--status-success)',
  failed: 'var(--status-error)',
  cancelled: 'color-mix(in srgb, var(--text-muted) 50%, transparent)',
};

interface BulkScanTargetsPanelProps {
  targets: readonly string[];
  childScans: readonly ChildScanSummary[];
  onSelect: (childId: string) => void;
}

export function BulkScanTargetsPanel({ targets, childScans, onSelect }: BulkScanTargetsPanelProps) {
  const stacked = useMediaQuery('(max-width: 1099px)');
  const [expanded, setExpanded] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const childByTarget = useMemo(() => new Map(childScans.map((scan) => [scan.target.toLowerCase(), scan])), [childScans]);
  const kinds = useMemo(() => {
    const counts = new Map<TargetKind, number>();
    for (const target of targets) {
      const kind = targetKind(target);
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    return [...counts];
  }, [targets]);

  if (targets.length === 0) return null;

  const collapsed = stacked && !expanded;
  const shown = collapsed ? targets.slice(0, COLLAPSED) : targets.slice(0, limit);
  const remaining = targets.length - shown.length;

  return (
    <aside
      aria-label="Batch targets"
      className="bs-tp min-w-0"
    >
      <div className="bs-tp-in">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <h3 className="m-0 text-[13px] font-semibold text-[var(--text-primary)]">Targets</h3>
          <b className="rounded-full bg-[var(--accent-subtle)] px-2 text-[11.5px] font-bold tabular-nums text-[var(--accent-primary)]">{targets.length}</b>
          {kinds.length > 1 && (
            <span className="ml-auto flex flex-wrap gap-1.5">
              {kinds.map(([kind, count]) => (
                <span key={kind} className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-[7px] py-px text-[11px] tabular-nums text-[var(--text-muted)]">
                  {getAssetTypeLabel(kind)} {count}
                </span>
              ))}
            </span>
          )}
        </div>

        <div className="bs-tp-scroll mt-2.5">
          <ul className="m-0 grid list-none content-start gap-0.5 p-0 pr-1">
            {shown.map((target, index) => {
              const child = childByTarget.get(target.toLowerCase());
              const phase = child ? childPhase(child.status) : null;
              const status = phase ? PHASE_LABEL[phase] : 'Status not loaded';
              return (
                <li key={`${target}-${index}`} className="bs-tp-item" style={{ '--d': Math.min(index, 8) } as React.CSSProperties}>
                  <button
                    type="button"
                    disabled={!child}
                    onClick={() => child && onSelect(child.id)}
                    className="grid w-full cursor-pointer grid-cols-[3.25rem_minmax(0,1fr)_8px] items-start gap-2.5 rounded-[9px] px-2 py-[7px] text-left transition-[background-color,transform] duration-300 hover:translate-x-0.5 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] disabled:cursor-default disabled:hover:translate-x-0 disabled:hover:bg-transparent"
                  >
                    <span className="flex justify-center">
                      <TypeBadge type={targetKind(target)} size="md" />
                    </span>
                    <span className="min-w-0 pt-0.5 font-mono text-xs font-medium leading-snug text-[var(--text-primary)] [overflow-wrap:anywhere]">{target}</span>
                    <i
                      title={status}
                      className={`mt-[7px] size-2 rounded-full ${phase === 'running' ? 'bs-row-live' : ''}`}
                      style={{ backgroundColor: phase ? PHASE_COLOR[phase] : 'var(--border-default)' }}
                    />
                    <span className="sr-only">{status}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!collapsed && remaining > 0 && (
            <button type="button" onClick={() => setLimit((current) => current + PAGE)} className="bs-tp-more">
              Show more · {remaining} remaining
            </button>
          )}
        </div>

        {stacked && targets.length > COLLAPSED && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              setExpanded((open) => !open);
              setLimit(PAGE);
            }}
            className="bs-tp-more mt-2"
          >
            {expanded ? 'Show fewer' : `Show all ${targets.length}`}
          </button>
        )}
      </div>
    </aside>
  );
}
