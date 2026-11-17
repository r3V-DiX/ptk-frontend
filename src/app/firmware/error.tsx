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
      title="Firmware Lab Module Error"
      fallbackMessage="An error occurred while rendering the firmware analysis interface."
      logTag="FirmwareSectionError"
      homeHref="/dashboard"
      homeLabel="Back to Dashboard"
    />
  );
}
