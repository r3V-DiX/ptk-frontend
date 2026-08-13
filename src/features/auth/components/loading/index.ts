// src/features/auth/components/loading/index.ts
// Loading components (Task 8) — the shared button spinner, the skeleton
// system (reusing the design system's `.skeleton` class), and the
// overlay. All respect prefers-reduced-motion and are pure presentation.

export { ButtonSpinner } from './ButtonSpinner';
export type { ButtonSpinnerProps } from './ButtonSpinner';

export { SkeletonBar } from './SkeletonBar';
export type { SkeletonBarProps } from './SkeletonBar';

export { FieldSkeleton } from './FieldSkeleton';
export type { FieldSkeletonProps } from './FieldSkeleton';

export { InputSkeleton } from './InputSkeleton';
export type { InputSkeletonProps } from './InputSkeleton';

export { FormSkeleton } from './FormSkeleton';
export type { FormSkeletonProps } from './FormSkeleton';

export { LoadingOverlay } from './LoadingOverlay';
export type { LoadingOverlayProps } from './LoadingOverlay';
