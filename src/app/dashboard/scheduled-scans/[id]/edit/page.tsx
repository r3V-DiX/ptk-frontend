// src/app/dashboard/scheduled-scans/[id]/edit/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { scheduledScansAPI } from '@/features/scheduled-scans/services/scheduled-scans.service';
import type { ScheduledScanV2 } from '@/features/scheduled-scans/types';
import ScheduledScanForm from '@/components/scheduled-scans/ScheduledScanForm';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { extractApiError } from '@/lib/utils/api-error';

export default function EditScheduledScanPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <FeatureGate
      feature="scheduled_scans"
      featureName="Edit Scheduled Scan"
      description="Update target configuration, cron schedules, or tool selection."
      requiredTier="pro"
    >
      <EditScheduledScanContent id={id} />
    </FeatureGate>
  );
}

function EditScheduledScanContent({ id }: { id: string | undefined }) {
  const [data, setData] = useState<ScheduledScanV2 | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    scheduledScansAPI
      .getById(id)
      .then(res => setData(res))
      .catch(err => setError(extractApiError(err, 'Failed to load scheduled scan')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-full gap-2"
      style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
      <span className="w-3 h-3 rounded-full animate-spin" style={{
        borderWidth: 1.5, borderStyle: 'solid',
        borderTopColor: 'transparent',
        borderRightColor:'var(--accent-primary)',
        borderBottomColor:'var(--accent-primary)',
        borderLeftColor:'var(--accent-primary)',
      }} />
      <span className="text-xs">Loading...</span>
    </div>
  );

  if (error || !data) return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 space-y-4">
      <ErrorRetryBanner
        error={error ?? 'Scheduled scan not found.'}
        title="Failed to load scheduled scan"
        onRetry={load}
      />
      <Link
        href={id ? `/dashboard/scheduled-scans/${id}` : '/dashboard/scheduled-scans'}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
      >
        ← Back to Scheduled Scan
      </Link>
    </div>
  );

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      <ScheduledScanForm existing={data} />
    </div>
  );
}