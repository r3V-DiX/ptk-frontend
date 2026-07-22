'use client';

/**
 * Button primitive — all interactive buttons in Pentoolkit.
 * CSS :hover via class names — no imperative onMouseEnter/onMouseLeave.
 */

import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost';
export type ButtonSize    = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:  ButtonVariant;
  size?:     ButtonSize;
  loading?:  boolean;
  icon?:     React.ReactNode;
  iconRight?: React.ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:      'ptk-btn-primary',
  secondary:    'ptk-btn-secondary',
  ghost:        'ptk-btn-ghost',
  danger:       'ptk-btn-danger',
  'danger-ghost': 'ptk-btn-danger-ghost',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'ptk-btn-sm',
  md: 'ptk-btn-md',
  lg: 'ptk-btn-lg',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  icon,
  iconRight,
  children,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const classes = ['ptk-btn', VARIANTS[variant], SIZES[size], className]
    .filter(Boolean).join(' ');

  return (
    <button {...props} disabled={disabled || loading} className={classes}>
      {loading ? (
        <span className="ptk-btn-spinner" aria-hidden="true" />
      ) : icon ? (
        <span className="ptk-btn-icon-left" aria-hidden="true">{icon}</span>
      ) : null}
      {children && <span>{children}</span>}
      {iconRight && !loading && (
        <span className="ptk-btn-icon-right" aria-hidden="true">{iconRight}</span>
      )}
    </button>
  );
}
