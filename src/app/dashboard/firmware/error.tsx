'use client';

import { Cpu } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function FirmwareErrorBoundary({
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
      icon={Cpu}
      title="Failed to load Firmware Analysis"
      fallbackMessage="An unexpected error occurred while loading firmware analysis data."
      logTag="FirmwareSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
