import { Suspense } from 'react';
import NewScanForm from '@/components/new-scan/NewScanForm';

export const metadata = { title: 'New Scan — Pentoolkit' };

export default function NewScanPage() {
  return (
    <div className="w-full max-w-[1280px] mx-auto py-2 sm:py-4 px-4 sm:px-6 lg:px-8">
      <Suspense fallback={null}>
        <NewScanForm />
      </Suspense>
    </div>
  );
}

