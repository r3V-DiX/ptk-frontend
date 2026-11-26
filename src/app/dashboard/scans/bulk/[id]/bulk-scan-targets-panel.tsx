'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-targets-panel.tsx
// Targets panel on the right of the hero: every target of the batch with its kind and live status dot. The list scrolls
// inside the panel, so the hero keeps its height however many targets there are.

import React, { useMemo, useState } from 'react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { childPhase, targetKind, type ChildPhase, type TargetKind } from './bulk-scan-model';

const PAGE = 50;

const KIND_LABEL: Record<TargetKind, string> = { domain: 'Domain', ip: 'IPv4', ipv6: 'IPv6', url: 'URL' };

const PHASE_LABEL: Record<ChildPhase, string> = {
  queued: 'Queued',
  running: 'Running',
  done: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

const PHASE_COLOR: Record<ChildPhase, string> = {
  queued: 'var(--text-muted)',
  running: 'var(--accent-primary)',
  done: 'var(--status-success)',
  failed: 'var(--status-error)',
  cancelled: 'var(--text-muted)',
};

interface BulkScanTargetsPanelProps {
  targets: readonly string[];
  childScans: readonly ChildScanSummary[];
  /** A click on a target scrolls to and highlights its row in the Targets section. */
  onSelect: (scanId: string) => void;
}

export function BulkScanTargetsPanel({ targets, childScans, onSelect }: BulkScanTargetsPanelProps) {
  const [limit, setLimit] = useState(PAGE);
  const childByTarget = useMemo(() => new Map(childScans.map((child) => [child.target.toLowerCase(), child])), [childScans]);
  const list = targets.length > 0 ? targets : childScans.map((child) => child.target);
  const shown = list.slice(0, limit);
  const remaining = list.length - shown.length;

  return (
    <aside aria-label="Batch targets" className="bs-tp min-w-0">
      <div className="bs-tp-in">
        <div className="bs-tp-scroll">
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
                    title={`${target} · ${status}`}
                    className="grid w-full cursor-pointer grid-cols-[3.25rem_minmax(0,1fr)_8px] items-center gap-2.5 rounded-[9px] px-2 py-1.5 text-left transition-[background-color,transform] duration-300 hover:translate-x-0.5 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-primary)] disabled:cursor-default disabled:hover:translate-x-0 disabled:hover:bg-transparent"
                  >
                    <span className="text-[11px] text-[var(--text-muted)]">{KIND_LABEL[targetKind(target)]}</span>
                    <span className="min-w-0 truncate font-mono text-[11.5px] font-medium text-[var(--text-primary)]">{target}</span>
                    <i
                      className={`size-2 rounded-full ${phase === 'running' ? 'bs-row-live' : ''}`}
                      style={{ backgroundColor: phase ? PHASE_COLOR[phase] : 'var(--border-default)' }}
                      role="img"
                      aria-label={status}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          {remaining > 0 && (
            <button type="button" onClick={() => setLimit((current) => current + PAGE)} className="bs-tp-more w-full">
              Show more · {remaining} remaining
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
