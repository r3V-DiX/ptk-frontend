import React, { useState } from "react";
import { Spinner } from "./metrics";

// ─────────────────────────────────────────────────────────────────────────────
// BUTTONS
// ─────────────────────────────────────────────────────────────────────────────

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type BtnSize    = 'sm' | 'md' | 'lg';

const BTN_STYLES: Record<BtnVariant, {
  background: string; color: string; border: string;
  hoverBg: string; hoverColor: string; hoverBorder: string;
}> = {
  primary: {
    background:  'var(--accent-primary)',
    color:       '#ffffff',
    border:      '1px solid var(--accent-primary)',
    hoverBg:     'var(--accent-primary-hover)',
    hoverColor:  '#ffffff',
    hoverBorder: '1px solid var(--accent-primary-hover)',
  },
  secondary: {
    background:  'var(--bg-elevated)',
    color:       'var(--text-primary)',
    border:      '1px solid var(--border-strong)',
    hoverBg:     'var(--bg-hover)',
    hoverColor:  'var(--text-primary)',
    hoverBorder: '1px solid var(--border-strong)',
  },
  ghost: {
    background:  'transparent',
    color:       'var(--text-secondary)',
    border:      '1px solid transparent',
    hoverBg:     'var(--bg-hover)',
    hoverColor:  'var(--text-primary)',
    hoverBorder: '1px solid var(--border-default)',
  },
  danger: {
    background:  'var(--sev-critical-bg)',
    color:       'var(--sev-critical-text)',
    border:      '1px solid var(--sev-critical-border)',
    hoverBg:     'var(--danger-dim)',
    hoverColor:  'var(--sev-critical-text)',
    hoverBorder: '1px solid var(--sev-critical-border)',
  },
  success: {
    background:  'var(--status-success)',
    color:       '#ffffff',
    border:      '1px solid var(--status-success)',
    hoverBg:     'var(--status-success)',
    hoverColor:  '#ffffff',
    hoverBorder: '1px solid var(--status-success)',
  },
};

const BTN_SIZES: Record<BtnSize, { height: number; padding: string; fontSize: number; gap: number }> = {
  sm: { height: 28, padding: '0 10px', fontSize: 12, gap: 5  },
  md: { height: 32, padding: '0 14px', fontSize: 13, gap: 6  },
  lg: { height: 38, padding: '0 18px', fontSize: 14, gap: 8  },
};

export function Button({
  children,
  variant  = 'secondary',
  size     = 'md',
  onClick,
  disabled,
  loading,
  icon,
  style,
  type     = 'button',
}: {
  children:  React.ReactNode;
  variant?:  BtnVariant;
  size?:     BtnSize;
  onClick?:  () => void;
  disabled?: boolean;
  loading?:  boolean;
  icon?:     React.ReactNode;
  style?:    React.CSSProperties;
  type?:     'button' | 'submit' | 'reset';
}) {
  const [hovered, setHovered] = useState(false);
  const v = BTN_STYLES[variant];
  const s = BTN_SIZES[size];
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      style={{
        display:        'inline-flex',
        alignItems:     'center',
        justifyContent: 'center',
        gap:            s.gap,
        height:         s.height,
        padding:        s.padding,
        fontSize:       s.fontSize,
        fontWeight:     500,
        fontFamily:     'var(--font-sans)',
        letterSpacing:  '-0.01em',
        borderRadius:   'var(--radius-md)',
        cursor:         isDisabled ? 'not-allowed' : 'pointer',
        opacity:        isDisabled ? 0.5 : 1,
        transition:     'background 0.1s, color 0.1s, border-color 0.1s, opacity 0.1s',
        background:     hovered && !isDisabled ? v.hoverBg    : v.background,
        color:          hovered && !isDisabled ? v.hoverColor  : v.color,
        border:         hovered && !isDisabled ? v.hoverBorder : v.border,
        whiteSpace:     'nowrap',
        ...style,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {loading ? <Spinner size={12} /> : icon}
      {children}
    </button>
  );
}

