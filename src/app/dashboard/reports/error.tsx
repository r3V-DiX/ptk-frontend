'use client';

import { FileBarChart } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function ReportsErrorBoundary({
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
      icon={FileBarChart}
      title="Failed to load Reports & Analytics"
      fallbackMessage="An unexpected rendering error occurred while loading reports data."
      logTag="ReportsSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
