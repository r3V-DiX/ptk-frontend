'use client';
import React from 'react';
import {
  ToolOptionField, SelectField, ToggleField, NumberField,
} from '@/lib/config/tools';
import { cn } from '@/lib/cn';

export const MONO: React.CSSProperties = {
  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
};

// ─── Pill ─────────────────────────────────────────────────────────────────────
export function Pill({ on, children }: { on?: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-medium tracking-wide uppercase transition-colors',
        on
          ? 'bg-primary/10 text-primary border border-primary/30'
          : 'bg-surface-2 text-text-muted border border-border'
      )}
    >
      {children}
    </span>
  );
}

// ─── GlowToggle ───────────────────────────────────────────────────────────────
export function GlowToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        value ? 'bg-primary' : 'bg-surface-3 border-border'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out',
          value ? 'translate-x-4' : 'translate-x-0'
        )}
      />
    </button>
  );
}

// ─── Field renderers ──────────────────────────────────────────────────────────
function SelectFieldView({ field, value, onChange }: {
  field: SelectField; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">{field.label}</p>
      <div className="flex flex-col gap-1.5">
        {field.choices.map(c => {
          const on = value === c.value;
          return (
            <div
              key={c.value}
              onClick={() => onChange(c.value)}
              className={cn(
                'flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-150',
                on
                  ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20'
                  : 'border-border bg-card hover:border-[var(--border-strong)] hover:bg-surface-2'
              )}
            >
              <div
                className={cn(
                  'size-4 rounded-full mt-0.5 shrink-0 border flex items-center justify-center transition-colors',
                  on ? 'border-primary bg-primary text-text-inverse' : 'border-[var(--border-strong)] bg-surface-2'
                )}
              >
                {on && <div className="size-1.5 rounded-full bg-current" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className={cn('text-xs font-semibold mb-0.5', on ? 'text-primary' : 'text-text-primary')}>{c.label}</p>
                <p className="text-[11px] text-text-muted leading-relaxed">{c.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ToggleFieldView({ field, value, onChange }: {
  field: ToggleField; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border bg-surface-1 hover:bg-surface-2 transition-colors">
      <div>
        <p className="text-xs font-semibold text-text-primary mb-0.5">{field.label}</p>
        <p className="text-[11px] text-text-muted">{field.desc}</p>
      </div>
      <GlowToggle value={value} onChange={onChange} />
    </div>
  );
}

function NumberFieldView({ field, value, onChange }: {
  field: NumberField; value: number; onChange: (v: number) => void;
}) {
  return (
    <div className="p-3.5 rounded-lg border border-border bg-surface-1">
      <div className="flex justify-between items-baseline mb-1">
        <p className="text-xs font-semibold text-text-primary">{field.label}</p>
        <span className="text-base font-mono font-bold text-primary">{value}</span>
      </div>
      <p className="text-[11px] text-text-muted mb-3">{field.desc}</p>
      <input
        type="range"
        min={field.min}
        max={field.max}
        value={value}
        onChange={e => onChange(parseInt(e.target.value, 10))}
        className="w-full accent-primary cursor-pointer"
      />
      <div className="flex justify-between text-[10px] font-mono text-text-muted mt-1.5">
        <span>{field.min}</span>
        <span>{field.max}</span>
      </div>
    </div>
  );
}

export function FieldView({ field, value, onChange }: {
  field: ToolOptionField; value: any; onChange: (k: string, v: any) => void;
}) {
  if (field.type === 'select') return <SelectFieldView field={field as SelectField} value={value} onChange={v => onChange(field.key, v)} />;
  if (field.type === 'toggle') return <ToggleFieldView field={field as ToggleField} value={value} onChange={v => onChange(field.key, v)} />;
  if (field.type === 'number') return <NumberFieldView field={field as NumberField} value={value} onChange={v => onChange(field.key, v)} />;
  return null;
}

// ─── Error extractor ──────────────────────────────────────────────────────────
export function extractError(e: unknown): string {
  const x = e as { error?: { detail?: unknown }; message?: string };
  if (x?.error?.detail) {
    const d = x.error.detail;
    return Array.isArray(d) ? (d as Array<{ msg?: string }>).map(m => m.msg).join(', ') : String(d);
  }
  return x?.message ?? (e instanceof Error ? e.message : 'Something went wrong');
}