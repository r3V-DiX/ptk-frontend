'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useShellStore } from '@/lib/store/shellStore';

export interface CopilotDockingBounds {
  isOpen: boolean;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

const DEFAULT_COPILOT_WIDTH = 450;
const EXPANDED_COPILOT_WIDTH = 660;
const DEFAULT_COPILOT_BOTTOM = 24;
const DEFAULT_COPILOT_RIGHT = 24;

/**
 * Custom hook that tracks whether Ask Copilot is open and dynamically
 * measures its live bounding box in the viewport for side-by-side docking.
 */
export function useCopilotDocking() {
  const copilotOpen = useShellStore((s) => s.copilotOpen);
  const [rawBounds, setRawBounds] = useState<CopilotDockingBounds | null>(null);
  const rafRef = useRef<number | null>(null);

  // Derived state: if Copilot is closed, bounds is immediately null
  const bounds = copilotOpen ? rawBounds : null;

  const measure = useCallback(() => {
    if (typeof window === 'undefined') return;

    const el = document.querySelector('.sh-copilot-drawer') as HTMLElement | null;
    const winW = window.innerWidth;
    const winH = window.innerHeight;

    if (!el) {
      // Fallback before element is mounted in DOM
      const defaultLeft = Math.max(0, winW - DEFAULT_COPILOT_RIGHT - DEFAULT_COPILOT_WIDTH);
      setRawBounds({
        isOpen: true,
        left: defaultLeft,
        right: winW - DEFAULT_COPILOT_RIGHT,
        bottom: DEFAULT_COPILOT_BOTTOM,
        width: DEFAULT_COPILOT_WIDTH,
        height: 650,
      });
      return;
    }

    const rect = el.getBoundingClientRect();
    const isExpanded = el.classList.contains('sh-copilot-drawer--expanded');
    const width = rect.width > 50 ? rect.width : (isExpanded ? EXPANDED_COPILOT_WIDTH : DEFAULT_COPILOT_WIDTH);
    const height = rect.height > 50 ? rect.height : (isExpanded ? 840 : 650);

    // If rect.right is zero (e.g. during initial animation phase), fallback to standard right margin
    const right = rect.right > 50 ? rect.right : (winW - DEFAULT_COPILOT_RIGHT);
    const left = rect.left > 0 && rect.width > 50 ? rect.left : Math.max(0, right - width);
    const bottom = rect.bottom > 50 ? Math.max(0, winH - rect.bottom) : DEFAULT_COPILOT_BOTTOM;

    setRawBounds({
      isOpen: true,
      left,
      right,
      bottom,
      width,
      height,
    });
  }, []);

  useEffect(() => {
    if (!copilotOpen) return;

    // Check across animation frames and timers as Copilot animates in
    rafRef.current = requestAnimationFrame(measure);
    const t1 = setTimeout(measure, 60);
    const t2 = setTimeout(measure, 180);
    const t3 = setTimeout(measure, 600);

    let resizeObs: ResizeObserver | null = null;
    let mutObs: MutationObserver | null = null;

    const el = document.querySelector('.sh-copilot-drawer');
    if (el && typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(() => {
        measure();
      });
      resizeObs.observe(el);

      mutObs = new MutationObserver(() => {
        measure();
      });
      mutObs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
    }

    window.addEventListener('resize', measure);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (resizeObs) resizeObs.disconnect();
      if (mutObs) mutObs.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [copilotOpen, measure]);

  return {
    copilotOpen,
    bounds,
    measure,
  };
}
