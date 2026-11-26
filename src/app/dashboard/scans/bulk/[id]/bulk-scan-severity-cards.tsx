'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-severity-cards.tsx
// Severity filter for the findings toolbar: a dropdown holding the stacked bar and one option per severity.
// Counts use the effective severity.

import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { SEVERITY_COLOR, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { SEVERITY_CONFIG, SEV_ORDER } from '@/lib/utils/severity';

interface BulkSeverityFilterProps {
  counts: SeverityCounts;
  severityFilter: string;
  /** Shown when the counts come from only part of the findings. */
  partialNote: string | null;
  onSeverityFilter: (severity: string) => void;
}

export function BulkSeverityFilter({ counts, severityFilter, partialNote, onSeverityFilter }: BulkSeverityFilterProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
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
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const choose = (key: string) => {
    onSeverityFilter(key);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative max-sm:flex-1">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-11 w-full cursor-pointer items-center gap-2 rounded-xl border bg-[var(--bg-card)] px-3.5 text-sm text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] ${
          active ? 'border-[var(--accent-primary)]' : 'border-[var(--border-default)]'
        }`}
      >
        {active ? (
          <i className="size-[9px] shrink-0 rounded-[3px]" style={{ backgroundColor: SEVERITY_COLOR[active] }} aria-hidden />
        ) : null}
        <span className="font-medium">{active ? SEVERITY_CONFIG[active].label : 'All severities'}</span>
        <span className="tabular-nums text-[var(--text-muted)]">{active ? counts[active] : total}</span>
        <ChevronDown size={15} className={`ml-auto text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Filter by severity"
          className="absolute right-0 top-[calc(100%+6px)] z-30 w-[290px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 shadow-lg max-sm:left-0 max-sm:right-auto"
        >
          <div className="mb-3 flex h-2.5 gap-[3px] overflow-hidden rounded-[6px] bg-[var(--border-subtle)]" aria-hidden>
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
            role="option"
            aria-selected={!active}
            onClick={() => choose('all')}
            className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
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
                role="option"
                aria-selected={selected}
                onClick={() => choose(selected ? 'all' : key)}
                className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-[13px] font-medium hover:bg-[var(--bg-elevated)] ${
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
      )}
    </div>
  );
}
