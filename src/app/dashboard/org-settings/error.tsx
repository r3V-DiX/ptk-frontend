'use client';

import { Building2 } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function OrgSettingsErrorBoundary({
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
      icon={Building2}
      title="Failed to load Organization Settings"
      fallbackMessage="An unexpected error occurred while loading organization configuration."
      logTag="OrgSettingsSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
