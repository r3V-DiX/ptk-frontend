'use client';

import { useCallback } from 'react';

/**
 * Marks an element `data-revealed` the first time it scrolls into view, so CSS can
 * animate it in. The observer is disconnected after the reveal and on unmount.
 */
export function useReveal<T extends HTMLElement>() {
  return useCallback((element: T | null) => {
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      element.dataset.revealed = 'true';
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.dataset.revealed = 'true';
        observer.disconnect();
      },
      { threshold: 0.06 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
}
