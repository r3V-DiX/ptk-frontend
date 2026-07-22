'use client';
// src/components/ui/ptk/cards/InfoCard.tsx
// Generic info card with optional icon, title, subtitle, body, and footer.

import React from 'react';

interface InfoCardProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  hoverable?: boolean;
  onClick?: () => void;
  className?: string;
}

export function InfoCard({
  icon,
  title,
  subtitle,
  children,
  footer,
  hoverable = false,
  onClick,
  className = '',
}: InfoCardProps) {
  const cls = [
    'ptk-info-card',
    hoverable || onClick ? 'ptk-info-card--hoverable' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={cls} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="ptk-info-card__header">
        {icon && <div className="ptk-info-card__icon">{icon}</div>}
        <div style={{ minWidth: 0, flex: 1 }}>
          <p className="ptk-info-card__title">{title}</p>
          {subtitle && <p className="ptk-info-card__subtitle">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="ptk-info-card__body">{children}</div>}
      {footer && <div className="ptk-info-card__footer">{footer}</div>}
    </div>
  );
}
