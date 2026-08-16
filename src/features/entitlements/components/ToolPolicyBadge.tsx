/**
 * src/features/entitlements/components/ToolPolicyBadge.tsx
 *
 * Badge component displaying tool availability status (Available, Pro, Enterprise, Maintenance, Disabled).
 */

import React from 'react';
import type { ToolPresentationState } from '@/types/entitlements.types';
import { Lock, AlertTriangle, XCircle, Check } from 'lucide-react';

interface ToolPolicyBadgeProps {
  state: ToolPresentationState;
  className?: string;
  showIcon?: boolean;
}

export function ToolPolicyBadge({ state, className = '', showIcon = true }: ToolPolicyBadgeProps) {
  switch (state) {
    case 'AVAILABLE':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ${className}`}
        >
          {showIcon && <Check size={10} />} Available
        </span>
      );
    case 'PRO_REQUIRED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-primary/10 text-primary border border-primary/20 ${className}`}
        >
          {showIcon && <Lock size={10} />} Pro Plan
        </span>
      );
    case 'ENTERPRISE_REQUIRED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20 ${className}`}
        >
          {showIcon && <Lock size={10} />} Enterprise
        </span>
      );
    case 'MAINTENANCE':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 ${className}`}
        >
          {showIcon && <AlertTriangle size={10} />} Maintenance
        </span>
      );
    case 'DISABLED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-rose-500/10 text-rose-400 border border-rose-500/20 ${className}`}
        >
          {showIcon && <XCircle size={10} />} Disabled
        </span>
      );
    case 'ORG_SUSPENDED':
      return (
        <span
          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-rose-500/10 text-rose-400 border border-rose-500/20 ${className}`}
        >
          {showIcon && <XCircle size={10} />} Suspended
        </span>
      );
    default:
      return null;
  }
}
