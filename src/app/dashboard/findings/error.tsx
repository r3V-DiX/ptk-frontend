'use client';

import { AlertTriangle } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function FindingsErrorBoundary({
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
      title="Failed to load Findings section"
      fallbackMessage="An unexpected rendering error occurred while loading findings data."
      logTag="FindingsSectionError"
    />
  );
}
