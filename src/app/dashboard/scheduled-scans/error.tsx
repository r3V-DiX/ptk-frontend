'use client';

import { Calendar } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function ScheduledScansErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorFallback
      error={error}
      reset={reset}
      icon={Calendar}
      title="Failed to load Scheduled Scans"
      fallbackMessage="An unexpected error occurred while loading scheduled scan configurations."
      logTag="ScheduledScansSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
