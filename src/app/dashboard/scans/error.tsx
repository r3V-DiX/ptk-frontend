'use client';

import { AlertTriangle } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function ScansErrorBoundary({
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
      icon={AlertTriangle}
      title="Failed to load Scans section"
      fallbackMessage="An unexpected rendering error occurred while loading this view."
      logTag="ScansSectionError"
    />
  );
}
