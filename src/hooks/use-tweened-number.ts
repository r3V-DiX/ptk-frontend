'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const easeOut = (x: number): number => 1 - Math.pow(1 - x, 3);

/**
 * Eases the returned value toward `target` whenever it changes (e.g. each poll).
 * Starts from 0 on mount; reduced-motion users get `target` immediately.
 */
export function useTweenedNumber(target: number, durationMs = 700): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    if (reduce) return;
    const from = current.current;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      current.current = from + (target - from) * easeOut(progress);
      setValue(current.current);
      if (progress < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, reduce]);

  return reduce ? target : value;
}
