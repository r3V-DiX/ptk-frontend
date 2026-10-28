'use client';

import { User } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function ProfileErrorBoundary({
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
      icon={User}
      title="Failed to load Profile"
      fallbackMessage="An unexpected error occurred while loading your profile settings."
      logTag="ProfileSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
