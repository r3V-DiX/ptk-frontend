'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-tool-results.tsx
// Tool results: a modal dialog (a bottom sheet on small screens) listing every tool of a finished bulk scan for one
// target or, aggregated, for all of them. Built on the native <dialog>, so focus is trapped, Esc closes it and focus
// returns to the opener.

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, LoaderCircle, Minus, Search, X, type LucideIcon } from 'lucide-react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import { aggregateTools, isChildLive, TOOL_GROUPS, type TargetSummary, type ToolAggregate, type ToolGroup } from './bulk-scan-model';
import type { MatrixTool } from './bulk-target-row';
import type { ToolStatusMap } from './use-child-tool-statuses';

/** Search only earns its place once the list is long. */
const SEARCH_FROM = 10;

export const ALL_TARGETS = 'all';

const GROUP: Record<ToolGroup, { label: string; icon: LucideIcon; tone: string; word: string }> = {
  failed: { label: 'Failed', icon: X, tone: 'var(--status-error)', word: 'Failed' },
  running: { label: 'In progress', icon: LoaderCircle, tone: 'var(--accent-primary)', word: 'Running' },
  succeeded: { label: 'Succeeded', icon: Check, tone: 'var(--status-success)', word: 'Passed' },
  notRun: { label: 'Not run', icon: Minus, tone: 'var(--text-muted)', word: 'Not run' },
};

function countFor(row: ToolAggregate): number {
  return { failed: row.failed, running: row.running, succeeded: row.passed, notRun: row.notRun }[row.group];
}

/** Status text for one tool: "Failed" for a single target, "Failed on 2 of 2" across several. */
function statusText(row: ToolAggregate): string {
  const { word } = GROUP[row.group];
  return row.targets > 1 ? `${word} on ${countFor(row)} of ${row.targets}` : word;
}

interface BulkToolResultsProps {
  /** A child scan id, or ALL_TARGETS. */
  scope: string;
  tools: readonly MatrixTool[];
  scans: readonly ChildScanSummary[];
  toolStatuses: ToolStatusMap;
  /** Children whose request completed, and children whose last request failed. */
  settled: ReadonlySet<string>;
  failed: ReadonlySet<string>;
  summaries: ReadonlyMap<string, TargetSummary>;
  /** True once every finding is loaded, so a per-tool findings count is real. */
  findingsLoaded: boolean;
  onScope: (scope: string) => void;
  onRetry: (ids: string[]) => void;
  onClose: () => void;
}

export function BulkToolResults({ scope, tools, scans, toolStatuses, settled, failed, summaries, findingsLoaded, onScope, onRetry, onClose }: BulkToolResultsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();
  const [query, setQuery] = useState('');
  const [toggled, setToggled] = useState<{ scope: string; open: Partial<Record<ToolGroup, boolean>> }>({ scope, open: {} });

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const opener = document.activeElement;
    if (!el.open) el.showModal();
    // The dialog itself takes focus: it is announced by its title and no control shows a ring on open.
    el.focus();
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  const scoped = useMemo(() => (scope === ALL_TARGETS ? scans : scans.filter((scan) => scan.id === scope)), [scans, scope]);
  const loaded = useMemo(() => scoped.filter((scan) => Boolean(toolStatuses[scan.id]) || settled.has(scan.id)), [scoped, toolStatuses, settled]);
  const hasRows = loaded.length > 0;
  const unavailable = scoped.filter((scan) => !loaded.includes(scan) && failed.has(scan.id));
  const waiting = scoped.length - loaded.length - unavailable.length;

  const rows = useMemo(
    () =>
      aggregateTools(
        tools.map((tool) => tool.id),
        loaded.map((scan) => ({
          statuses: toolStatuses[scan.id],
          live: isChildLive(scan.status),
          findings: findingsLoaded ? (summaries.get(scan.id)?.tools ?? new Map()) : null,
        })),
      ),
    [tools, loaded, toolStatuses, findingsLoaded, summaries],
  );

  const labels = useMemo(() => new Map(tools.map((tool) => [tool.id, tool.label])), [tools]);
  const searching = query.trim().length > 0;
  const needle = query.trim().toLowerCase();
  const visible = searching ? rows.filter((row) => `${labels.get(row.id)} ${row.id}`.toLowerCase().includes(needle)) : rows;
  // Nothing is claimed about tools until at least one target's statuses are in.
  const grouped = (hasRows ? TOOL_GROUPS : []).map((group) => ({ group, items: visible.filter((row) => row.group === group) })).filter(({ items }) => items.length > 0);
  const totals = Object.fromEntries(TOOL_GROUPS.map((group) => [group, rows.filter((row) => row.group === group).length])) as Record<ToolGroup, number>;

  // Failed and in-progress tools are open; the rest start closed unless nothing more urgent is listed above them.
  const urgent = totals.failed + totals.running > 0;
  const firstGroup = grouped[0]?.group;
  const isOpen = (group: ToolGroup) =>
    searching || ((toggled.scope === scope ? toggled.open[group] : undefined) ?? (group === 'failed' || group === 'running' || (!urgent && group === firstGroup)));

  const summary = [
    `${totals.succeeded} of ${tools.length} passed`,
    totals.failed > 0 && `${totals.failed} failed`,
    totals.running > 0 && `${totals.running} in progress`,
    totals.notRun > 0 && `${totals.notRun} not run`,
  ].filter(Boolean).join(' · ');

  const scanName = scope === ALL_TARGETS ? null : scoped[0]?.target;

  return (
    <dialog
      ref={dialog}
      className="bs-tr"
      tabIndex={-1}
      aria-labelledby={titleId}
      onClose={onClose}
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <header className="grid gap-3 px-4 pb-3 pt-4 sm:px-5">
        <div className="flex items-center gap-3">
          <h2 id={titleId} className="m-0 min-w-0 flex-1 text-base font-bold tracking-tight text-[var(--text-primary)]">Tool results</h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close tool results"
            className="-mr-1.5 grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <X size={16} aria-hidden />
          </button>
        </div>
        {scans.length > 1 ? (
          <label className="block">
            <span className="sr-only">Target</span>
            <select
              value={scope}
              onChange={(event) => {
                setQuery('');
                onScope(event.target.value);
              }}
              className="h-10 w-full cursor-pointer rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 text-[13px] text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <option value={ALL_TARGETS}>All targets ({scans.length})</option>
              {scans.map((scan) => (
                <option key={scan.id} value={scan.id}>{scan.target}</option>
              ))}
            </select>
          </label>
        ) : (
          <p className="m-0 -mt-1 text-[12.5px] text-[var(--text-muted)] [overflow-wrap:anywhere]">{scanName ?? scans[0]?.target}</p>
        )}
      </header>

      <div className="bs-tr-body">
        {hasRows && (
          <p className="m-0 mb-3 inline-flex rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]" aria-live="polite">
            {summary}
            {loaded.length < scoped.length && ` · based on ${loaded.length} of ${pluralise(scoped.length, 'target')}`}
          </p>
        )}

        {hasRows && tools.length > SEARCH_FROM && (
          <label className="relative mb-3 block">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
            <span className="sr-only">Search tools</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tools…"
              className="h-10 w-full rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)] pl-8 pr-2.5 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </label>
        )}

        {!hasRows && waiting > 0 && (
          <div aria-busy="true">
            <span className="sr-only" role="status">Loading tool results</span>
            <div className="grid gap-2">
              {[0, 1, 2, 3, 4].map((line) => (
                <div key={line} className="bs-skel h-9 rounded-lg" />
              ))}
            </div>
          </div>
        )}

        {unavailable.length > 0 && (
          <div role="alert" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[10px] border border-[color-mix(in_srgb,var(--status-error)_30%,var(--border-subtle))] bg-[color-mix(in_srgb,var(--status-error)_6%,var(--bg-card))] px-3 py-2.5 text-[12.5px] text-[var(--text-primary)]">
            <span className="min-w-0 flex-1">
              {hasRows ? `Could not load ${pluralise(unavailable.length, 'target')}.` : 'Could not load tool results.'}
            </span>
            <button
              type="button"
              onClick={() => onRetry(unavailable.map((scan) => scan.id))}
              className="h-7 shrink-0 cursor-pointer rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              Retry
            </button>
          </div>
        )}

        {hasRows && waiting > 0 && (
          <p className="m-0 mb-3 text-xs text-[var(--text-muted)]" role="status">Loading {pluralise(waiting, 'more target')}…</p>
        )}

        {hasRows && tools.length === 0 && <p className="m-0 py-8 text-center text-sm text-[var(--text-muted)]">Nothing to show.</p>}
        {hasRows && tools.length > 0 && grouped.length === 0 && (
          <p className="m-0 py-8 text-center text-sm text-[var(--text-muted)]">No tools match your search.</p>
        )}

        <div className="grid gap-3">
          {grouped.map(({ group, items }) => {
            const { label, icon: Icon, tone } = GROUP[group];
            const open = isOpen(group);
            const listId = `${titleId}-${group}`;
            const heading = (
              <>
                <span style={{ color: group === 'failed' ? tone : undefined }}>{label}</span>
                <b className="font-semibold tabular-nums">{items.length}</b>
              </>
            );
            return (
              <section key={group} aria-label={label}>
                <h3 className="m-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  {searching ? (
                    <span className="flex items-center gap-2 py-1">{heading}</span>
                  ) : (
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-controls={listId}
                      onClick={() => setToggled((current) => ({ scope, open: { ...(current.scope === scope ? current.open : {}), [group]: !open } }))}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-md py-1 text-left uppercase tracking-[inherit] text-inherit focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                    >
                      {heading}
                      <ChevronDown size={14} aria-hidden className={`ml-auto transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </h3>
                {open && (
                  <ul id={listId} className="m-0 mt-1.5 grid list-none gap-1 p-0">
                    {items.map((row, position) => (
                      <li
                        key={row.id}
                        className="bs-tr-row grid min-h-10 grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5"
                        style={{ '--i': Math.min(position, 10), ...(group === 'failed' ? { borderColor: 'color-mix(in srgb, var(--status-error) 30%, var(--border-subtle))' } : {}) } as React.CSSProperties}
                      >
                        <span className="grid size-[22px] place-items-center rounded-full" style={{ color: tone, backgroundColor: `color-mix(in srgb, ${tone} 14%, transparent)` }}>
                          <Icon size={12} strokeWidth={2.6} aria-hidden className={group === 'running' ? 'animate-spin' : undefined} />
                        </span>
                        <span className="min-w-0 text-[13px] font-medium text-[var(--text-primary)] [overflow-wrap:anywhere]">
                          {labels.get(row.id) ?? row.id}
                          {row.findings !== null && row.findings > 0 && (
                            <small className="ml-2 text-[11.5px] font-normal text-[var(--text-muted)]">{pluralise(row.findings, 'finding')}</small>
                          )}
                        </span>
                        <span className="text-right text-xs font-semibold tabular-nums" style={{ color: group === 'failed' ? tone : 'var(--text-muted)' }}>
                          {statusText(row)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
