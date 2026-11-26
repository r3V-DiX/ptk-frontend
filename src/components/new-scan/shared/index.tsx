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
      className={cn('ptk-glow-toggle', value && 'on')}
      style={{
        width: '38px',
        height: '22px',
        borderRadius: '99px',
        border: '0',
        padding: '2px',
        cursor: 'pointer',
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        background: value ? 'var(--brand, #4f46e5)' : 'var(--line, #cbd5e1)',
        boxShadow: value ? '0 0 10px rgba(79, 70, 229, 0.4)' : 'none',
        transition: 'background 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s',
        flexShrink: 0,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '18px',
          height: '18px',
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)',
          transform: value ? 'translateX(16px)' : 'translateX(0px)',
          transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          pointerEvents: 'none',
          display: 'block',
        }}
      />
    </button>
  );
}

// ─── Field renderers ──────────────────────────────────────────────────────────
function SelectFieldView({ field, value, onChange }: {
  field: SelectField; value: string; onChange: (v: string) => void;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <p style={{ margin: '0 0 2px', fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--mute)' }}>
        {field.label}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {field.choices.map((c) => {
          const on = value === c.value;
          return (
            <div
              key={c.value}
              onClick={() => onChange(c.value)}
              className={cn('cprof-opt-card', on && 'on')}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1.5px solid',
                borderColor: on ? 'var(--brand, #4f46e5)' : 'var(--line)',
                background: on ? 'color-mix(in srgb, var(--brand, #4f46e5) 8%, var(--surface))' : 'var(--surface)',
                boxShadow: on ? '0 4px 12px -2px rgba(79, 70, 229, 0.14)' : 'none',
                outline: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                userSelect: 'none',
              }}
            >
              {/* Radio indicator */}
              <div
                className="cprof-radio"
                style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  border: '1.5px solid',
                  borderColor: on ? 'var(--brand, #4f46e5)' : 'var(--line)',
                  background: on ? 'var(--brand, #4f46e5)' : 'var(--surface)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  marginTop: '2px',
                  boxShadow: on ? '0 0 8px color-mix(in srgb, var(--brand, #4f46e5) 60%, transparent)' : 'none',
                  transition: 'all 0.2s',
                }}
              >
                {on && (
                  <span
                    style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: '#ffffff',
                    }}
                  />
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: on ? 'var(--brand, #4f46e5)' : 'var(--text)',
                    transition: 'color 0.2s',
                  }}
                >
                  {c.label}
                </p>
                <p style={{ margin: '3px 0 0', fontSize: '11px', color: 'var(--mute)', lineHeight: '1.4' }}>
                  {c.desc}
                </p>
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
    <div
      onClick={() => onChange(!value)}
      className="cprof-opt-card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        padding: '12px 14px',
        borderRadius: '12px',
        border: '1.5px solid',
        borderColor: value ? 'color-mix(in srgb, var(--brand, #4f46e5) 45%, var(--line))' : 'var(--line)',
        background: value ? 'color-mix(in srgb, var(--brand, #4f46e5) 6%, var(--surface))' : 'var(--surface)',
        cursor: 'pointer',
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        userSelect: 'none',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: '12.5px', fontWeight: 600, color: 'var(--text)' }}>
          {field.label}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--mute)', lineHeight: '1.4' }}>
          {field.desc}
        </p>
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        <GlowToggle value={value} onChange={onChange} />
      </div>
    </div>
  );
}

function NumberFieldView({ field, value, onChange }: {
  field: NumberField; value: number; onChange: (v: number) => void;
}) {
  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: '12px',
        border: '1.5px solid var(--line)',
        background: 'var(--surface)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '4px' }}>
        <p style={{ margin: 0, fontSize: '12.5px', fontWeight: 600, color: 'var(--text)' }}>
          {field.label}
        </p>
        <span style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand, #4f46e5)' }}>
          {value}
        </span>
      </div>
      <p style={{ margin: '0 0 10px', fontSize: '11px', color: 'var(--mute)' }}>{field.desc}</p>
      <input
        type="range"
        min={field.min}
        max={field.max}
        value={value}
        onChange={e => onChange(parseInt(e.target.value, 10))}
        style={{
          width: '100%',
          accentColor: 'var(--brand, #4f46e5)',
          cursor: 'pointer',
        }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--mute)', fontFamily: 'monospace', marginTop: '4px' }}>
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
