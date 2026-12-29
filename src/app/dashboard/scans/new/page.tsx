import { Suspense } from 'react';
import NewScanForm from '@/components/new-scan/NewScanForm';
// Load route CSS at the page level so it is in the initial payload, not discovered late via child chunks.
import '@/components/new-scan/target-scope.css';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';

export const metadata = { title: 'New Scan — Pentoolkit' };

export default function NewScanPage() {
  return (
    <div className="w-full h-full p-0 flex flex-col min-h-0">
      <Suspense
        fallback={
          <SkeletonContainer label="Loading scan launcher" className="ptk-new-scan-shell p-6 space-y-4">
            <Skeleton width={200} height={24} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Skeleton width="100%" height={240} radius={12} className="lg:col-span-2" />
              <Skeleton width="100%" height={240} radius={12} />
            </div>
          </SkeletonContainer>
        }
      >
        <NewScanForm />
      </Suspense>
    </div>
  );
}
