'use client';
// src/app/(auth)/register/AccountTypeSelector.tsx
// FE-ONB-V2-5 — Individual vs Business/Team selector, shown above the email
// field on both registration entry screens (RegisterContent at /register,
// BusinessSignupContent at /register/business).
//
// This is a UI toggle only. Selecting the OTHER option navigates to the
// other screen — each already owns its own correct, unmodified
// register/begin -> OTP -> register/complete flow with its own fixed
// account_type (RegisterContent always sends "individual",
// BusinessSignupContent always sends "business"). So the selected type can
// never drift mid-flow, survives a refresh, and needs no shared cross-page
// state: it's implied by which screen you're on, not by transient component
// state. The email/OTP/name-collection steps on each screen are unchanged.

import { cn } from '@/lib/cn';
import type { AccountType } from '@/features/auth/types/v2';

export interface AccountTypeSelectorProps {
  /** Which screen this is rendered on — the currently-active type. */
  value: AccountType;
  /** Fired only when the user picks the OTHER option (never fires for the already-active one). */
  onSelect: (type: AccountType) => void;
  disabled?: boolean;
}

const OPTIONS: ReadonlyArray<{ value: AccountType; label: string; description: string }> = [
  { value: 'individual', label: 'Individual', description: 'For personal security work' },
  { value: 'business', label: 'Business/Team', description: 'For organizations and security teams' },
];

export function AccountTypeSelector({ value, onSelect, disabled }: AccountTypeSelectorProps) {
  return (
    <div role="group" aria-label="Account type" className="grid grid-cols-2 gap-2">
      {OPTIONS.map((opt) => {
        const selected = opt.value === value;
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
              'flex flex-col items-start gap-0.5 rounded-md border px-3 py-2.5 text-left',
              'transition-colors duration-150 ease-out',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)]',
              'disabled:cursor-not-allowed disabled:opacity-50',
              selected
                ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]'
                : 'border-[var(--border-strong)] bg-transparent hover:bg-muted',
            )}
          >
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
