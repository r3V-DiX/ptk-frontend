/**
 * src/features/entitlements/components/FeatureStatus.tsx
 *
 * Renders entitlement state with check or lock icons for settings/feature tables.
 */

import React from 'react';
import { Check, Lock, X } from 'lucide-react';

interface FeatureStatusProps {
  name: string;
  enabled: boolean;
  requiredTier?: string;
  className?: string;
}

export function FeatureStatus({
  name,
  enabled,
  requiredTier,
  className = '',
}: FeatureStatusProps) {
  return (
    <div className={`flex items-center justify-between py-2 text-xs border-b border-border-subtle last:border-0 ${className}`}>
      <span className={enabled ? 'text-text-primary font-medium' : 'text-text-muted'}>
        {name}
      </span>
      {enabled ? (
        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
          <Check size={14} className="text-emerald-400" /> Enabled
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-text-muted font-normal">
          <Lock size={12} className="text-text-muted" />
          {requiredTier ? `${requiredTier.toUpperCase()} required` : 'Locked'}
        </span>
      )}
    </div>
  );
}
