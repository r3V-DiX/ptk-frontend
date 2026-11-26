'use client';

import { useCallback } from 'react';

/** Subtle magnetic pull toward the pointer. Skipped for reduced-motion users. */
export function useMagnetic<T extends HTMLElement>() {
  return useCallback((element: T | null) => {
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const onMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const dx = (event.clientX - rect.left - rect.width / 2) * 0.1;
      const dy = (event.clientY - rect.top - rect.height / 2) * 0.18;
      element.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    const onLeave = () => {
      element.style.transform = '';
    };

    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerleave', onLeave);
    return () => {
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerleave', onLeave);
      element.style.transform = '';
    };
  }, []);
}
