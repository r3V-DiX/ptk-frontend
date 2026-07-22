// src/components/ui/ptk/tokens/index.ts
// TypeScript mirrors of CSS custom properties defined in themes.css.
// Use these when you need token values in JS (e.g. canvas rendering, charts).
// For styling HTML elements, always prefer the CSS variables directly.

// ── Spacing ───────────────────────────────────────────────────────────────────
export const space = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  '2xl': 48,
  '3xl': 64,
} as const;

// ── Border radius ─────────────────────────────────────────────────────────────
export const radius = {
  xs:   3,
  sm:   5,
  md:   8,
  lg:   12,
  xl:   16,
  pill: 9999,
} as const;

// ── Typography scale (px) ─────────────────────────────────────────────────────
export const fontSize = {
  xs:   11,
  sm:   13,
  base: 14,
  md:   15,
  lg:   18,
  xl:   22,
  '2xl': 28,
  '3xl': 36,
} as const;

// ── Font weight ───────────────────────────────────────────────────────────────
export const fontWeight = {
  normal:   400,
  medium:   500,
  semibold: 600,
} as const;

// ── Line height ───────────────────────────────────────────────────────────────
export const lineHeight = {
  tight:   1.3,
  normal:  1.5,
  relaxed: 1.7,
} as const;

// ── Transition durations (ms) ─────────────────────────────────────────────────
export const duration = {
  fast:   120,
  normal: 200,
  slow:   320,
} as const;

// ── Z-index ───────────────────────────────────────────────────────────────────
export const zIndex = {
  base:    0,
  raised:  10,
  sticky:  100,
  overlay: 200,
  modal:   300,
  toast:   400,
  tooltip: 500,
} as const;

// ── Layout dimensions (px) ────────────────────────────────────────────────────
export const layout = {
  sidebarWidth:          248,
  sidebarWidthCollapsed:  60,
  sidebarWidthMobile:    280,
  topnavHeight:           64,
  contentMaxWidth:       1200,
  contentMaxWidthWide:   1440,
  pagePaddingX:           24,
  pagePaddingXMobile:     16,
} as const;

// ── Panel defaults (px) ───────────────────────────────────────────────────────
export const panelWidth = {
  explorerDefault:  260,
  explorerMin:      200,
  explorerMax:      400,
  inspectorDefault: 300,
  inspectorMin:     220,
  inspectorMax:     420,
} as const;

// ── Toolbar heights (px) ──────────────────────────────────────────────────────
export const toolbarHeight = {
  topbar:  52,
  toolbar: 44,
  tabBar:  38,
  navBar:  40,
} as const;

// ── Icon sizes (px) ───────────────────────────────────────────────────────────
export const iconSize = {
  xs:  11,
  sm:  13,
  md:  16,
  lg:  20,
  xl:  24,
  '2xl': 32,
} as const;

// ── Animation easing ─────────────────────────────────────────────────────────
export const easing = {
  default: 'ease',
  spring:  'cubic-bezier(0.16,1,0.3,1)',
  sharp:   'cubic-bezier(0.4,0,0.2,1)',
} as const;
