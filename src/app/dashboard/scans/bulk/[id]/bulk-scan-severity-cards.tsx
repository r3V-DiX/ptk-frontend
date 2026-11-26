'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-severity-cards.tsx
// Findings filter for the toolbar: one dropdown holding the target options and, below them, the stacked bar and one
// option per severity. Counts use the effective severity.

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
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

const chip =
  'inline-flex h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97]';
const chipIdle = 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--text-faint)] hover:bg-[var(--bg-elevated)]';
const chipOn = 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--accent-primary)]';

export function BulkSeverityFilter({ counts, severityFilter, partialNote, onSeverityFilter, targets, targetFilter, onTargetFilter }: BulkSeverityFilterProps) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ up: boolean; maxHeight: number }>({ up: false, maxHeight: 420 });
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const total = SEV_ORDER.reduce((sum, key) => sum + counts[key], 0);
  const active = SEV_ORDER.find((key) => key === severityFilter);
  const showTargets = targets.length > 1;
  const activeTarget = showTargets ? targets.find((target) => target.id === targetFilter) : undefined;
  const activeCount = (active ? 1 : 0) + (activeTarget ? 1 : 0);

  // Opens downward, flips above the button when the panel does not fit below, and only scrolls as a last resort.
  const fit = () => {
    const rect = rootRef.current?.getBoundingClientRect();
    const panel = panelRef.current;
    if (!rect || !panel) return;
    const below = window.innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const natural = panel.scrollHeight + 6;
    const up = natural > below && above > below;
    const maxHeight = Math.round(Math.max(160, (up ? above : below) - 6));
    setPlace((current) => (current.up === up && current.maxHeight === maxHeight ? current : { up, maxHeight }));
  };

  useLayoutEffect(() => {
    if (open) fit();
  });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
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

  const reset = () => {
    onSeverityFilter('all');
    onTargetFilter('all');
  };

  return (
    <div ref={rootRef} className="relative max-sm:flex-1">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        data-no-focus-outline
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
          ref={panelRef}
          role="group"
          aria-label="Filter findings"
          data-up={place.up ? '' : undefined}
          style={{ maxHeight: place.maxHeight }}
          className={`bs-fp absolute right-0 z-30 w-[288px] max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 shadow-lg max-sm:left-0 max-sm:right-auto ${
            place.up ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]'
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">Filter findings</span>
            {activeCount > 0 && (
              <button type="button" onClick={reset} className="cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-[var(--accent-primary)] hover:underline">
                Reset
              </button>
            )}
          </div>

          {showTargets && (
            <section aria-label="Target" className="mb-3">
              <h4 className="m-0 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Target</h4>
              <div className="flex flex-wrap gap-1.5">
                {[{ id: 'all', label: 'All' }, ...targets].map((target) => {
                  const selected = target.id === 'all' ? !activeTarget : targetFilter === target.id;
                  return (
                    <button
                      key={target.id}
                      type="button"
                      aria-pressed={selected}
                      title={target.label}
                      onClick={() => onTargetFilter(target.id)}
                      className={`${chip} ${selected ? chipOn : chipIdle}`}
                    >
                      <span className="truncate">{target.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <section aria-label="Severity">
            <h4 className="m-0 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Severity</h4>
            <div className="mb-2 flex h-1.5 gap-[3px] overflow-hidden rounded-full bg-[var(--border-subtle)]" aria-hidden>
              {SEV_ORDER.filter((key) => counts[key] > 0).map((key) => (
                <i
                  key={key}
                  className="block h-full rounded-full transition-[flex-grow] duration-1000"
                  style={{ flexGrow: counts[key], flexBasis: 0, backgroundColor: SEVERITY_COLOR[key] }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" aria-pressed={!active} onClick={() => onSeverityFilter('all')} className={`${chip} ${!active ? chipOn : chipIdle}`}>
                All
                <b className="tabular-nums">{total}</b>
              </button>
              {SEV_ORDER.map((key) => {
                const selected = severityFilter === key;
                const count = counts[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSeverityFilter(selected ? 'all' : key)}
                    className={`${chip} ${selected ? chipOn : chipIdle} ${count === 0 && !selected ? '!text-[var(--text-muted)]' : ''}`}
                  >
                    <i className="size-2 shrink-0 rounded-full" style={{ backgroundColor: SEVERITY_COLOR[key] }} aria-hidden />
                    {SEVERITY_CONFIG[key].label}
                    <b className="tabular-nums">{count}</b>
                  </button>
                );
              })}
            </div>
          </section>

          {partialNote && <p className="m-0 mt-2.5 text-xs text-[var(--text-muted)]">{partialNote}</p>}
        </div>
      )}
    </div>
  );
}
