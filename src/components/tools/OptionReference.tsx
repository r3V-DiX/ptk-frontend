'use client';

import React from 'react';
import { CheckCircle } from '@phosphor-icons/react';
import type { ToolDefinition, SelectField, ToggleField, NumberField } from '@/lib/config/tools';

export default function OptionReference({ tool }: { tool: ToolDefinition }) {
  if (tool.fields.length === 0) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '16px 20px', borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
      }}>
        <CheckCircle size={16} color="var(--accent-primary)" />
        <div>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
            color: 'var(--text-primary)', margin: '0 0 2px 0',
          }}>
            No configuration needed
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 12,
            color: 'var(--text-muted)', margin: 0,
          }}>
            {tool.label} runs with optimised built-in defaults.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {tool.fields.map((field, idx) => {
        const isLast = idx === tool.fields.length - 1;
        const baseRow: React.CSSProperties = {
          padding: '12px 20px',
          borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
        };

        if (field.type === 'select') {
          const f = field as SelectField;
          return (
            <div key={f.key} style={baseRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                  color: 'var(--text-primary)',
                }}>
                  {f.key}
                </span>
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
                  padding: '1px 6px', borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                  color: 'var(--text-muted)',
                }}>
                  select
                </span>
                <span style={{ flex: 1 }} />
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                }}>
                  default: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{f.default}</span>
                </span>
              </div>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 12,
                color: 'var(--text-muted)', margin: '0 0 8px 0',
              }}>
                {f.label}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {f.choices.map(choice => (
                  <span key={choice.value} style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
                    padding: '3px 8px', borderRadius: 'var(--radius-sm)',
                    backgroundColor: choice.value === f.default ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                    border: `1px solid ${choice.value === f.default ? 'var(--accent-border)' : 'var(--border-default)'}`,
                    color: choice.value === f.default ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}>
                    {choice.label}
                    {choice.time && <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>{choice.time}</span>}
                  </span>
                ))}
              </div>
            </div>
          );
        }

        if (field.type === 'toggle') {
          const f = field as ToggleField;
          return (
            <div key={f.key} style={{ ...baseRow, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}>
                    {f.key}
                  </span>
                  <span style={{
                    fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
                    padding: '1px 6px', borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                    color: 'var(--text-muted)',
                  }}>
                    toggle
                  </span>
                </div>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 12,
                  color: 'var(--text-muted)', margin: 0,
                }}>
                  {f.desc}
                </p>
              </div>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 12,
                color: 'var(--accent-primary)',
              }}>
                {f.default ? 'on' : 'off'}
              </span>
            </div>
          );
        }

        if (field.type === 'number') {
          const f = field as NumberField;
          return (
            <div key={f.key} style={baseRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                  color: 'var(--text-primary)',
                }}>
                  {f.key}
                </span>
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
                  padding: '1px 6px', borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                  color: 'var(--text-muted)',
                }}>
                  number
                </span>
                <span style={{ flex: 1 }} />
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                }}>
                  range: {f.min}–{f.max} &middot; default: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{f.default}</span>
                </span>
              </div>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 12,
                color: 'var(--text-muted)', margin: 0,
              }}>
                {f.desc}
              </p>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}
