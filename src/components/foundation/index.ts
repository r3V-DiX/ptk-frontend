// src/components/foundation/index.ts
// Pentoolkit F1 Enterprise Foundation — master barrel.
//
// One import point for everything future pages need from the shared
// foundation: layout composition, state presets, and accessibility.
// Re-exported ptk design-system pieces are canonical (not duplicated).

// ── Layout Foundation ──────────────────────────────────────────
export {
  PageLayout,
  PageContainer,
  PageContent,
  PageSection,
  PageGrid,
  PageCard,
  PageHeader,
  PageToolbar,
  PageToolbarGroup,
  PageToolbarSep,
  PageActionBar,
  SectionHeader,
} from './layout';
export type { PageContainerSize } from './layout';

// ── Loading / Empty / Error presets ────────────────────────────
export { PageLoading, PageError, LoadingState, EmptyState, ErrorState } from './feedback';

// ── Accessibility ──────────────────────────────────────────────
export { SkipLink } from './accessibility';

// ── Responsive + Motion hooks ──────────────────────────────────
export { useMediaQuery } from '@/hooks/use-media-query';
export { useBreakpoint, useIsMobile, useIsDesktop } from '@/hooks/use-breakpoint';
export type { Breakpoint } from '@/hooks/use-breakpoint';
export { useReducedMotion } from '@/hooks/use-reduced-motion';

// ── Global Providers + hooks ───────────────────────────────────
export { KeyboardProvider, useShortcut, useKeyboardScope } from '@/lib/keyboard';
export type { UseShortcutOptions } from '@/lib/keyboard';
export { DialogProvider, useDialog } from '@/lib/dialog';
export type { DialogOptions } from '@/lib/dialog';
