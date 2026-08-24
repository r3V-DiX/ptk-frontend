// Path: src/components/ui/CountUp.tsx
// Shared primitive — used in dashboard/page.tsx
// Animated number count-up on mount. Respects prefers-reduced-motion.

'use client';

import { useEffect, useState, useRef } from 'react';

interface CountUpProps {
  target: number;
  color?: string;
  /** Animation duration in ms. Default: ~500ms (28 steps × 18ms) */
  duration?: number;
  /** Optional formatter for the displayed value at every animation step
   * (e.g. `(n) => n.toLocaleString()` for large counts). Defaults to the
   * raw number — existing callers are unaffected. */
  format?: (value: number) => string;
}

export default function CountUp({ target, color, duration = 504, format }: CountUpProps) {
  const [val, setVal]   = useState(0);
  const ref             = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Respect reduced-motion preference
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (target === 0 || prefersReduced) {
      setVal(target);
      return;
    }

    const steps = Math.round(duration / 18);
    let i       = 0;

    ref.current = setInterval(() => {
      i++;
      setVal(Math.round((i / steps) * target));
      if (i >= steps) clearInterval(ref.current!);
    }, 18);

    return () => {
      if (ref.current) clearInterval(ref.current);
    };
  }, [target, duration]);

  return <span style={{ color }}>{format ? format(val) : val}</span>;
}