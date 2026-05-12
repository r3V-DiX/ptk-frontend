import { Suspense } from 'react';
import NewScanForm from '@/components/new-scan/NewScanForm';

export const metadata = { title: 'New Scan — Pentoolkit' };

export default function NewScanPage() {
  return (
    /*
     * Bleed out of the dashboard main's 24px padding so the wizard
     * fills edge-to-edge. The main element uses overflow-auto, so
     * we need height: calc(100% + 48px) to compensate.
     */
    <div style={{
      margin:  'calc(-1 * var(--page-padding-x))',
      height:  'calc(100% + var(--page-padding-x) + var(--page-padding-x))',
      display: 'flex',
      flexDirection: 'column',
    }}>
      <Suspense>
        <NewScanForm />
      </Suspense>
    </div>
  );
}
