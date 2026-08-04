'use client';

import { ChevronDown } from 'lucide-react';

export function FSelect({ value, onChange, opts, label, minWidth = 130 }: {
  value: string;
  onChange: (v: string) => void;
  opts: string[];
  label: string;
  minWidth?: number;
}) {
  return (
    <div style={{ position: 'relative' }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="admin-select"
        style={{ minWidth }}
      >
        {opts.map(o => (
          <option key={o} value={o}>
            {o === 'ALL' ? label : o.charAt(0).toUpperCase() + o.slice(1)}
          </option>
        ))}
      </select>
      <ChevronDown
        size={12}
        style={{
          position: 'absolute', right: 10, top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--admin-text-faint)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
