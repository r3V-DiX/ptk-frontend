'use client';

import { Layers } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function BulkScansErrorBoundary({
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
      icon={Layers}
      title="Failed to load Bulk Scans"
      fallbackMessage="An unexpected error occurred while loading bulk scan history."
      logTag="BulkScansSectionError"
      homeHref="/dashboard/scans"
      homeLabel="All Scans"
    />
  );
}
