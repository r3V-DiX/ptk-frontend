// src/hooks/use-reduced-motion.ts
// F1 Foundation — Motion Foundation (JS). Respects the user's
// prefers-reduced-motion preference for imperative animations and
// scroll-behavior choices that CSS can't reach. The CSS layer already
// collapses durations/transforms in the same media query.
'use client';

import { useMediaQuery } from './use-media-query';

export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
