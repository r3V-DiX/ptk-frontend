'use client';
// src/features/auth/components/buttons/Button.tsx
// The single button primitive for the auth form system (Task 5). One
// consistent visual language: three variants (primary/secondary/ghost),
// three sizes, loading + disabled states, leading-icon + spinner
// support, and full-width responsiveness. Focus is not duplicated here —
// the global :focus-visible rule (foundation-utilities.css) already
// draws the app-wide indigo ring on every button.
//
// Styling maps 1:1 to the canonical design-system Button tokens:
//   primary   → bg --accent-primary, text --text-inverse (white), hover --accent-primary-hover
//   secondary → bg --bg-elevated,    border --border-strong,      hover --bg-hover
//   ghost     → transparent,          text --text-secondary,       hover --bg-hover

import React from 'react';
import { cn } from '@/lib/cn';
import { ButtonSpinner } from '../loading';

export type AuthButtonVariant = 'primary' | 'secondary' | 'ghost';
export type AuthButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_BASE = [
  'inline-flex items-center justify-center rounded-md border font-medium',
  'whitespace-nowrap transition-colors duration-150 ease-out',
  'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

const BUTTON_VARIANTS: Record<AuthButtonVariant, string> = {
  primary:
    'border-transparent bg-primary text-primary-foreground enabled:hover:bg-[var(--accent-primary-hover)]',
  secondary:
    'border-[var(--border-strong)] bg-secondary text-foreground enabled:hover:bg-muted',
  ghost:
    'border-transparent bg-transparent text-secondary-foreground enabled:hover:bg-muted enabled:hover:text-foreground',
};

const BUTTON_SIZES: Record<AuthButtonSize, string> = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-11 gap-2 px-5 text-sm',
};

export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** Primary = filled indigo CTA, secondary = elevated, ghost = quiet. */
  variant?: AuthButtonVariant;
  /** sm=36px · md=40px · lg=44px (lg matches the 44px input target). */
  size?: AuthButtonSize;
  /** Shows a spinner, disables the button, and sets aria-busy. */
  loading?: boolean;
  /** Optional leading icon (replaced by the spinner while loading). */
  icon?: React.ComponentType<{ size?: number | string; className?: string }> | React.ReactNode;
  /** Stretches to the full container width (mobile-friendly CTAs). */
  fullWidth?: boolean;
  className?: string;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  icon: Icon,
  fullWidth,
  className,
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(BUTTON_BASE, BUTTON_VARIANTS[variant], BUTTON_SIZES[size], fullWidth && 'w-full', className)}
      {...rest}
    >
      {loading ? (
        <ButtonSpinner size={iconSize} />
      ) : Icon ? (
        React.isValidElement(Icon) ? (
          Icon
        ) : typeof Icon === 'function' ? (
          <Icon aria-hidden="true" size={iconSize} />
        ) : null
      ) : null}
      {children}
    </button>
  );
}

export default Button;
