// Path: src/components/new-scan/components/NewScanHeader.tsx
// Authoritative Pentoolkit V2 Header with Inline Step Continuity matching Step 1 & Step 2

'use client';

import React from 'react';
import Link from 'next/link';
import { Check, Play, Clock } from 'lucide-react';
import { type ScanMode } from './ModeSwitcher';
import '../target-scope.css';

export interface NewScanHeaderProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
  step?: number;
  steps?: string[];
  onStepClick?: (stepIndex: number) => void;
}

export function NewScanHeader({
  mode,
  onModeChange,
  step = 0,
  steps,
  onStepClick,
}: NewScanHeaderProps) {
  const isSchedule = mode === 'schedule';
  const defaultSteps = isSchedule
    ? ['Target', 'Recurrence', 'Scan Profile', 'Review']
    : ['Target', 'Scan Profile', 'Review'];

  const displaySteps = steps && steps.length > 0 ? steps : defaultSteps;

  return (
    <div className="ptk-target-scope">
      <div className="top rv">
        {/* Left Section: Heading + Inline Step Continuity */}
        <div className="hl">
          <h1>New Security Scan</h1>

          {/* Unified Step Indicators matching Reference Design */}
          <div className="steps" role="navigation" aria-label="Scan creation steps">
            {displaySteps.map((label, idx) => {
              const isCompleted = idx < step;
              const isCurrent = idx === step;
              const isClickable = isCompleted && !!onStepClick;

              // Format clean short label
              const shortLabel =
                label === 'Scan Profile'
                  ? 'Scan Profile'
                  : label === 'Review & Launch'
                  ? 'Review'
                  : label === 'Target Scope'
                  ? 'Target'
                  : label;

              if (isCompleted) {
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => isClickable && onStepClick?.(idx)}
                    className="stp done"
                    title={`Return to Step ${idx + 1}: ${label}`}
                  >
                    <Check className="ico" strokeWidth={2.4} />
                    <span>{shortLabel}</span>
                  </button>
                );
              }

              if (isCurrent) {
                return (
                  <span key={label} className="stp cur">
                    <i>{idx + 1}</i>
                    <span>{shortLabel}</span>
                  </span>
                );
              }

              return (
                <span
                  key={label}
                  className="stp"
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                >
                  <span className="step-idx">{idx + 1}</span>
                  <span>{shortLabel}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Right Section: Immediate Scan (primary) with a compact secondary Schedule action */}
        <div className="smode" id="smode" role="group" aria-label="Scan mode">
          <button
            data-sm="now"
            type="button"
            className="smode-now"
            aria-pressed={!isSchedule}
            onClick={() => onModeChange('single')}
          >
            <Play className="ico fill-current" aria-hidden="true" />
            Immediate Scan
          </button>
          <button
            data-sm="sch"
            type="button"
            className="smode-sch"
            aria-pressed={isSchedule}
            aria-label="Scheduled / Recurring scan"
            title="Schedule a one-time or recurring scan"
            onClick={() => onModeChange('schedule')}
          >
            <Clock className="ico" aria-hidden="true" />
            <span>Schedule</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default NewScanHeader;
