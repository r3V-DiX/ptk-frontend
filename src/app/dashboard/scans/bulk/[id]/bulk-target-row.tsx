'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-target-row.tsx
// One target in the matrix: host, status line, a cell per tool, severity counts, score, and the details link.

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { coverageCompactLabel, deriveExecutionSummary } from '@/lib/utils/execution-coverage';
import { SEVERITY_COLOR, formatScanDuration, getScoreBand } from '@/features/scans/lib/scan-metrics';
import { SEVERITY_CONFIG } from '@/lib/utils/severity';
import { childPhase, isToolFinished, toolState, type TargetSummary, type ToolFindings, type ToolState } from './bulk-scan-model';
import type { ToolStatuses } from './use-child-tool-statuses';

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
  const started = scan.started_at ? new Date(scan.started_at).toLocaleTimeString() : null;
  const duration = formatScanDuration(scan.duration_seconds);
  const parts = [{ queued: 'Queued', running: 'Running', done: 'Done', failed: 'Failed', cancelled: 'Cancelled' }[phase]];
  if (phase === 'running' && finalizing) parts[0] = 'Finalizing';
  else if (phase === 'running' && finishedChecks !== null) parts.push(`${finishedChecks} of ${totalChecks} checks`);
  if (phase !== 'queued' && phase !== 'running' && duration) parts.push(duration);
  if (phase !== 'running' && started) parts.push(started);
  return parts.join(' · ');
}

const PHASE_TONE = {
  queued: 'var(--text-muted)',
  running: 'var(--accent-primary)',
  done: 'var(--status-success)',
  failed: 'var(--status-error)',
  cancelled: 'var(--text-muted)',
} as const;

interface BulkTargetRowProps {
  scan: ChildScanSummary;
  summary: TargetSummary | undefined;
  toolStatuses: ToolStatuses | undefined;
  tools: readonly MatrixTool[];
  findingsLoaded: boolean;
  /** Many tools on a finished scan: a coverage strip instead of one cell per tool. */
  strip: boolean;
  register: (el: HTMLElement, id: string) => () => void;
}

export function BulkTargetRow({ scan, summary, toolStatuses, tools, findingsLoaded, strip, register }: BulkTargetRowProps) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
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
  const failedNames = tools.filter((_, position) => states[position] === 'fail').map((tool) => tool.id.toUpperCase());
  const band = summary?.score != null ? getScoreBand(summary.score) : null;
  const dots = COUNTED.filter((key) => (summary?.counts[key] ?? 0) > 0);

  return (
    <div
      ref={ref}
      id={`bs-row-${scan.id}`}
      data-spot
      data-phase={phase}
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
            {coverage && !strip && (
              <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-1.5 font-mono text-[10.5px] font-semibold text-amber-400">
                {coverage}
              </span>
            )}
          </small>
        </div>
      </div>

      {strip ? (
        <div className="bs-cov">
          <span className="bs-strip" aria-hidden>
            {tools.map((tool, position) => (
              <i key={tool.id} title={tool.label} style={{ backgroundColor: STATE_COLOR[states[position]] }} />
            ))}
          </span>
          <small className="text-[12px] text-[var(--text-muted)]">
            {states.filter((state) => state === 'done').length}/{tools.length} tools
            {failedNames.length > 0 && (
              <>
                {' · '}
                <span className="font-semibold text-[var(--status-error)]">{failedNames.join(', ')}</span>
              </>
            )}
          </small>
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

      <div
        className="bs-sc text-right text-[15px] font-bold tracking-tight tabular-nums"
        style={{ color: band?.color ?? 'var(--text-muted)' }}
        aria-label={band && summary?.score != null ? `Score ${summary.score}` : 'No score'}
      >
        {summary?.score ?? '––'}
      </div>

      {strip ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? 'Hide' : 'Show'} tools for ${scan.target}`}
            onClick={() => {
              setOpen((current) => !current);
              setOpened(true);
            }}
            className="bs-dt grid size-7 cursor-pointer justify-self-end place-items-center rounded-lg text-[var(--text-muted)] transition-[background-color,color] duration-300 hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]"
          >
            <ChevronDown size={15} aria-hidden className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
          </button>
          <div className="bs-xp" data-open={open}>
            <div className="bs-xp-in">
              {opened && (
                <>
                  <div className="bs-xgrid">
                    {tools.map((tool, position) => {
                      const state = states[position];
                      const text = `${tool.label} · ${cellText(state, summary?.tools.get(tool.id), findingsLoaded)}`;
                      return (
                        <span key={tool.id} className="bs-cw">
                          <span className="bs-cell" data-s={state} title={text} role="img" aria-label={text}>
                            <svg viewBox="0 0 24 24" aria-hidden>{CELL_ICON[state]}</svg>
                          </span>
                          <em>{tool.caption}</em>
                        </span>
                      );
                    })}
                  </div>
                  <Link
                    href={`/dashboard/scans/${encodeURIComponent(scan.id)}`}
                    className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-primary)] no-underline hover:underline"
                  >
                    Scan details
                    <ChevronRight size={14} aria-hidden />
                  </Link>
                </>
              )}
            </div>
          </div>
        </>
      ) : (
      <Link
        href={`/dashboard/scans/${encodeURIComponent(scan.id)}`}
        title="Scan details"
        aria-label={`Scan details for ${scan.target}`}
        className="bs-dt grid size-7 justify-self-end place-items-center rounded-lg text-[var(--text-muted)] no-underline transition-[background-color,color,transform] duration-300 hover:translate-x-0.5 hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)]"
      >
        <ChevronRight size={15} aria-hidden />
      </Link>
      )}
    </div>
  );
}
