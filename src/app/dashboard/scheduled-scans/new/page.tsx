// src/app/dashboard/scheduled-scans/new/page.tsx
import { Suspense } from 'react';
import ScheduledScanForm from '@/components/scheduled-scans/ScheduledScanForm';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

export const metadata = { title: 'New Scheduled Scan — Pentoolkit' };

export default function NewScheduledScanPage() {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <Suspense
        fallback={
          <SkeletonContainer label="Loading schedule builder" className="space-y-4">
            <Skeleton width={220} height={24} />
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4">
              <Skeleton width="100%" height={42} radius={8} />
              <Skeleton width="100%" height={42} radius={8} />
              <Skeleton width="100%" height={42} radius={8} />
            </div>
          </SkeletonContainer>
        }
      >
        <ScheduledScanForm />
      </Suspense>
    </div>
  );
}