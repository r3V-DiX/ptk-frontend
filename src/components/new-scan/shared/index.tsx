'use client';
import React from 'react';
import {
  ToolOptionField, SelectField, ToggleField, NumberField,
} from '@/lib/config/tools';

export const MONO: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
};

// ─── Pill ─────────────────────────────────────────────────────────────────────
export function Pill({ on, children }: { on?: boolean; children: React.ReactNode }) {
  return (
    <span style={{
      ...MONO, fontSize: 9, padding: '2px 6px', borderRadius: 2,
      border: `1px solid ${on ? 'var(--accent-border)' : 'var(--border-default)'}`,
      backgroundColor: on ? 'var(--accent-dim)' : 'transparent',
      color: on ? 'var(--accent)' : 'var(--text-faint)',
      textTransform: 'uppercase', letterSpacing: '0.1em',
    }}>{children}</span>
  );
}

// ─── GlowToggle ───────────────────────────────────────────────────────────────
export function GlowToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!value)} style={{
      position: 'relative', width: 44, height: 24, borderRadius: 12, flexShrink: 0,
      background: value ? 'var(--accent-dim)' : 'var(--bg-base)',
      border: `1.5px solid ${value ? 'var(--accent-border)' : 'var(--border-strong)'}`,
      cursor: 'pointer', transition: 'all .25s',
      boxShadow: value ? '0 0 12px var(--accent-glow)' : 'none',
    }}>
      <span style={{
        position: 'absolute', top: 3,
        left: value ? 'calc(100% - 19px)' : 3,
        width: 14, height: 14, borderRadius: '50%',
        background: value ? 'var(--accent)' : 'var(--border-strong)',
        transition: 'left .25s',
        boxShadow: value ? '0 0 8px var(--accent)' : 'none',
      }} />
    </button>
  );
}

// ─── Field renderers ──────────────────────────────────────────────────────────
function SelectFieldView({ field, value, onChange }: {
  field: SelectField; value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <p style={{ ...MONO, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--text-faint)', marginBottom: 8 }}>{field.label}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {field.choices.map(c => {
          const on = value === c.value;
          return (
            <div key={c.value} onClick={() => onChange(c.value)} style={{
              display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', borderRadius: 4,
              border: `1px solid ${on ? 'var(--accent-border)' : 'var(--border-default)'}`,
              backgroundColor: on ? 'var(--accent-dim)' : 'var(--bg-hover)',
              cursor: 'pointer', transition: 'all .15s',
            }}>
              <div style={{
                width: 14, height: 14, borderRadius: '50%', flexShrink: 0, marginTop: 2,
                border: `1.5px solid ${on ? 'var(--accent)' : 'var(--border-strong)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {on && <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--accent)' }} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ ...MONO, fontSize: 11, fontWeight: 700, color: on ? 'var(--accent)' : 'var(--text-secondary)', marginBottom: 2 }}>{c.label}</p>
                <p style={{ ...MONO, fontSize: 10, color: 'var(--text-faint)', lineHeight: 1.4 }}>{c.desc}</p>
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
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
      padding: '10px 14px', borderRadius: 4,
      border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)',
    }}>
      <div>
        <p style={{ ...MONO, fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 2 }}>{field.label}</p>
        <p style={{ ...MONO, fontSize: 10, color: 'var(--text-faint)' }}>{field.desc}</p>
      </div>
      <GlowToggle value={value} onChange={onChange} />
    </div>
  );
}

function NumberFieldView({ field, value, onChange }: {
  field: NumberField; value: number; onChange: (v: number) => void;
}) {
  return (
    <div style={{ padding: '10px 14px', borderRadius: 4, border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-hover)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
        <p style={{ ...MONO, fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>{field.label}</p>
        <span style={{ ...MONO, fontSize: 20, fontWeight: 900, color: 'var(--accent)' }}>{value}</span>
      </div>
      <p style={{ ...MONO, fontSize: 10, color: 'var(--text-faint)', marginBottom: 10 }}>{field.desc}</p>
      <input type="range" min={field.min} max={field.max} value={value}
        onChange={e => onChange(parseInt(e.target.value, 10))}
        style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', ...MONO, fontSize: 9, color: 'var(--text-faint)', marginTop: 4 }}>
        <span>{field.min}</span><span>{field.max}</span>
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