'use client';

import React from 'react';
import { cn } from '@/lib/cn';
import { ButtonSpinner } from '../loading';
import type { ButtonProps } from './Button';

export interface ProviderButtonProps extends Omit<ButtonProps, 'variant' | 'icon' | 'children'> {
  /** The provider mark. */
  icon: React.ComponentType<{ size?: number | string; className?: string }> | React.ReactNode;
  /** Provider-specific label, e.g. "Continue with Google". */
  label: string;
}

export function ProviderButton({ icon, label, loading, disabled, className, ...rest }: ProviderButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'w-full h-11 px-4 rounded-lg border transition-all flex items-center justify-center gap-2.5 font-medium text-sm',
        isDisabled
          ? 'bg-slate-50/60 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
          : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700 shadow-sm hover:shadow cursor-pointer active:scale-[0.99]',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <ButtonSpinner size={16} />
      ) : (
        React.isValidElement(icon) ? icon : null
      )}
      <span>{label}</span>
    </button>
  );
}

export default ProviderButton;
