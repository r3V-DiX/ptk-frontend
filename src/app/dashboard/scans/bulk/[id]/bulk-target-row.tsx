'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-target-row.tsx
// One target in the matrix. While scanning: host, status line, a cell (or one strip segment) per tool, severity counts,
// score. Once finished: host, a "View tools" button, severity counts, "Scan details" and score; the
// whole row opens the scan through the "Scan details" link (stretched link), and "View tools" opens a dropdown of tool results.

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { coverageCompactLabel, deriveExecutionSummary } from '@/lib/utils/execution-coverage';
import { SEVERITY_COLOR, formatScanDuration, getScoreBand } from '@/features/scans/lib/scan-metrics';
import { SEVERITY_CONFIG } from '@/lib/utils/severity';
import { childAiState, childPhase, isToolFinished, toolState, type TargetSummary, type ToolFindings, type ToolState } from './bulk-scan-model';
import { getToolDisplayName } from '@/lib/config/tools';
import { PRESET_LABELS } from '@/features/scans/components/ScanHeader';
import type { ToolErrors, ToolStatuses } from './use-child-tool-statuses';
import { describeFailure, failureCopyText, failureTitle } from './bulk-failure';
import { ErrorDetailTooltip } from '@/components/ui/ErrorDetailTooltip';

export interface MatrixTool {
  id: string;
  label: string;
  /** Short label for the caption under a cell on small screens. */
  caption: string;
}

const COUNTED = ['critical', 'high', 'medium', 'low'] as const;

const CELL_ICON: Record<ToolState, React.ReactNode> = {
  wait: null,
  unknown: null,
  run: <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />,
  done: <path d="M5 12l5 5L19 7" />,
  fail: <path d="M6 6l12 12M18 6L6 18" />,
  skip: <path d="M6 12h12" />,
};

const STATE_COLOR: Record<ToolState, string> = {
  wait: 'var(--border-default)',
  unknown: 'var(--border-default)',
  run: 'var(--accent-primary)',
  done: 'var(--status-success)',
  fail: 'var(--status-error)',
  skip: 'var(--border-default)',
};

const CELL_TEXT: Record<ToolState, string> = {
  wait: 'Waiting',
  unknown: 'Status not loaded',
  run: 'Running',
  done: 'Done',
  fail: 'Could not run',
  skip: 'Not run',
};

/** Tooltip and screen-reader text for one cell, e.g. "Port Scanner · 3 findings". */
function cellText(state: ToolState, findings: ToolFindings | undefined, findingsLoaded: boolean): string {
  if (state !== 'done') return CELL_TEXT[state];
  if (findings) return `${findings.count} ${findings.count === 1 ? 'finding' : 'findings'}`;
  return findingsLoaded ? 'Clear' : CELL_TEXT.done;
}

interface StatusLineInput {
  scan: ChildScanSummary;
  finalizing: boolean;
  finishedChecks: number | null;
  totalChecks: number;
}

function statusLine({ scan, finalizing, finishedChecks, totalChecks }: StatusLineInput): string {
  const phase = childPhase(scan.status);
  if (phase === 'running' && childAiState(scan) === 'running') return 'Consolidating findings…';
  const started = scan.started_at ? new Date(scan.started_at).toLocaleTimeString() : null;
  const duration = formatScanDuration(scan.duration_seconds);
  const parts = [{ queued: 'Queued', running: 'Running', done: 'Done', failed: 'Failed', cancelled: 'Cancelled' }[phase]];
  if (phase === 'running' && finalizing) parts[0] = 'Finalizing';
  else if (phase === 'running' && finishedChecks !== null) parts.push(`${finishedChecks} of ${totalChecks} checks`);
  if (phase !== 'queued' && phase !== 'running' && duration) parts.push(duration);
  if (phase !== 'running' && started) parts.push(started);
  return parts.join(' · ');
}

const AI_PILL: Partial<Record<ReturnType<typeof childAiState>, { text: string; tone: string; title: string }>> = {
  failed: { text: 'AI failed', tone: 'var(--status-error)', title: 'AI Finding Consolidation failed; raw findings are kept.' },
  timeout: { text: 'AI timed out', tone: 'var(--status-error)', title: 'AI Finding Consolidation timed out; raw findings are kept.' },
  skipped: { text: 'AI skipped', tone: 'var(--text-muted)', title: 'AI Finding Consolidation did not run for this target.' },
};

const PHASE_TONE = {
  queued: 'var(--text-muted)',
  running: 'var(--accent-primary)',
  done: 'var(--status-success)',
  failed: 'var(--status-error)',
  cancelled: 'var(--text-muted)',
} as const;

/** Id prefix of the queued placeholder rows made for targets whose child scan does not exist yet. */
export const PENDING_PREFIX = 'pending-';

/** Real, target-specific facts for the second line: preset, top CVSS, CVEs, info findings. Nothing is shown when absent. */
function technicalChips(scan: ChildScanSummary, summary: TargetSummary | undefined): { key: string; text: string; title: string }[] {
  const chips: { key: string; text: string; title: string }[] = [];
  if (scan.preset) chips.push({ key: 'preset', text: PRESET_LABELS[scan.preset] ?? scan.preset, title: 'Scan profile' });
  if (summary?.topCvss != null) chips.push({ key: 'cvss', text: `CVSS ${summary.topCvss.toFixed(1)}`, title: "Highest CVSS among this target's findings" });
  if (summary && summary.cveCount > 0) chips.push({ key: 'cve', text: `${summary.cveCount} ${summary.cveCount === 1 ? 'CVE' : 'CVEs'}`, title: 'Distinct CVE ids on this target' });
  if (summary && summary.counts.info > 0) chips.push({ key: 'info', text: `${summary.counts.info} info`, title: 'Informational findings' });
  return chips;
}

interface BulkTargetRowProps {
  scan: ChildScanSummary;
  toolErrors?: ToolErrors;
  summary: TargetSummary | undefined;
  toolStatuses: ToolStatuses | undefined;
  tools: readonly MatrixTool[];
  findingsLoaded: boolean;
  /** The bulk scan is over: a "View tools" button and a linked row instead of live cells. */
  finished: boolean;
  /** Many tools while scanning: one thin segment per tool instead of a cell per tool. */
  strip: boolean;
  register: (el: HTMLElement, id: string) => () => void;
}

export function BulkTargetRow({ scan, summary, toolStatuses, toolErrors, tools, findingsLoaded, finished, strip, register }: BulkTargetRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    return el ? register(el, scan.id) : undefined;
  }, [register, scan.id]);

  const phase = childPhase(scan.status);
  const states = tools.map((tool): ToolState => {
    const reported = toolStatuses?.[tool.id];
    return reported ? toolState(reported) : phase === 'queued' ? 'wait' : 'unknown';
  });
  const finishedChecks = toolStatuses ? states.filter(isToolFinished).length : null;
  const finalizing = phase === 'running' && tools.length > 0 && finishedChecks === tools.length;
  const coverage = coverageCompactLabel(
    deriveExecutionSummary(scan.status, toolStatuses, tools.map((tool) => tool.id)),
  );
  const band = summary?.score != null ? getScoreBand(summary.score) : null;
  const dots = COUNTED.filter((key) => (summary?.counts[key] ?? 0) > 0);
  // Placeholder rows (queued targets with no child scan yet) have nothing to open.
  const href = scan.id.startsWith(PENDING_PREFIX) ? null : `/dashboard/scans/${encodeURIComponent(scan.id)}`;

  const chips = technicalChips(scan, summary);
  const failure = describeFailure(scan, phase, toolErrors, getToolDisplayName);
  // A failed scan with no reported message still says so, instead of showing nothing.
  const failedWithoutMessage = phase === 'failed' && failure.length === 0;
  return (
    <div
      ref={ref}
      id={`bs-row-${scan.id}`}
      data-spot
      data-phase={phase}
      data-linked={finished && href ? '' : undefined}
      className="bs-spot bs-mx-row"
    >
      <div className="bs-tg flex min-w-0 items-center gap-3">
        <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-[var(--accent-subtle)] text-[13px] font-bold uppercase text-[var(--accent-primary)]">
          {scan.target.charAt(0)}
        </span>
        <div className="grid min-w-0">
          <b className="text-[12.5px] font-semibold leading-snug text-[var(--text-primary)] [overflow-wrap:anywhere]">{scan.target}</b>
          <small className="flex flex-wrap items-center gap-x-1.5 text-[11.5px]" style={{ color: PHASE_TONE[phase] }}>
            <i className={`size-1.5 shrink-0 rounded-full bg-current ${phase === 'running' ? 'bs-row-live' : ''}`} aria-hidden />
            {statusLine({ scan, finalizing, finishedChecks, totalChecks: tools.length })}
            {phase === 'done' && AI_PILL[childAiState(scan)] && (
              <span
                title={AI_PILL[childAiState(scan)]!.title}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 text-[10.5px] font-semibold"
                style={{ color: AI_PILL[childAiState(scan)]!.tone }}
              >
                {AI_PILL[childAiState(scan)]!.text}
              </span>
            )}
            {coverage && !finished && (
              <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-1.5 font-mono text-[10.5px] font-semibold text-amber-400">
                {coverage}
              </span>
            )}
          </small>
          {chips.length > 0 && (
            <small className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
              {chips.map((chip) => (
                <span key={chip.key} title={chip.title} className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 font-mono font-semibold">
                  {chip.text}
                </span>
              ))}
            </small>
          )}
          {(failure.length > 0 || failedWithoutMessage) && (
            <ErrorDetailTooltip
              title={failureTitle(phase)}
              groups={[{ entries: failure }]}
              copyText={failure.length > 0 ? failureCopyText([{ entries: failure }]) : undefined}
              emptyText="The scanner did not report an error message for this target."
              className="mt-0.5 max-w-full text-[11px] text-[var(--status-error)]"
            >
              <span className="line-clamp-2 [overflow-wrap:anywhere]">
                {failure.length === 0 ? (
                  'No error details reported'
                ) : (
                  <>
                    {failure[0].source && <b className="font-semibold">{failure[0].source}: </b>}
                    {failure[0].code && <code className="mr-1 rounded bg-[color-mix(in_srgb,var(--status-error)_10%,transparent)] px-1 font-mono text-[10.5px] font-semibold">{failure[0].code}</code>}
                    {failure[0].text}
                    {failure.length > 1 && <span className="ml-1 font-semibold">(+{failure.length - 1} more)</span>}
                  </>
                )}
              </span>
            </ErrorDetailTooltip>
          )}
        </div>
      </div>

      {finished ? null : strip ? (
        <div
          className="bs-cov"
          role="img"
          aria-label={finishedChecks === null ? 'Tool status not loaded' : `${finishedChecks} of ${tools.length} tools finished`}
        >
          <span className="bs-strip">
            {tools.map((tool, position) => (
              <i key={tool.id} data-state={states[position]} data-tip={tool.label} data-status={CELL_TEXT[states[position]]} style={{ backgroundColor: STATE_COLOR[states[position]] }}>
                {states[position] === 'run' && <b className="bs-dot-arc" aria-hidden />}
              </i>
            ))}
          </span>
        </div>
      ) : (
        <div className="bs-cells">
          {tools.map((tool, position) => {
            const state = states[position];
            const found = summary?.tools.get(tool.id);
            const text = `${tool.label} · ${cellText(state, found, findingsLoaded)}`;
            return (
              <span key={tool.id} className="bs-cw">
                <span className="bs-cell" data-s={state} data-tip={text} role="img" aria-label={text}>
                  <svg viewBox="0 0 24 24" aria-hidden>{CELL_ICON[state]}</svg>
                  {state === 'done' && found && <i className="bs-sd" style={{ '--c': SEVERITY_COLOR[found.top] } as React.CSSProperties} aria-hidden />}
                </span>
                <em>{tool.caption}</em>
              </span>
            );
          })}
        </div>
      )}

      <div className="bs-mc flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1">
        {dots.length > 0 ? (
          dots.map((key) => (
            <span
              key={key}
              title={`${summary?.counts[key]} ${SEVERITY_CONFIG[key].label}`}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold tabular-nums text-[var(--text-primary)]"
            >
              <i className="size-[7px] rounded-full" style={{ backgroundColor: SEVERITY_COLOR[key] }} aria-hidden />
              {summary?.counts[key]}
            </span>
          ))
        ) : phase === 'done' ? (
          <em className="text-xs not-italic text-[var(--text-muted)]">Clear</em>
        ) : null}
      </div>

      {finished ? (
        <div className="bs-dt">
          {href && (
            <Link href={href} aria-label={`Scan details for ${scan.target}`} className="bs-sdl">
              Scan details
              <ChevronRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      ) : (
        href && (
          <Link
            href={href}
            title="Scan details"
            aria-label={`Scan details for ${scan.target}`}
            className="bs-dt grid size-7 justify-self-end place-items-center rounded-lg text-[var(--text-muted)] no-underline transition-[background-color,color,transform] duration-300 hover:translate-x-0.5 hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]"
          >
            <ChevronRight size={15} aria-hidden />
          </Link>
        )
      )}

      <div
        className="bs-sc text-right text-[15px] font-bold tracking-tight tabular-nums"
        style={{ color: band?.color ?? 'var(--text-muted)' }}
        aria-label={band && summary?.score != null ? `Score ${summary.score}` : 'No score'}
      >
        {summary?.score ?? '––'}
      </div>
    </div>
  );
}
