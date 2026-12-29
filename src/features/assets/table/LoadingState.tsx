// src/features/assets/table/LoadingState.tsx
// Loading state for the assets table

'use client';

import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

export function LoadingState() {
  return (
    <SkeletonContainer label="Loading assets" className="p-4 sm:p-6 space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 py-3 border-b border-[var(--border-subtle)] last:border-none"
        >
          <Skeleton width={16} height={16} radius={4} />
          <div className="flex-1 space-y-1.5 min-w-0">
            <Skeleton width="42%" height={14} />
            <Skeleton width="24%" height={10} />
          </div>
          <Skeleton width={64} height={22} radius={999} className="hidden sm:block" />
          <Skeleton width={56} height={14} className="hidden md:block" />
          <Skeleton width={76} height={14} className="hidden md:block" />
          <Skeleton width={28} height={28} radius={8} />
        </div>
      ))}
    </SkeletonContainer>
  );
}