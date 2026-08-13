// src/hooks/use-breakpoint.ts
// F1 Foundation — Responsive System (JS). Mirrors the breakpoint tokens
// in foundation-tokens.css so components can branch on the same scale
// the CSS uses (768 / 1024 / 1440 / 1920). Prefer CSS where possible;
// this is for imperative behavior (render logic, event wiring) only.
'use client';

import { useMediaQuery } from './use-media-query';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop' | 'large' | 'ultra';

const UP_MOBILE  = '(min-width: 768px)';
const UP_TABLET  = '(min-width: 1024px)';
const UP_DESKTOP = '(min-width: 1440px)';
const UP_ULTRA   = '(min-width: 1920px)';

const DOWN_MOBILE = '(max-width: 767px)';

export function useBreakpoint(): Breakpoint {
  const ultra    = useMediaQuery(UP_ULTRA);
  const desktop  = useMediaQuery(UP_DESKTOP);
  const tablet   = useMediaQuery(UP_TABLET);
  const mobile   = useMediaQuery(UP_MOBILE);

  if (ultra)   return 'ultra';
  if (desktop) return 'large';
  if (tablet)  return 'desktop';
  if (mobile)  return 'tablet';
  return 'mobile';
}

/** True when the viewport is below 768px (mobile). */
export function useIsMobile(): boolean {
  return useMediaQuery(DOWN_MOBILE);
}

/** True when the viewport is at least 768px. */
export function useIsDesktop(): boolean {
  return useMediaQuery(UP_MOBILE);
}
