'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-targets.tsx
// Targets matrix. While scanning: one row per target, one column per tool (a thin strip when there are many tools).
// Once finished: Target, Tool results, Findings, Scan details, Score. Large batches render in pages of rows.

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import { BulkTargetRow, PENDING_PREFIX, type MatrixTool } from './bulk-target-row';
import type { TargetSummary } from './bulk-scan-model';
import type { ToolErrorMap, ToolStatusMap } from './use-child-tool-statuses';
import { onSpotlightMove, useFitsWidth } from './use-page-utils';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const PAGE_ROWS = 25;
/** Widths in px of the fixed columns beside the tool columns, and of one tool column, row padding and column gap. */
const WIDE_FIXED = 200 + 128 + 44 + 30 + 24;
const TOOL_COLUMN = 38;
const COLUMN_GAP = 8;
/** Width the tool-coverage column needs beside the fixed ones. */
const STRIP_COLUMN = 260;
/** Above this many tools, a live row shows one thin segment per tool: cells would wrap badly. */
const MAX_CELLS = 8;

/** A row click on the targets panel: which child to show, and a counter so the same target can be asked for twice. */
export interface RowFocus {
  id: string;
  seq: number;
}

interface BulkScanTargetsProps {
  childScans: readonly ChildScanSummary[];
  totalTargets: number;
  finishedTargets: number;
  /** The page's one progress value (0-100) and the colour of the current state. */
  progress: number;
  color: string;
  findingsLoaded: boolean;
  focus: RowFocus | null;
  /** The bulk scan is over: tool coverage and a linked row instead of live cells. */
  finished: boolean;
  /** True while the scan is starting: queued cells shimmer. */
  starting: boolean;
  /** Targets from the bulk record whose child scan may not exist yet; shown as queued rows meanwhile. */
  pendingTargets: readonly string[];
  tools: readonly MatrixTool[];
  summaries: ReadonlyMap<string, TargetSummary>;
  toolStatuses: ToolStatusMap;
  toolErrors: ToolErrorMap;
  register: (el: HTMLElement, id: string) => () => void;
  /** Open Tool results for one child scan, or for all of them. */
  onViewTools: (scope: string) => void;
}

export function BulkScanTargets({
  childScans,
  totalTargets,
  finishedTargets,
  progress,
  color,
  findingsLoaded,
  focus,
  finished,
  starting,
  pendingTargets,
  tools,
  summaries,
  toolStatuses,
  toolErrors,
  register,
  onViewTools,
}: BulkScanTargetsProps) {
  const reduceMotion = useReducedMotion();
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE_ROWS);
  const [open, setOpen] = useState(true);
  const [handledFocus, setHandledFocus] = useState(0);
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const strip = !finished && tools.length > MAX_CELLS;
  const mode = finished ? 'done' : strip ? 'strip' : 'cells';
  const wide = useFitsWidth(body, WIDE_FIXED + (strip ? STRIP_COLUMN : tools.length * (TOOL_COLUMN + COLUMN_GAP)));

  // A click on the targets panel shows that row: clear the filter and page far enough to render it.
  if (focus && focus.seq !== handledFocus) {
    setHandledFocus(focus.seq);
    setOpen(true);
    setSearch('');
    setLimit((current) => Math.max(current, childScans.findIndex((scan) => scan.id === focus.id) + 1));
  }

  useEffect(() => {
    if (!focus) return;
    const row = document.getElementById(`bs-row-${focus.id}`);
    if (!row) return;
    row.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    row.classList.remove('bs-hit');
    void row.offsetWidth;
    row.classList.add('bs-hit');
    const clear = window.setTimeout(() => row.classList.remove('bs-hit'), 1800);
    return () => window.clearTimeout(clear);
  }, [focus, reduceMotion]);

  // Targets without a child scan yet are shown as queued rows, so the table is alive from the first frame.
  const rows = useMemo(() => {
    if (pendingTargets.length === 0) return childScans;
    const known = new Set(childScans.map((scan) => scan.target.toLowerCase()));
    const waiting = pendingTargets
      .filter((target) => !known.has(target.toLowerCase()))
      .map((target, index): ChildScanSummary => ({ id: `${PENDING_PREFIX}${index}`, bulk_scan_id: '', target, status: 'QUEUED', findings_count: 0, tools: [] }));
    return waiting.length === 0 ? childScans : [...childScans, ...waiting];
  }, [childScans, pendingTargets]);

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query ? rows.filter((scan) => scan.target.toLowerCase().includes(query)) : rows;
  }, [rows, search]);

  if (rows.length === 0) return null;
  const shown = matches.slice(0, limit);

  return (
    <section
      aria-label="Targets"
      style={{ '--d': 2, '--bs-m': tools.length, '--c': color } as React.CSSProperties}
      data-open={open ? '' : undefined}
      className="bs-rv bs-tg-sec rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:p-5"
    >
      <div className="bs-tg-head flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="bs-targets-body"
          onClick={() => setOpen((value) => !value)}
          className="bs-tg-toggle"
        >
          <span className="bs-tg-chev" aria-hidden>
            <ChevronDown size={15} />
          </span>
          <h3 className="m-0 text-sm font-semibold text-[var(--text-primary)]">Targets</h3>
          <small className="text-[12.5px] font-normal text-[var(--text-muted)]">
            {finishedTargets} of {totalTargets} finished
          </small>
          <span className="bs-ph-bar" aria-hidden>
            <i style={{ transform: `scaleX(${progress / 100})` }} />
          </span>
          <span className="hidden items-center gap-3 text-[11.5px] font-normal text-[var(--text-muted)] lg:flex" aria-hidden>
            {[['Done', 'var(--status-success)'], ['Running', 'var(--accent-primary)'], ['Failed', 'var(--status-error)']].map(([label, color]) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <i className="size-2 rounded-full" style={{ backgroundColor: color }} />
                {label}
              </span>
            ))}
          </span>
          <span className="bs-tg-hint" aria-hidden>
            <span className="bs-tg-hint-t">{open ? 'Hide' : 'Show'} targets</span>
          </span>
        </button>
        <label className="bs-tg-search relative ml-auto w-full sm:w-80" data-open={open ? '' : undefined}>
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setLimit(PAGE_ROWS);
            }}
            placeholder="Filter by host…"
            aria-label="Filter targets by host"
            data-no-focus-outline
            className="h-10 w-full rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] pl-11 pr-4 text-sm shadow-2xs transition-[border-color,box-shadow] duration-200 hover:border-[var(--text-faint)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:shadow-[0_0_0_3px_var(--accent-subtle)] focus:outline-none"
          />
        </label>
      </div>

      <div id="bs-targets-body" className="bs-collapse" data-open={open ? '' : undefined} inert={!open}>
        <div className="bs-collapse-in">
          <div className="pt-3">
      <div ref={setBody} data-mode={mode} data-compact={!finished && !wide} data-starting={starting} className="bs-mx">
        <div className="bs-mx-head" aria-hidden>
          <span>Target</span>
          {finished || strip ? (
            <span>Tool results</span>
          ) : (
            tools.map((tool) => (
              <span key={tool.id} className="bs-th" title={tool.label}>
                {tool.caption}
              </span>
            ))
          )}
          <span className="text-right">Findings</span>
          {finished ? (
            <>
              <span>Scan details</span>
              <span className="text-right">Score</span>
            </>
          ) : (
            <>
              <span className="text-right">Score</span>
              <span />
            </>
          )}
        </div>

        <div className="grid gap-1.5" onPointerMove={onSpotlightMove}>
          {shown.map((scan) => (
            <BulkTargetRow
              key={scan.id}
              scan={scan}
              summary={summaries.get(scan.id)}
              toolStatuses={toolStatuses[scan.id]}
              toolErrors={toolErrors[scan.id]}
              tools={tools}
              findingsLoaded={findingsLoaded}
              finished={finished}
              strip={strip}
              register={register}
              onViewTools={onViewTools}
            />
          ))}
          {matches.length === 0 && (
            <p className="m-0 py-10 text-center text-sm text-[var(--text-muted)]">No targets matched &ldquo;{search}&rdquo;</p>
          )}
        </div>
      </div>

      {matches.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((current) => current + PAGE_ROWS)}
          className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[13px] font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)]"
        >
          Show more · {pluralise(matches.length - limit, 'target')} remaining
        </button>
      )}
      {rows.length < totalTargets && (
        <p className="m-0 mt-2 text-xs text-[var(--text-muted)]">
          {rows.length} of {totalTargets} targets loaded.
        </p>
      )}
          </div>
        </div>
      </div>
    </section>
  );
}
