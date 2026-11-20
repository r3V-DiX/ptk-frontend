import { Suspense } from 'react';
import NewScanForm from '@/components/new-scan/NewScanForm';

export const metadata = { title: 'New Scan — Pentoolkit' };

export default function NewScanPage() {
  return (
    <div className="w-full h-full p-0 flex flex-col min-h-0">
      <Suspense fallback={null}>
        <NewScanForm />
      </Suspense>
    </div>
  );
}
