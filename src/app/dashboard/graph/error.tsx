'use client';

import { GitFork } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function GraphErrorBoundary({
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
      icon={GitFork}
      title="Failed to load Attack Graph"
      fallbackMessage="An unexpected error occurred while rendering the attack surface graph."
      logTag="GraphSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
