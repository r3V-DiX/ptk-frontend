// Path: src/components/ui/admin/AdminBadge.tsx
// Authoritative High-Contrast Admin Badge Component (FE-V2-PLATFORM-ADMIN)

import React from 'react';

export type AdminBadgeVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'brand'
  | 'purple';

export type AdminBadgeSize = 'sm' | 'md';

interface AdminBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: AdminBadgeVariant;
  size?: AdminBadgeSize;
  dot?: boolean;
  pulse?: boolean;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
}

const variantStyles: Record<
  AdminBadgeVariant,
  {
    container: string;
    dot: string;
  }
> = {
  neutral: {
    container: 'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1]',
    dot: 'bg-[#64748B]',
  },
  success: {
    container: 'bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]',
    dot: 'bg-[#047857]',
  },
  warning: {
    container: 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]',
    dot: 'bg-[#92400E]',
  },
  danger: {
    container: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
    dot: 'bg-[#B91C1C]',
  },
  brand: {
    container: 'bg-[#E0E7FF] text-[#3730A3] border-[#A5B4FC]',
    dot: 'bg-[#4338CA]',
  },
  purple: {
    container: 'bg-[#F0EDFF] text-[#4338CA] border-[#C7D2FE]',
    dot: 'bg-[#5B4BDB]',
  },
};

const sizeStyles: Record<
  AdminBadgeSize,
  {
    pill: string;
    iconSize: number;
    dotSize: string;
  }
> = {
  sm: {
    pill: 'px-2.5 py-0.5 text-[11px] font-semibold gap-1.5',
    iconSize: 12,
    dotSize: 'size-1.5',
  },
  md: {
    pill: 'px-3 py-1 text-xs font-semibold gap-1.5',
    iconSize: 14,
    dotSize: 'size-2',
  },
};

export function AdminBadge({
  variant = 'neutral',
  size = 'sm',
  dot = false,
  pulse = false,
  icon: Icon,
  children,
  className = '',
  ...props
}: AdminBadgeProps) {
  const v = variantStyles[variant];
  const s = sizeStyles[size];

  return (
    <span
      className={`inline-flex items-center rounded-full border shadow-2xs font-mono select-none tracking-tight transition-colors ${v.container} ${s.pill} ${className}`}
      {...props}
    >
      {dot && (
        <span
          className={`shrink-0 rounded-full ${s.dotSize} ${v.dot} ${
            pulse ? 'animate-pulse' : ''
          }`}
          aria-hidden="true"
        />
      )}
      {Icon && <Icon size={s.iconSize} className="shrink-0" />}
      <span className="truncate">{children}</span>
    </span>
  );
}
