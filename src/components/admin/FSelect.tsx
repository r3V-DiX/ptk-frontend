'use client';

import { CaretDown } from '@phosphor-icons/react';

export function FSelect({ value, onChange, opts, label, minWidth = 130 }: {
  value: string;
  onChange: (v: string) => void;
  opts: string[];
  label: string;
  minWidth?: number;
}) {
  return (
    <div className="relative inline-flex items-center">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="cursor-pointer appearance-none rounded-md border border-border bg-surface-1 py-1.5 pl-3 pr-8 text-xs text-text-primary outline-none transition-colors hover:border-[var(--border-strong)] focus:border-primary"
        style={{ minWidth }}
      >
        {opts.map(o => (
          <option key={o} value={o}>
            {!o || o === 'ALL' ? label : o.charAt(0).toUpperCase() + o.slice(1).toLowerCase()}
          </option>
        ))}
      </select>
      <CaretDown
        size={12}
        weight="bold"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted"
      />
    </div>
  );
}
