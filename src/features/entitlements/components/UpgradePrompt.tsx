/**
 * src/features/entitlements/components/UpgradePrompt.tsx
 *
 * Contextual locked-state card and upgrade prompt for unentitled features.
 */

import React from 'react';
import Link from 'next/link';
import { Lock, ArrowUpRight, ShieldAlert } from 'lucide-react';
import type { PlanTier } from '@/types/entitlements.types';

interface UpgradePromptProps {
  featureName: string;
  description?: string;
  requiredTier?: PlanTier | string;
  isSuspended?: boolean;
  className?: string;
  compact?: boolean;
}

export function UpgradePrompt({
  featureName,
  description,
  requiredTier = 'pro',
  isSuspended = false,
  className = '',
  compact = false,
}: UpgradePromptProps) {
  if (isSuspended) {
    return (
      <div
        className={`p-6 bg-rose-500/10 border border-rose-500/20 rounded-xl text-center flex flex-col items-center justify-center gap-3 ${className}`}
      >
        <div className="w-10 h-10 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center">
          <ShieldAlert size={20} />
        </div>
        <div>
          <h3 className="text-base font-semibold text-text-primary">Organization Suspended</h3>
          <p className="text-xs text-text-muted mt-1 max-w-md">
            This organization is currently suspended. Protected security scanning and team actions are restricted.
          </p>
        </div>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={`p-4 bg-bg-card border border-border-default rounded-lg flex items-center justify-between gap-4 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
            <Lock size={14} />
          </div>
          <div>
            <span className="text-xs font-semibold text-text-primary block">
              {featureName} (🔒 {requiredTier.toUpperCase()} feature)
            </span>
            {description && <span className="text-[11px] text-text-muted block">{description}</span>}
          </div>
        </div>
        <Link
          href="/dashboard/org-settings?tab=billing"
          className="text-xs font-medium text-primary hover:text-primary-hover flex items-center gap-1 flex-shrink-0"
        >
          View Plans <ArrowUpRight size={12} />
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`p-8 bg-bg-card border border-border-default rounded-2xl text-center flex flex-col items-center justify-center gap-4 max-w-lg mx-auto my-8 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shadow-sm">
        <Lock size={24} />
      </div>
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase bg-primary/10 text-primary border border-primary/20 mb-2">
          {requiredTier} Plan Feature
        </div>
        <h3 className="text-lg font-bold text-text-primary tracking-tight">
          Unlock {featureName}
        </h3>
        <p className="text-xs text-text-muted mt-2 max-w-sm mx-auto leading-relaxed">
          {description ?? `Access advanced ${featureName} capabilities by upgrading your organization's subscription plan.`}
        </p>
      </div>

      <div className="flex items-center gap-3 mt-2">
        <Link
          href="/dashboard/org-settings?tab=billing"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
        >
          View Upgrade Options <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  );
}
