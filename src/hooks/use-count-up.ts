'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const easeOut = (x: number): number => 1 - Math.pow(1 - x, 3);

/**
 * Counts from 0 to `value` once after mount. Later changes show immediately,
 * and reduced-motion users always get the final value.
 */
export function useCountUp(value: number, durationMs: number, delayMs = 0): number {
  const reduce = useReducedMotion();
  const [frame, setFrame] = useState(0);
  const [done, setDone] = useState(false);
  const latest = useRef(value);

  useEffect(() => {
    latest.current = value;
  }, [value]);

  useEffect(() => {
    if (reduce) return;
    let raf = 0;
    const timer = window.setTimeout(() => {
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / durationMs);
        setFrame(Math.round(latest.current * easeOut(p)));
        if (p < 1) raf = requestAnimationFrame(step);
        else setDone(true);
      };
      raf = requestAnimationFrame(step);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [reduce, durationMs, delayMs]);

  return reduce || done ? value : frame;
}
