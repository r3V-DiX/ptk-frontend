// src/app/dashboard/scheduled-scans/new/page.tsx
import { Suspense } from 'react';
import ScheduledScanForm from '@/components/scheduled-scans/ScheduledScanForm';

export const metadata = { title: 'New Scheduled Scan — Pentoolkit' };

export default function NewScheduledScanPage() {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <Suspense fallback={null}>
        <ScheduledScanForm />
      </Suspense>
    </div>
  );
}