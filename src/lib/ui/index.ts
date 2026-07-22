/**
 * lib/ui — Shared UI primitive library for Pentoolkit.
 *
 * Import from here in new code:
 *   import { SeverityBadge, StatusBadge, EmptyState, Spinner, Skeleton } from '@/lib/ui';
 *
 * These components replace all locally-defined equivalents.
 * Never redefine these primitives in page or feature files.
 */

export { SeverityBadge, StatusBadge, ScanStatusBadge, FindingStatusBadge, SeverityDot } from './Badge';
export { Button } from './Button';
export type { ButtonVariant, ButtonSize } from './Button';
export { Card, CardHeader } from './Card';
export { EmptyState } from './EmptyState';
export { Skeleton, SkeletonText, SkeletonCard } from './Skeleton';
export { Spinner } from './Spinner';
