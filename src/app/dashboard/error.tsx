'use client';

import { AlertTriangle } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function DashboardErrorBoundary({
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
      title="Dashboard Section Error"
      fallbackMessage="An unexpected error occurred while rendering this dashboard section."
      logTag="DashboardSegmentError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
      minHeight="420px"
    />
  );
}
