import { Suspense } from 'react';
import NewScanForm from '@/components/new-scan/NewScanForm';

export const metadata = { title: 'New Scan — Pentoolkit' };

export default function NewScanPage() {
  return (
    <div className="flex h-full min-h-[calc(100vh-140px)] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <Suspense>
        <NewScanForm />
      </Suspense>
    </div>
  );
}
