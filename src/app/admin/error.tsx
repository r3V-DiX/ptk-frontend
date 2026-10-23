'use client';

import { ShieldAlert } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function AdminErrorBoundary({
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
      icon={ShieldAlert}
      title="Platform Administration Error"
      fallbackMessage="An unexpected rendering error occurred in the Platform Admin portal."
      logTag="AdminSectionError"
      homeHref="/dashboard"
      homeLabel="Return to Dashboard"
    />
  );
}
