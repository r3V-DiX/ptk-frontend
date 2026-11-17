'use client';

import { CreditCard } from 'lucide-react';
import { RouteErrorFallback } from '@/components/ui/RouteErrorFallback';

export default function BillingErrorBoundary({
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
      icon={CreditCard}
      title="Failed to load Billing"
      fallbackMessage="An unexpected error occurred while loading billing and plan information."
      logTag="BillingSectionError"
      homeHref="/dashboard"
      homeLabel="Dashboard Overview"
    />
  );
}
