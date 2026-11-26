'use client';

import { Target } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function TargetsErrorBoundary({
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
      icon={Target}
      title="Failed to load Targets section"
      fallbackMessage="An unexpected rendering error occurred while loading target inventory."
      logTag="TargetsSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
