'use client';

import { Server } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function AssetsErrorBoundary({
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
      icon={Server}
      title="Failed to load Assets"
      fallbackMessage="An unexpected error occurred while loading the asset inventory."
      logTag="AssetsSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
