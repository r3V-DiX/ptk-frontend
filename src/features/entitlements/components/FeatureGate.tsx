/**
 * src/features/entitlements/components/FeatureGate.tsx
 *
 * Declarative component for feature entitlement gating (FE-V2-ENTITLEMENTS-2).
 * Fails closed during loading/error and renders discoverable upgrade prompts when unentitled.
 */

import React from 'react';
import { useEntitlement } from '../hooks/use-organization-policy';
import { UpgradePrompt } from './UpgradePrompt';
import type { EntitlementFeatureCode, PlanTier } from '@/types/entitlements.types';

interface FeatureGateProps {
  feature: EntitlementFeatureCode;
  featureName?: string;
  description?: string;
  requiredTier?: PlanTier | string;
  fallback?: React.ReactNode;
  loadingFallback?: React.ReactNode;
  hideInsteadOfPrompt?: boolean;
  compactPrompt?: boolean;
  children: React.ReactNode;
}

export function FeatureGate({
  feature,
  featureName,
  description,
  requiredTier = 'pro',
  fallback,
  loadingFallback,
  hideInsteadOfPrompt = false,
  compactPrompt = false,
  children,
}: FeatureGateProps) {
  const { isEntitled, isLoading, isError, plan } = useEntitlement(feature);

  if (isLoading) {
    if (loadingFallback) return <>{loadingFallback}</>;
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isError || !isEntitled) {
    if (hideInsteadOfPrompt) return null;
    if (fallback) return <>{fallback}</>;

    return (
      <UpgradePrompt
        featureKey={feature}
        featureName={featureName ?? feature.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
        description={description}
        requiredTier={requiredTier}
        compact={compactPrompt}
      />
    );
  }

  return <>{children}</>;
}
