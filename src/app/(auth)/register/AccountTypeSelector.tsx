'use client';
// src/app/(auth)/register/AccountTypeSelector.tsx
// FE-ONB-V2-5 — Individual vs Business/Team selector.
// Revision: added a per-option icon so the two cards are distinguishable
// at a glance, not just by text weight; selected state gets a stronger
// border + a small check mark instead of relying on background tint alone.

import { Building2, Check, User } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { AccountType } from '@/features/auth/types/v2';

export interface AccountTypeSelectorProps {
  value: AccountType;
  onSelect: (type: AccountType) => void;
  disabled?: boolean;
}

const OPTIONS: ReadonlyArray<{ value: AccountType; label: string; description: string; icon: typeof User }> = [
  { value: 'individual', label: 'Individual', description: 'For personal security work', icon: User },
  { value: 'business', label: 'Business/Team', description: 'For organizations and security teams', icon: Building2 },
];

export function AccountTypeSelector({ value, onSelect, disabled }: AccountTypeSelectorProps) {
  return (
    <div role="group" aria-label="Account type" className="grid grid-cols-2 gap-3">
      {OPTIONS.map((opt) => {
        const selected = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => {
              if (!selected) onSelect(opt.value);
            }}
            className={cn(
              'relative flex flex-col items-start gap-1.5 rounded-lg border-2 px-3.5 py-3 text-left',
              'transition-colors duration-150 ease-out',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              selected
                ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                : 'border-[var(--border-strong)] bg-transparent hover:bg-muted',
            )}
          >
            {selected ? (
              <span
                className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full"
                style={{ background: 'var(--accent-primary)' }}
              >
                <Check size={10} strokeWidth={3} className="text-primary-foreground" />
              </span>
            ) : null}
            <Icon
              size={18}
              className={selected ? 'text-[var(--accent-primary-text)]' : 'text-muted-foreground'}
            />
            <span className={cn('text-sm font-semibold', selected ? 'text-foreground' : 'text-secondary-foreground')}>
              {opt.label}
            </span>
            <span className="text-xs text-muted-foreground">{opt.description}</span>
          </button>
        );
      })}
    </div>
  );
}

export default AccountTypeSelector;