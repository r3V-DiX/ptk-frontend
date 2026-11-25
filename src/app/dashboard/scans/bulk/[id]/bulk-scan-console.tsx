'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-console.tsx
// Live console: one ring that shows live progress, then the final score; heading, elapsed, checks, per-tool progress,
// and the targets panel.

import React, { useState } from 'react';
import { getScoreBand, formatClock, pluralise } from '@/features/scans/lib/scan-metrics';
import type { AverageScore, BulkCounts, BulkView, ToolOutcome } from './bulk-scan-model';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTween } from './use-page-utils';

const RADIUS = 76;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const VIEW_COLOR: Record<BulkView, string> = {
  queued: 'var(--sev-info)',
  running: 'var(--accent-primary)',
  done: 'var(--status-success)',
  partial: 'var(--sev-medium)',
  failed: 'var(--status-error)',
  cancelled: 'var(--text-muted)',
};

const VIEW_LABEL: Record<BulkView, string> = {
  queued: 'Waiting',
  running: 'Updating live',
  done: 'Finished',
  partial: 'Finished with errors',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export interface ToolProgress {
  tool: string;
  label: string;
  finished: number;
  total: number;
  outcome: ToolOutcome;
}

/** Beyond this many tools the finished state shows a strip instead of one bar per tool. */
export const MAX_TOOL_BARS = 8;

const OUTCOME_COLOR: Record<ToolOutcome, string> = {
  done: 'var(--status-success)',
  fail: 'var(--status-error)',
  skip: 'var(--border-default)',
};

interface BulkScanConsoleProps {
  view: BulkView;
  /** True until real progress data exists: the ring sweeps instead of showing a frozen 0%. */
  starting: boolean;
  /** The one progress value (0-100) every figure on the page is drawn from. */
  progress: number;
  counts: BulkCounts;
  checksDone: number;
  checksTotal: number;
  targetsDone: number;
  /** Unique issues (consolidated findings). */
  issues: number;
  error?: string | null;
  elapsedSeconds: number | null;
  tools: ToolProgress[];
  average: AverageScore | null;
  panel: React.ReactNode;
}

function headingFor(view: BulkView, counts: BulkCounts, starting: boolean, toolFailures: number): string {
  if (starting) return 'Starting scan';
  if (view === 'done' && toolFailures > 0) return 'Completed with tool failures';
  switch (view) {
    case 'queued': return 'Waiting to start';
    case 'running': return `Scanning ${pluralise(counts.total, 'target')}`;
    case 'done': return 'Bulk scan complete';
    case 'partial': return 'Finished with errors';
    case 'failed': return 'Bulk scan failed';
    case 'cancelled': return 'Bulk scan cancelled';
  }
}

function activityFor(view: BulkView, counts: BulkCounts, issues: number, toolFailures: number, average: AverageScore | null, error?: string | null): string {
  const found = `${pluralise(issues, 'issue')} · ${pluralise(counts.total, 'target')}${toolFailures > 0 ? ` · ${toolFailures} failed` : ''}`;
  const basis = average ? ` Score is the average of ${pluralise(average.basis, 'finished target')}.` : '';
  switch (view) {
    case 'queued': return 'Preparing the scan queue…';
    case 'running': return `${counts.running} of ${pluralise(counts.total, 'target')} running · ${counts.finished} finished`;
    case 'done': return found;
    case 'partial': return `${found}. ${counts.failed} had errors.${basis}`;
    case 'failed': return error || `All ${pluralise(counts.total, 'target')} failed.`;
    case 'cancelled': return `Targets that finished are kept. ${found}.${basis}`;
  }
}

export function BulkScanConsole({
  view,
  starting,
  progress,
  counts,
  checksDone,
  checksTotal,
  targetsDone,
  issues,
  error,
  elapsedSeconds,
  tools,
  average,
  panel,
}: BulkScanConsoleProps) {
  const failedTools = tools.filter((tool) => tool.outcome === 'fail');
  const withFailures = view === 'done' && failedTools.length > 0;
  const color = withFailures ? VIEW_COLOR.partial : VIEW_COLOR[view];
  const [showAll, setShowAll] = useState(false);
  const reduceMotion = useReducedMotion();
  const final = view !== 'queued' && view !== 'running';
  const summarised = final && tools.length > MAX_TOOL_BARS;
  const phase = final ? 'final' : starting ? 'start' : 'run';
  const live = view === 'running' || starting;
  const statusLabel = starting ? 'Starting' : VIEW_LABEL[view];
  const band = final && average ? getScoreBand(average.value) : null;
  const ringColor = band?.color ?? color;

  const percentShown = useTween(progress, 600);
  const arcShown = useTween(final ? (average?.value ?? 0) : progress, 700);
  const scoreShown = useTween(final && average ? average.value : 0, 900);
  const arc = (arcShown / 100) * CIRCUMFERENCE;

  const ringLabel = final
    ? average
      ? `Security score ${average.value} out of 100, ${band?.label}${average.partial ? `, partial, based on ${average.basis} of ${counts.total} targets` : ''}. Scan ${VIEW_LABEL[view].toLowerCase()}.`
      : `No score. Scan ${VIEW_LABEL[view].toLowerCase()}.`
    : starting
      ? `Starting, ${pluralise(counts.total, 'target')}`
      : `${progress}% complete, ${targetsDone} of ${pluralise(counts.total, 'target')} finished`;

  return (
    <div className="bs-hero">
    <section
      data-view={view}
      data-phase={phase}
      aria-live="polite"
      aria-label="Bulk scan progress"
      style={{ '--c': color, '--d': 1 } as React.CSSProperties}
      className="bs-console bs-rv rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs"
    >
      <div>
        <div
          className="bs-ring relative size-32 shrink-0"
          style={{ '--c': ringColor } as React.CSSProperties}
          role="img"
          aria-label={ringLabel}
        >
          <i className="bs-halo" aria-hidden />
          <i className="bs-halo bs-h2" aria-hidden />
          <i className="bs-dots" aria-hidden />
          <i className="bs-sweep" aria-hidden />
          <svg viewBox="0 0 176 176" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <defs>
              <linearGradient id="bs-ring-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: 'var(--c)' }} />
                <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--c) 55%, white)' }} />
              </linearGradient>
            </defs>
            <circle cx="88" cy="88" r={RADIUS} fill="none" strokeWidth="8" transform="rotate(-90 88 88)" style={{ stroke: 'color-mix(in srgb, var(--text-primary) 8%, transparent)' }} />
            <circle
              className="bs-arc"
              cx="88" cy="88" r={RADIUS} fill="none" stroke="url(#bs-ring-grad)" strokeWidth="8"
              transform="rotate(-90 88 88)"
              strokeDasharray={`${arc} ${CIRCUMFERENCE + 2}`}
            />
            <g className="bs-indet">
              {!reduceMotion && (
                <animateTransform attributeName="transform" type="rotate" from="0 88 88" to="360 88 88" dur="1.3s" repeatCount="indefinite" />
              )}
              <circle
                cx="88" cy="88" r={RADIUS} fill="none" stroke="url(#bs-ring-grad)" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE * 0.22} ${CIRCUMFERENCE}`}
                transform="rotate(-90 88 88)"
              />
            </g>
            <g className="bs-orb" transform={`rotate(${arcShown * 3.6} 88 88)`} style={{ opacity: arcShown > 0.5 ? 1 : 0 }}>
              <circle cx="88" cy="12" r="5.5" />
            </g>
          </svg>
          <div className="bs-ring-num pointer-events-none absolute inset-0 grid place-content-center text-center leading-none" aria-hidden>
            <b className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {Math.round(percentShown)}<sup className="ml-0.5 align-top text-sm font-semibold text-[var(--text-muted)]">%</sup>
            </b>
            <small className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              {targetsDone} of {pluralise(counts.total, 'target')}
            </small>
          </div>
          <div className="bs-ring-start pointer-events-none absolute inset-0 grid place-content-center text-center leading-none" aria-hidden>
            <b className="text-[15px] font-semibold text-[var(--text-primary)]">Starting</b>
            {counts.total > 0 && <small className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)]">{pluralise(counts.total, 'target')}</small>}
          </div>
          <div className="bs-ring-score pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-1 px-4 text-center leading-none" aria-hidden>
            <span className="flex items-baseline gap-1">
              <b className="font-mono text-[32px] font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                {average ? Math.round(scoreShown) : '--'}
              </b>
              {average && <small className="text-[11px] font-medium text-[var(--text-muted)]">/ 100</small>}
            </span>
            <span className="text-[11px] font-semibold leading-tight" style={{ color: ringColor }}>
              {band?.label ?? VIEW_LABEL[view]}
            </span>
            {average?.partial && (
              <span
                title={`Based on ${average.basis} of ${counts.total} targets`}
                className="pointer-events-auto cursor-help rounded-full border border-[var(--border-default)] px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-wide text-[var(--text-muted)]"
              >
                Partial
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="bs-mid">
        <div className="bs-top">
          <div className="min-w-0">
            <div className="bs-eyebrow flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Live bulk scan</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color }}>
                <i className={`size-1.5 rounded-full bg-current ${live ? 'bs-live-dot' : ''}`} aria-hidden />
                {statusLabel}
              </span>
            </div>
            <h2 className="bs-h2 m-0 mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[21px] font-bold leading-tight tracking-tight text-[var(--text-primary)]">
              <span style={{ color: live ? 'var(--text-primary)' : color }}>{headingFor(view, counts, starting, failedTools.length)}</span>
              {live && (
                <span className="bs-dotz inline-flex -translate-y-0.5 gap-[3px]" aria-hidden>
                  {[0, 1, 2].map((dot) => (
                    <i key={dot} className="size-1 rounded-full" style={{ backgroundColor: color }} />
                  ))}
                </span>
              )}
            </h2>
            <p className="m-0 mt-1 text-[13px] text-[var(--text-muted)]">{activityFor(view, counts, issues, failedTools.length, average, error)}</p>
          </div>

          <div className="bs-stats flex shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5">
            <div className="grid gap-0.5 px-[22px]">
              <small className="text-[11.5px] font-medium text-[var(--text-muted)]">Elapsed</small>
              <b className="text-[17px] font-bold leading-tight tabular-nums text-[var(--text-primary)]">
                {elapsedSeconds === null ? '—' : formatClock(elapsedSeconds)}
              </b>
            </div>
            {checksTotal > 0 && (
              <div className="grid gap-0.5 border-l border-[var(--border-subtle)] px-[22px]">
                <small className="text-[11.5px] font-medium text-[var(--text-muted)]">Checks done</small>
                <b className="text-[17px] font-bold leading-tight tabular-nums text-[var(--text-primary)]">
                  {checksDone} / {checksTotal}
                </b>
              </div>
            )}
          </div>
        </div>

        {tools.length > 0 && !summarised && (
          <>
            <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Active tools
            </div>
            <div className="bs-tools mt-2 grid gap-x-5 gap-y-2.5 text-left">
              {tools.map((tool) => {
                const complete = tool.total > 0 && tool.finished >= tool.total;
                return (
                  <div key={tool.tool} className="grid gap-1.5">
                    <span className="flex justify-between gap-2 text-xs font-semibold text-[var(--text-muted)]">
                      <span className="min-w-0 [overflow-wrap:anywhere]" title={tool.label}>{tool.label}</span>
                      <b className="shrink-0 font-semibold tabular-nums" style={{ color: complete ? 'var(--status-success)' : 'var(--text-primary)' }}>
                        {tool.finished}/{tool.total}
                      </b>
                    </span>
                    <span className="bs-tool-bar h-[5px] overflow-hidden rounded-[3px] bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]" aria-hidden>
                      <i
                        className="bs-tool-fill block h-full w-full rounded-[3px]"
                        style={{
                          transform: `scaleX(${tool.total > 0 ? tool.finished / tool.total : 0})`,
                          backgroundColor: complete ? 'var(--status-success)' : 'var(--c)',
                        }}
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {summarised && (
          <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3 text-left">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">Tools</div>
            <div className="bs-strip mt-2" aria-hidden>
              {tools.map((tool) => (
                <i key={tool.tool} title={tool.label} style={{ backgroundColor: OUTCOME_COLOR[tool.outcome] }} />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--text-muted)]">
              <span>
                <b className="font-semibold tabular-nums text-[var(--text-primary)]">{tools.filter((tool) => tool.outcome === 'done').length}</b> of {tools.length} tools succeeded
              </span>
              <button
                type="button"
                aria-expanded={showAll}
                onClick={() => setShowAll((open) => !open)}
                className="cursor-pointer rounded-md px-1 font-semibold text-[var(--accent-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                {showAll ? 'Hide tools' : `Show all ${tools.length}`}
              </button>
              {failedTools.map((tool) => (
                <span
                  key={tool.tool}
                  title={tool.label}
                  className="rounded-full border border-[color-mix(in_srgb,var(--status-error)_35%,transparent)] bg-[color-mix(in_srgb,var(--status-error)_10%,var(--bg-card))] px-2 py-px text-[11px] font-semibold text-[var(--status-error)]"
                >
                  {tool.tool.toUpperCase()} failed
                </span>
              ))}
            </div>
            {showAll && (
              <ul className="bs-tool-list m-0 mt-2 list-none p-0 pr-1">
                {tools.map((tool) => (
                  <li key={tool.tool} className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                    <i className="size-2 shrink-0 rounded-full" style={{ backgroundColor: OUTCOME_COLOR[tool.outcome] }} aria-hidden />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{tool.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {panel}
    </section>
    </div>
  );
}
