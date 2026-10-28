'use client';

import { Settings } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function SettingsErrorBoundary({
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
      icon={Settings}
      title="Failed to load Settings"
      fallbackMessage="An unexpected error occurred while loading workspace settings."
      logTag="SettingsSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
