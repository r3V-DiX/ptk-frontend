'use client';
// Path: src/components/scans/mini-tracker/AgentRunRow.tsx
// One AI Pentest assessment in the mini tracker panel. Same row layout as a scan, in the info blue family,
// with a labelled tag and its own radar animation so it is never mistaken for a scan.
import React from 'react';
import { Ban, Bot, ChevronRight, CircleCheck, CircleMinus, CircleX, ExternalLink, FileText, TriangleAlert, type LucideIcon } from 'lucide-react';
import type { MiniTrackerAgentRun } from './tracker-helpers';
import './agent-run-tracker.css';

const FINISHED_ICON: Record<Exclude<MiniTrackerAgentRun['state'], 'running'>, LucideIcon> = {
  done: CircleCheck,
  failed: CircleX,
  cancelled: CircleMinus,
};

/** Radar with a slow sweep and a breathing glow; both stand still unless `isRunning`. */
export function AgentRadar({ isRunning = true }: { isRunning?: boolean }) {
  return (
    <span className={`mst-radar-ic mst-agent-radar ${isRunning ? 'is-scanning' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.4" />
        <circle cx="12" cy="12" r="5.4" fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.4" />
        <g className="mst-agent-sweep">
          <path d="M12 12 L12 2.8 A9.2 9.2 0 0 1 20.2 8 Z" fill="currentColor" fillOpacity=".4" />
        </g>
        <circle cx="12" cy="12" r="1.9" fill="currentColor" />
      </svg>
    </span>
  );
}

function FinishedIcon({ state }: { state: Exclude<MiniTrackerAgentRun['state'], 'running'> }) {
  const Icon = FINISHED_ICON[state];
  return <Icon size={16} strokeWidth={2} aria-hidden="true" />;
}

interface Props {
  run: MiniTrackerAgentRun;
  onOpen: (runId: string) => void;
}

export function AgentRunRow({ run, onOpen }: Props) {
  const isRunning = run.state === 'running';
  const open = (e: React.MouseEvent) => {
    e.stopPropagation();
    onOpen(run.id);
  };

  return (
    <div
      className={`mst-srow mst-agent mst-state-${run.state} ${isRunning ? 'is-clickable' : ''}`}
      onClick={isRunning ? () => onOpen(run.id) : undefined}
      role={isRunning ? 'button' : undefined}
      tabIndex={isRunning ? 0 : undefined}
      onKeyDown={
        isRunning
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen(run.id);
              }
            }
          : undefined
      }
      aria-label={isRunning ? `View AI Pentest assessment for ${run.host}, ${run.pct}% complete` : undefined}
    >
      <div className="mst-srow-top">
        <span className="mst-srow-ic" aria-hidden="true">
          {run.state === 'running' ? <AgentRadar /> : <FinishedIcon state={run.state} />}
        </span>
        <span className="mst-srow-name">{run.host}</span>
        <span className="mst-agent-tag">
          <Bot aria-hidden="true" />
          AI Pentest
        </span>
        {isRunning && <span className="mst-srow-pct">{run.pct}%</span>}
      </div>

      <div className="mst-pbar" aria-hidden="true">
        <i style={{ width: `${run.pct}%` }} />
      </div>

      {isRunning && (
        <div className="mst-srow-foot">
          <span className="mst-activity">{run.activity}</span>
          <span className="mst-time">{run.elapsed}</span>
          <span className="mst-chev" aria-hidden="true">
            <ChevronRight />
          </span>
        </div>
      )}

      {run.state === 'done' && (
        <>
          <div className="mst-srow-foot">
            <span className="mst-activity">{run.activity}</span>
          </div>
          <button type="button" className="mst-srow-cta mst-ok" onClick={open} aria-label={`View assessment for ${run.host}`}>
            <FileText aria-hidden="true" />
            <span>View assessment</span>
          </button>
        </>
      )}

      {(run.state === 'failed' || run.state === 'cancelled') && (
        <>
          <div className="mst-srow-msg">
            {run.state === 'failed' ? <TriangleAlert aria-hidden="true" /> : <Ban aria-hidden="true" />}
            <span>{run.activity}</span>
          </div>
          <button type="button" className="mst-srow-cta" onClick={open} aria-label={`View details for ${run.state} assessment ${run.host}`}>
            <ExternalLink aria-hidden="true" />
            <span>View details</span>
          </button>
        </>
      )}
    </div>
  );
}
