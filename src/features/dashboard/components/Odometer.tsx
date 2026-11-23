'use client';
// src/features/dashboard/components/Odometer.tsx
// Rolling-digit number. Pure CSS: each digit is a strip translated into place
// (transform only), paused until the parent card is revealed. Static text
// under reduced motion. The accessible value is on the wrapper.

import type { CSSProperties } from 'react';
import { useReducedMotion, stagger } from './dashboard-motion';

const STRIP = Array.from({ length: 20 }, (_, i) => i % 10);

export function Odometer({ value, className }: { value: number; className?: string }) {
  const reduced = useReducedMotion();
  const text = String(Math.max(0, Math.round(value)));

  if (reduced) return <span className={className}>{text}</span>;

  return (
    <span className={className} aria-label={text} role="img">
      <span className="db-od" aria-hidden="true">
        {[...text].map((d, i) => (
          <span key={i} className="db-dg" style={{ ...stagger(i), '--v': 10 + Number(d) } as CSSProperties}>
            {STRIP.map((n, k) => <i key={k}>{n}</i>)}
          </span>
        ))}
      </span>
    </span>
  );
}
