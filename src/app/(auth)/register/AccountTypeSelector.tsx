'use client';

import React from 'react';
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
    <div role="group" aria-label="Account type" className="grid grid-cols-2 gap-3 mb-1">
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
              'relative flex flex-col items-start gap-1 rounded-xl p-3.5 text-left cursor-pointer transition-all',
              'disabled:cursor-not-allowed disabled:opacity-50',
              selected
                ? 'border-2 border-indigo-600 bg-indigo-50/25 ring-1 ring-indigo-600/20 shadow-xs'
                : 'border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60',
            )}
          >
            {selected && (
              <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#4F46E5] text-white">
                <Check size={10} strokeWidth={3} />
              </span>
            )}
            <Icon
              size={18}
              className={selected ? 'text-indigo-600' : 'text-slate-400'}
            />
            <span className={cn('text-sm font-semibold mt-1', selected ? 'text-slate-900' : 'text-slate-700')}>
              {opt.label}
            </span>
            <span className="text-[11px] leading-tight text-slate-500">{opt.description}</span>
          </button>
        );
      })}
    </div>
  );
}

export default AccountTypeSelector;
