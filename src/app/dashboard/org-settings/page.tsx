// src/app/dashboard/org-settings/page.tsx
import { Suspense } from 'react';
import OrgSettingsPage from '@/features/orgs/components/OrgSettingsPage';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

export default function Page() {
  return (
    <Suspense
      fallback={
        <SkeletonContainer label="Loading organization settings" className="org-sett-root space-y-5">
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Skeleton width={44} height={44} radius={10} />
              <div className="space-y-2">
                <Skeleton width={190} height={18} />
                <Skeleton width={140} height={12} />
              </div>
            </div>
            <Skeleton width={110} height={34} radius={8} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 space-y-2">
              {[0, 1, 2, 3].map((i) => <Skeleton key={i} width="100%" height={36} radius={8} />)}
            </div>
            <div className="lg:col-span-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 space-y-4">
              <Skeleton width={180} height={18} />
              <Skeleton width="100%" height={40} radius={8} />
              <Skeleton width="100%" height={40} radius={8} />
            </div>
          </div>
        </SkeletonContainer>
      }
    >
      <OrgSettingsPage />
    </Suspense>
  );
}
