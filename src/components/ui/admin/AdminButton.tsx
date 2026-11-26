// Path: src/components/ui/admin/AdminButton.tsx
// Authoritative High-Contrast Admin Button Component (FE-V2-PLATFORM-ADMIN)

import React from 'react';
import { Loader2 } from 'lucide-react';

export type AdminButtonVariant =
  | 'primary'
  | 'secondary'
  | 'warning'
  | 'danger'
  | 'ghost';

export type AdminButtonSize = 'sm' | 'md' | 'lg';

interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdminButtonVariant;
  size?: AdminButtonSize;
  pill?: boolean;
  loading?: boolean;
  leftIcon?: React.ComponentType<{ size?: number; className?: string }>;
  rightIcon?: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
}

const variantStyles: Record<AdminButtonVariant, string> = {
  primary:
    'bg-[#5B4BDB] hover:bg-[#4938C6] active:bg-[#3D2DB3] text-white border border-[#5B4BDB] shadow-xs focus-visible:ring-2 focus-visible:ring-[#7C6CF2]/50',
  secondary:
    'bg-[#FFFFFF] hover:bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1] shadow-2xs focus-visible:ring-2 focus-visible:ring-[#7C6CF2]/30',
  warning:
    'bg-[#B45309] hover:bg-[#92400E] active:bg-[#78350F] text-white border border-[#B45309] shadow-xs focus-visible:ring-2 focus-visible:ring-[#F59E0B]/50',
  danger:
    'bg-[#B91C1C] hover:bg-[#991B1B] active:bg-[#7F1D1D] text-white border border-[#B91C1C] shadow-xs focus-visible:ring-2 focus-visible:ring-[#B91C1C]/50',
  ghost:
    'bg-transparent hover:bg-[#E2E8F0] text-[#475569] hover:text-[#172033] border border-transparent focus-visible:ring-2 focus-visible:ring-[#7C6CF2]/30',
};

const sizeStyles: Record<
  AdminButtonSize,
  {
    padding: string;
    iconSize: number;
  }
> = {
  sm: {
    padding: 'px-3 py-1.5 text-xs font-semibold gap-1.5 min-h-[34px]',
    iconSize: 13,
  },
  md: {
    padding: 'px-4 py-2 text-xs sm:text-sm font-semibold gap-2 min-h-[38px]',
    iconSize: 15,
  },
  lg: {
    padding: 'px-5 py-2.5 text-sm font-semibold gap-2.5 min-h-[42px]',
    iconSize: 16,
  },
};

export const AdminButton = React.forwardRef<HTMLButtonElement, AdminButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      pill = false,
      loading = false,
      leftIcon: LeftIcon,
      rightIcon: RightIcon,
      disabled,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const v = variantStyles[variant];
    const s = sizeStyles[size];
    const rounded = pill ? 'rounded-full' : 'rounded-xl';

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center font-medium select-none cursor-pointer active:scale-[0.98] transition-all duration-150 disabled:bg-[#E2E8F0] disabled:text-[#64748B] disabled:border-[#CBD5E1] disabled:opacity-75 disabled:cursor-not-allowed disabled:pointer-events-none ${v} ${s.padding} ${rounded} ${className}`}
        {...props}
      >
        {loading ? (
          <Loader2 size={s.iconSize} className="animate-spin shrink-0" />
        ) : (
          LeftIcon && <LeftIcon size={s.iconSize} className="shrink-0" />
        )}
        <span className="truncate">{children}</span>
        {!loading && RightIcon && <RightIcon size={s.iconSize} className="shrink-0" />}
      </button>
    );
  }
);

AdminButton.displayName = 'AdminButton';
