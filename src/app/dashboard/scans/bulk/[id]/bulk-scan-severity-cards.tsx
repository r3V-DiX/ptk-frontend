'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-severity-cards.tsx
// Findings filter for the toolbar: one dropdown holding the target options and, below them, the stacked bar and one
// option per severity. Counts use the effective severity.

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { SEVERITY_COLOR, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { SEVERITY_CONFIG, SEV_ORDER } from '@/lib/utils/severity';

interface BulkSeverityFilterProps {
  counts: SeverityCounts;
  severityFilter: string;
  /** Shown when the counts come from only part of the findings. */
  partialNote: string | null;
  onSeverityFilter: (severity: string) => void;
  /** Targets to filter by; the target section is hidden unless there are at least two. */
  targets: readonly { id: string; label: string }[];
  targetFilter: string;
  onTargetFilter: (target: string) => void;
}

export function BulkSeverityFilter({ counts, severityFilter, partialNote, onSeverityFilter, targets, targetFilter, onTargetFilter }: BulkSeverityFilterProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState(360);
  const total = SEV_ORDER.reduce((sum, key) => sum + counts[key], 0);
  const active = SEV_ORDER.find((key) => key === severityFilter);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    // Keep the panel inside the viewport: it scrolls on its own instead of stretching the page.
    const fit = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (rect) setMaxHeight(Math.max(200, Math.min(420, window.innerHeight - rect.bottom - 20)));
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', fit, true);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('scroll', fit, true);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const choose = (key: string) => onSeverityFilter(key);
  const showTargets = targets.length > 1;
  const activeTarget = showTargets ? targets.find((target) => target.id === targetFilter) : undefined;
  const activeCount = (active ? 1 : 0) + (activeTarget ? 1 : 0);

  return (
    <div ref={rootRef} className="relative max-sm:flex-1">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`bs-pill inline-flex h-10 w-full cursor-pointer items-center gap-2 rounded-full border bg-[var(--bg-card)] px-4 text-[13px] font-medium text-[var(--text-primary)] shadow-2xs transition-[border-color,background-color] hover:bg-[var(--bg-elevated)] ${
          activeCount > 0 ? 'border-[var(--accent-primary)]' : 'border-[var(--border-default)]'
        }`}
      >
        <SlidersHorizontal size={15} className="text-[var(--text-muted)]" aria-hidden />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="inline-grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--accent-primary)] px-1 text-[11px] font-bold tabular-nums text-white">{activeCount}</span>
        )}
        <ChevronDown size={15} className={`ml-auto text-[var(--text-muted)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <div
          role="group"
          aria-label="Filter findings"
          style={{ maxHeight }}
          className="bs-fp absolute right-0 top-[calc(100%+6px)] z-30 flex w-[264px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-lg max-sm:left-0 max-sm:right-auto"
        >
          <div className="bs-fp-scroll min-h-0 flex-1 overflow-y-auto p-1.5">
          {showTargets && (
            <div className="mb-2 border-b border-[var(--border-subtle)] pb-1.5">
              <div className="mb-1 flex items-center justify-between px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                Target
                {activeTarget && (
                  <button type="button" onClick={() => onTargetFilter('all')} className="cursor-pointer border-0 bg-transparent text-[11px] font-semibold normal-case tracking-normal text-[var(--accent-primary)]">
                    Clear
                  </button>
                )}
              </div>
              <div className="max-h-[112px] overflow-y-auto">
                {[{ id: 'all', label: `All targets (${targets.length})` }, ...targets].map((target) => {
                  const selected = targetFilter === target.id || (target.id === 'all' && !activeTarget);
                  return (
                    <button
                      key={target.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onTargetFilter(target.id)}
                      className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)]"
                    >
                      <span className="min-w-0 flex-1 truncate">{target.label}</span>
                      <Check size={14} className={selected ? 'text-[var(--accent-primary)]' : 'opacity-0'} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mb-1 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Severity</div>
          <div className="mx-2.5 mb-1.5 flex h-2 gap-[3px] overflow-hidden rounded-[6px] bg-[var(--border-subtle)]" aria-hidden>
            {SEV_ORDER.filter((key) => counts[key] > 0).map((key) => (
              <i
                key={key}
                className="block h-full rounded-[3px] transition-[flex-grow] duration-1000"
                style={{ flexGrow: counts[key], flexBasis: 0, backgroundColor: SEVERITY_COLOR[key] }}
              />
            ))}
          </div>

          <button
            type="button"
            aria-pressed={!active}
            onClick={() => choose('all')}
            className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <span className="size-[9px]" aria-hidden />
            All severities
            <b className="ml-auto tabular-nums">{total}</b>
            <Check size={14} className={active ? 'opacity-0' : 'text-[var(--accent-primary)]'} aria-hidden />
          </button>

          {SEV_ORDER.map((key) => {
            const selected = severityFilter === key;
            const count = counts[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(selected ? 'all' : key)}
                className={`flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] font-medium hover:bg-[var(--bg-elevated)] ${
                  count === 0 && !selected ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                }`}
              >
                <i className="size-[9px] shrink-0 rounded-[3px]" style={{ backgroundColor: SEVERITY_COLOR[key] }} aria-hidden />
                {SEVERITY_CONFIG[key].label}
                <b className="ml-auto tabular-nums">{count}</b>
                <Check size={14} className={selected ? 'text-[var(--accent-primary)]' : 'opacity-0'} aria-hidden />
              </button>
            );
          })}

          {partialNote && <p className="m-0 mt-2 px-1 text-xs text-[var(--text-muted)]">{partialNote}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
