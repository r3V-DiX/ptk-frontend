'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-console.tsx
// Live console: one ring that shows live progress, then the final score; heading, elapsed, checks, per-tool progress.

import React, { useState } from 'react';
import { ChevronDown, Sparkles, TriangleAlert, X } from 'lucide-react';
import { getScoreBand, formatClock, pluralise, SEVERITY_COLOR, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { SEVERITY_CONFIG, SEV_ORDER } from '@/lib/utils/severity';
import type { AverageScore, BulkCounts, BulkView, ConsolidationProgress, ToolOutcome } from './bulk-scan-model';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { ErrorDetailTooltip } from '@/components/ui/ErrorDetailTooltip';
import { failureCopyText, splitErrorCode, type FailureEntry } from './bulk-failure';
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
  /** Unique findings by severity; drives the results breakdown on a finished scan. */
  severity?: SeverityCounts;
  error?: string | null;
  elapsedSeconds: number | null;
  totalTargets: number;
  toolCount: number;
  tools: ToolProgress[];
  /** AI Finding Consolidation across targets; null until the targets are known. */
  consolidation: ConsolidationProgress | null;
  average: AverageScore | null;
  /** Per-target errors the backend reported; the status heading's tooltip lists them. */
  failures: readonly { heading: string; entries: readonly FailureEntry[] }[];
  /** Display name of the scan profile used; null when unknown, so nothing is shown. Finished scans only. */
  profile?: { label: string; hint?: string } | null;
  /** Targets panel, shown on the right of the hero. */
  panel: React.ReactNode;
}

/** True while every target has left the tools and at least one is still being consolidated. */
function isConsolidating(counts: BulkCounts, consolidation: ConsolidationProgress | null): boolean {
  if (!consolidation || consolidation.running === 0) return false;
  const scanning = counts.queued + Math.max(0, counts.running - consolidation.running);
  return scanning === 0;
}

function headingFor(view: BulkView, counts: BulkCounts, starting: boolean, toolFailures: number, consolidating: boolean): string {
  if (starting) return 'Starting scan';
  if (view === 'running' && consolidating) return 'Consolidating findings';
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

function activityFor(
  view: BulkView,
  counts: BulkCounts,
  issues: number,
  toolFailures: number,
  average: AverageScore | null,
  error: string | null | undefined,
  consolidation: ConsolidationProgress | null,
  consolidating: boolean,
): string {
  if (view === 'running' && consolidating && consolidation) {
    return `Consolidating findings… ${consolidation.finished} of ${pluralise(consolidation.total, 'target')} done`;
  }
  const found = `${pluralise(issues, 'issue')}${toolFailures > 0 ? ` · ${pluralise(toolFailures, 'tool')} failed` : ''}`;
  const basis = average ? ` Score is the average of ${pluralise(average.basis, 'finished target')}.` : '';
  switch (view) {
    case 'queued': return 'Preparing the scan queue…';
    case 'running': return `${counts.running} of ${pluralise(counts.total, 'target')} running · ${counts.finished} finished`;
    case 'done': return found;
    case 'partial': return `${found} · ${pluralise(counts.failed, 'target')} failed.${basis}`;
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
  severity,
  error,
  elapsedSeconds,
  totalTargets,
  toolCount,
  tools,
  consolidation,
  average,
  failures,
  panel,
}: BulkScanConsoleProps) {
  const consolidating = isConsolidating(counts, consolidation);
  const failedTools = tools.filter((tool) => tool.outcome === 'fail');
  const [showFailed, setShowFailed] = useState(false);
  const withFailures = view === 'done' && failedTools.length > 0;
  const color = withFailures ? VIEW_COLOR.partial : VIEW_COLOR[view];
  const reduceMotion = useReducedMotion();
  const final = view !== 'queued' && view !== 'running';
  const phase = final ? 'final' : starting ? 'start' : 'run';
  const live = view === 'running' || starting;
  // A live phase stays visible until it is over; a failed or timed-out one stays so the failure is not lost. Once every
  // target has consolidated cleanly (or skipped), or the scan is over with nothing running or failed, it goes.
  const showConsolidation =
    consolidation !== null &&
    consolidation.total > 0 &&
    !starting &&
    view !== 'queued' &&
    (consolidation.failed > 0 || consolidation.timeout > 0 || (final ? consolidation.running > 0 : consolidation.finished < consolidation.total));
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
            <h2 className="bs-h2 m-0 flex flex-wrap items-baseline gap-x-2 text-[21px] font-bold leading-tight tracking-tight text-[var(--text-primary)]">
              {(() => {
                const heading = (
                  <span style={{ color: live ? 'var(--text-primary)' : color }}>{headingFor(view, counts, starting, failedTools.length, consolidating)}</span>
                );
                const batch = typeof error === 'string' && error.trim() ? splitErrorCode(error) : null;
                const groups = [
                  ...(batch ? [{ heading: 'Bulk scan', entries: [{ source: null, code: batch.code, text: batch.text, raw: error!.trim() }] }] : []),
                  ...failures,
                ];
                const hasErrors = view === 'partial' || view === 'failed' || withFailures;
                if (!hasErrors || starting) return heading;
                return (
                  <ErrorDetailTooltip
                    title={headingFor(view, counts, starting, failedTools.length, consolidating)}
                    groups={groups}
                    copyText={groups.length > 0 ? failureCopyText(groups) : undefined}
                    emptyText="The scanner did not report any error details."
                  >
                    {heading}
                  </ErrorDetailTooltip>
                );
              })()}
              {live && (
                <span className="bs-dotz inline-flex -translate-y-0.5 gap-[3px]" aria-hidden>
                  {[0, 1, 2].map((dot) => (
                    <i key={dot} className="size-1 rounded-full" style={{ backgroundColor: color }} />
                  ))}
                </span>
              )}
            </h2>
            <p className="m-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-[var(--text-muted)]">
              <span>{activityFor(view, counts, issues, 0, average, error, consolidation, consolidating)}</span>
              {failedTools.length > 0 && (
                <button
                  type="button"
                  aria-expanded={showFailed}
                  aria-controls="bs-failed-tools"
                  onClick={() => setShowFailed((value) => !value)}
                  data-no-focus-outline
                  className="bs-pill inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] pl-2.5 pr-2 text-xs font-semibold text-[var(--text-primary)] shadow-2xs transition-[background-color,border-color,transform] duration-300 hover:-translate-y-px hover:border-[color-mix(in_srgb,var(--status-error)_45%,var(--border-default))] hover:bg-[var(--bg-elevated)] active:scale-[0.98]"
                >
                  <TriangleAlert size={13} className="text-[var(--status-error)]" aria-hidden />
                  {pluralise(failedTools.length, 'tool')} failed
                  <ChevronDown size={15} aria-hidden className={`text-[var(--text-muted)] transition-transform duration-300 ${showFailed ? 'rotate-180' : ''}`} />
                </button>
              )}
            </p>
            {failedTools.length > 0 && (
              <div id="bs-failed-tools" className="bs-collapse" data-open={showFailed ? '' : undefined} inert={!showFailed}>
                <div className="bs-collapse-in">
                  <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-1.5 p-0" aria-label="Failed tools">
                    {failedTools.map((tool) => (
                      <li
                        key={tool.tool}
                        title={`${tool.label} failed on at least one target. Open "View tools" on a target for the error.`}
                        className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] pl-1.5 pr-3 text-[12.5px] font-medium text-[var(--text-primary)]"
                      >
                        <span className="grid size-[18px] place-items-center rounded-full bg-[color-mix(in_srgb,var(--status-error)_14%,transparent)] text-[var(--status-error)]">
                          <X size={11} strokeWidth={2.8} aria-hidden />
                        </span>
                        {tool.label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          <div className="bs-aside">
            <div className="bs-stats flex shrink-0 divide-x divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5">
              {[
                { label: 'Targets', value: String(totalTargets) },
                { label: 'Tools', value: String(toolCount) },
                { label: 'Elapsed', value: elapsedSeconds === null ? '—' : formatClock(elapsedSeconds) },
                ...(checksTotal > 0 ? [{ label: 'Checks done', value: `${checksDone} / ${checksTotal}` }] : []),
              ].map((stat) => (
                <div key={stat.label} className="grid gap-px px-3.5">
                  <small className="text-[10.5px] font-medium text-[var(--text-muted)]">{stat.label}</small>
                  <b className="text-[14px] font-bold leading-tight tabular-nums text-[var(--text-primary)]">{stat.value}</b>
                </div>
              ))}
            </div>
          </div>
        </div>

        {tools.length > 0 && !final && (
          <>
            <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Active tools
            </div>
            <div className="bs-tools mt-2.5 grid gap-x-7 gap-y-2.5 text-left">
              {tools.map((tool) => {
                const complete = tool.total > 0 && tool.finished >= tool.total;
                return (
                  <div key={tool.tool} className="grid min-w-0 gap-1">
                    <span className="flex min-w-0 items-baseline justify-between gap-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                      <span className="min-w-0 truncate" title={tool.label}>{tool.label}</span>
                      <b className="shrink-0 text-[11px] font-semibold tabular-nums" style={{ color: complete ? 'var(--accent-primary)' : 'var(--text-primary)' }}>
                        {tool.finished}/{tool.total}
                      </b>
                    </span>
                    <span className="bs-tool-bar h-[3px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]" aria-hidden>
                      <i
                        className="bs-tool-fill block h-full w-full rounded-full"
                        data-state={complete ? 'done' : tool.finished > 0 ? 'active' : 'idle'}
                        style={{
                          transform: `scaleX(${tool.total > 0 ? tool.finished / tool.total : 0})`,
                          backgroundColor: 'var(--accent-primary)',
                        }}
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {final && severity && SEV_ORDER.reduce((sum, key) => sum + severity[key], 0) > 0 && (
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5 text-left" data-testid="bulk-results-breakdown">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <span>Findings by severity</span>
              <span className="tabular-nums normal-case tracking-normal">{pluralise(SEV_ORDER.reduce((sum, key) => sum + severity[key], 0), 'issue')}</span>
            </div>
            <div className="mt-2.5 flex h-2 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={SEV_ORDER.map((key) => `${severity[key]} ${SEVERITY_CONFIG[key].label}`).join(', ')}>
              {SEV_ORDER.filter((key) => severity[key] > 0).map((key) => (
                <i key={key} className="block h-full rounded-full" style={{ flexGrow: severity[key], backgroundColor: SEVERITY_COLOR[key] }} />
              ))}
            </div>
            <ul className="m-0 mt-2.5 grid list-none grid-cols-2 gap-x-4 gap-y-1.5 p-0 sm:grid-cols-5">
              {SEV_ORDER.map((key) => (
                <li key={key} className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]" style={{ opacity: severity[key] === 0 ? 0.5 : 1 }}>
                  <i className="size-2 shrink-0 rounded-full" style={{ backgroundColor: SEVERITY_COLOR[key] }} aria-hidden />
                  <span>{SEVERITY_CONFIG[key].label}</span>
                  <b className="ml-auto font-bold tabular-nums text-[var(--text-primary)] sm:ml-0">{severity[key]}</b>
                </li>
              ))}
            </ul>
          </div>
        )}

        {showConsolidation && consolidation && (
          <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3 text-left" data-testid="bulk-ai-consolidation">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              <Sparkles size={13} className={consolidation.running > 0 ? 'bs-ai-spark text-[var(--accent-primary)]' : 'text-[var(--text-faint)]'} aria-hidden />
              AI Finding Consolidation
            </div>
            <div className="mt-2 grid gap-1.5">
              <span className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs font-semibold text-[var(--text-muted)]">
                <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                  {consolidation.running > 0 ? (
                    <span className="text-[var(--accent-primary)]">Consolidating findings… {consolidation.running} running</span>
                  ) : consolidation.finished >= consolidation.total ? (
                    <span>Completed</span>
                  ) : (
                    <span>Pending {consolidation.pending}</span>
                  )}
                  {consolidation.failed > 0 && <span className="text-[var(--status-error)]">{consolidation.failed} failed</span>}
                  {consolidation.timeout > 0 && <span className="text-[var(--status-error)]">{consolidation.timeout} timed out</span>}
                  {consolidation.skipped > 0 && <span>{consolidation.skipped} skipped</span>}
                </span>
                <b
                  className="shrink-0 font-semibold tabular-nums"
                  style={{ color: consolidation.finished >= consolidation.total ? 'var(--accent-primary)' : 'var(--text-primary)' }}
                >
                  {consolidation.finished}/{consolidation.total}
                </b>
              </span>
              <span className="bs-ai-bar" data-working={consolidation.running > 0 && consolidation.finished < consolidation.total} aria-hidden>
                <i
                  className="bs-ai-fill"
                  style={{ transform: `scaleX(${consolidation.total > 0 ? consolidation.finished / consolidation.total : 0})` }}
                />
                <i className="bs-ai-flow" />
              </span>
            </div>
          </div>
        )}
      </div>

      {panel}
    </section>
    </div>
  );
}
