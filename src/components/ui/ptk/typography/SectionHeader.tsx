'use client';
// src/components/ui/ptk/typography/SectionHeader.tsx
// Within-page section title with optional right-side actions.

import React from 'react';

interface SectionHeaderProps {
  title: string;
  actions?: React.ReactNode;
  as?: 'h2' | 'h3' | 'h4' | 'p';
  className?: string;
}

export function SectionHeader({ title, actions, as: Tag = 'h3', className = '' }: SectionHeaderProps) {
  return (
    <div className={['ptk-section-header', className].filter(Boolean).join(' ')}>
      <Tag className="ptk-section-header__title">{title}</Tag>
      {actions && <div className="ptk-section-header__actions">{actions}</div>}
    </div>
  );
}
