'use client';
// src/features/dashboard/components/Donut.tsx
// Multi-segment ring built from real counts. Segment lengths use
// pathLength=100, so a segment's size is simply its percentage.

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { stagger } from './dashboard-motion';

export interface DonutSegment {
  key:   string;
  value: number;
  color: string;
}

interface DonutProps {
  segments: DonutSegment[];
  /** Key of the highlighted segment (others dim). */
  active?: string | null;
  size?:   number;
  label:   string;
  children?: ReactNode;
  className?: string;
}

const R = 40;

export function Donut({ segments, active = null, size = 112, label, children, className }: DonutProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;

  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" className={cn('db-donut size-full -rotate-90', active && 'is-dim')} aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--border-subtle)" strokeWidth="9" />
        {total > 0 &&
          segments.map((s, i) => {
            if (s.value <= 0) return null;
            const len = (s.value / total) * 100;
            const seg = (
              <circle
                key={s.key}
                className={cn('db-donut-seg', active === s.key && 'is-on')}
                style={{ ...stagger(i), strokeDasharray: `${len} ${100 - len}`, strokeDashoffset: -offset }}
                cx="50"
                cy="50"
                r={R}
                pathLength={100}
                fill="none"
                stroke={s.color}
                strokeWidth="9"
              />
            );
            offset += len;
            return seg;
          })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  );
}
