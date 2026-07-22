'use client';
// src/components/ui/ptk/layout/AppPanel.tsx
// Base panel surface primitive. All panel-style containers in the app
// should compose from this rather than defining their own card chrome.

import React from 'react';

type PanelVariant = 'default' | 'elevated' | 'flush';

interface AppPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: PanelVariant;
  scroll?: boolean;
  as?: 'div' | 'section' | 'aside' | 'nav';
}

const VARIANT_CLASS: Record<PanelVariant, string> = {
  default:  'ptk-panel',
  elevated: 'ptk-panel ptk-panel--elevated',
  flush:    'ptk-panel ptk-panel--flush',
};

export function AppPanel({
  variant = 'default',
  scroll = false,
  as: Tag = 'div',
  className = '',
  children,
  ...rest
}: AppPanelProps) {
  const cls = [
    VARIANT_CLASS[variant],
    scroll ? 'ptk-panel--scroll' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}
