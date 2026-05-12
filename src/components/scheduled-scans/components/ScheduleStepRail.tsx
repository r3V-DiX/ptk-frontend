'use client';

import React from 'react';
import { Target, Clock, Wrench, CheckCircle } from 'lucide-react';

export type StepId = 0 | 1 | 2 | 3;

const STEPS: { label: string; icon: React.ElementType }[] = [
  { label: 'Target', icon: Target },
  { label: 'Schedule', icon: Clock },
  { label: 'Tools', icon: Wrench },
  { label: 'Review', icon: CheckCircle },
];

interface Props {
  step: StepId;
  visitedMax: StepId;
  onNavigate: (s: StepId) => void;
}

export default function ScheduleStepRail({ step, visitedMax, onNavigate }: Props) {
  return (
    <div style={{
      width: 200, flexShrink: 0, display: 'flex', flexDirection: 'column',
      padding: '24px 16px', gap: 4,
      borderRight: '1px solid var(--border-default)',
      backgroundColor: 'var(--bg-card)',
    }}>
      <p style={{
        fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 600,
        textTransform: 'uppercase', letterSpacing: '0.06em',
        color: 'var(--text-muted)', marginBottom: 12, paddingLeft: 8,
      }}>
        Steps
      </p>

      {STEPS.map((s, i) => {
        const idx = i as StepId;
        const isActive = step === idx;
        const isDone = idx < step;
        const canClick = idx <= visitedMax;
        const Icon = s.icon;

        return (
          <button
            key={idx}
            type="button"
            onClick={() => canClick && onNavigate(idx)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 'var(--radius-sm)',
              border: 'none', cursor: canClick ? 'pointer' : 'default',
              backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
              transition: 'background-color var(--transition-fast)',
              textAlign: 'left', width: '100%',
            }}
          >
            <div style={{
              width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backgroundColor: isActive
                ? 'var(--accent-primary)'
                : isDone
                  ? 'var(--status-success)'
                  : 'var(--bg-elevated)',
              border: isActive || isDone
                ? 'none'
                : '1px solid var(--border-default)',
              transition: 'all var(--transition-fast)',
            }}>
              {isDone ? (
                <CheckCircle size={13} color="var(--text-inverse)" strokeWidth={2.5} />
              ) : (
                <Icon
                  size={13}
                  color={isActive ? 'var(--text-inverse)' : 'var(--text-muted)'}
                  strokeWidth={2}
                />
              )}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: isActive ? 600 : 400,
                color: isActive
                  ? 'var(--accent-primary)'
                  : isDone
                    ? 'var(--text-primary)'
                    : 'var(--text-muted)',
                margin: 0,
              }}>
                {s.label}
              </p>
            </div>

            {isActive && (
              <div style={{
                width: 6, height: 6, borderRadius: '50%',
                backgroundColor: 'var(--accent-primary)', flexShrink: 0,
              }} />
            )}
          </button>
        );
      })}
    </div>
  );
}
