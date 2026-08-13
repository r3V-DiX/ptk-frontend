// src/components/foundation/feedback/index.ts
// F1 Loading / Empty / Error state presets.
//
// ptk states are re-exported (not reimplemented) so the whole app shares
// one loading/empty/error vocabulary; foundation adds page-level presets.

// ── Page-level presets (foundation-owned) ──────────────────────
export { PageLoading } from './PageLoading';
export { PageError } from './PageError';

// ── ptk feedback (canonical, not duplicated) ───────────────────
export { LoadingState } from '@/components/ui/ptk';
export { EmptyState } from '@/components/ui/ptk';
export { ErrorState } from '@/components/ui/ptk';
