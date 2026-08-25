import { Suspense } from 'react';
import NewScanForm from '@/components/new-scan/NewScanForm';

export const metadata = { title: 'New Scan — Pentoolkit' };

export default function NewScanPage() {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-2">
      <Suspense fallback={null}>
        <NewScanForm />
      </Suspense>
    </div>
  );
}
