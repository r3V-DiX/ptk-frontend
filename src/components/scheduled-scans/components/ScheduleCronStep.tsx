'use client';

import React from 'react';
import { Clock, Sun, Calendar, Briefcase, Settings, RotateCw } from 'lucide-react';
import CronPreview from '../CronPreview';

const PRESETS: {
  key: string; label: string; sub: string; cron: string; icon: React.ElementType;
}[] = [
  { key: 'hourly',         label: 'Every hour',     sub: 'Continuous monitoring',   cron: '0 * * * *',  icon: RotateCw },
  { key: 'daily_9am',      label: 'Daily at 9 AM',  sub: 'Morning digest',          cron: '0 9 * * *',  icon: Sun },
  { key: 'daily_midnight', label: 'Daily midnight', sub: 'Off-hours scan',          cron: '0 0 * * *',  icon: Clock },
  { key: 'weekly_monday',  label: 'Monday 9 AM',    sub: 'Start of week',           cron: '0 9 * * 1',  icon: Calendar },
  { key: 'weekly_friday',  label: 'Friday 9 AM',    sub: 'End of week',             cron: '0 9 * * 5',  icon: Calendar },
  { key: 'monthly_1st',    label: '1st of month',   sub: 'Monthly sweep',           cron: '0 9 1 * *',  icon: Calendar },
  { key: 'custom',         label: 'Custom cron',    sub: 'Advanced scheduling',     cron: '',            icon: Settings },
];

export { PRESETS };

interface Props {
  selectedPreset: string;
  setPreset: (v: string) => void;
  customCron: string;
  setCustomCron: (v: string) => void;
  activeCron: string;
}

export default function ScheduleCronStep({ selectedPreset, setPreset, customCron, setCustomCron, activeCron }: Props) {
  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* Left — presets */}
      <div style={{
        flex: 1, padding: '28px 32px', overflowY: 'auto',
        borderRight: '1px solid var(--border-default)',
      }}>
        <h2 style={{
          fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600,
          color: 'var(--text-primary)', marginBottom: 6,
        }}>
          When should it run?
        </h2>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)',
          lineHeight: 1.6, marginBottom: 24,
        }}>
          Choose a preset or define a custom cron expression.
        </p>

        {/* Preset grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
          {PRESETS.map(p => {
            const on = selectedPreset === p.key;
            const Icon = p.icon;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 14px', borderRadius: 'var(--radius-md)', textAlign: 'left',
                  border: `1.5px solid ${on ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                  backgroundColor: on ? 'var(--accent-subtle)' : 'var(--bg-card)',
                  cursor: 'pointer', transition: 'all var(--transition-fast)',
                  outline: 'none',
                }}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backgroundColor: on ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                  transition: 'all var(--transition-fast)',
                }}>
                  <Icon size={14} color={on ? 'var(--text-inverse)' : 'var(--text-muted)'} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
                    color: on ? 'var(--accent-primary)' : 'var(--text-primary)',
                    margin: '0 0 2px 0',
                  }}>
                    {p.label}
                  </p>
                  <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11,
                    color: 'var(--text-muted)', margin: 0,
                  }}>
                    {p.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom cron input */}
        {selectedPreset === 'custom' && (
          <div>
            <label style={{
              fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
              color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
            }}>
              Cron expression
              <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>
                min hour dom month dow
              </span>
            </label>
            <input
              type="text"
              value={customCron}
              onChange={e => setCustomCron(e.target.value)}
              placeholder="0 9 * * 1"
              autoFocus
              style={{
                width: '100%', padding: '10px 14px', boxSizing: 'border-box',
                fontFamily: 'var(--font-mono)', fontSize: 14,
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-input)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)', outline: 'none',
                transition: 'border-color var(--transition-fast)',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--border-focus)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
            />
          </div>
        )}
      </div>

      {/* Right — preview */}
      <div style={{
        width: 280, flexShrink: 0, padding: '28px 20px', overflowY: 'auto',
        backgroundColor: 'var(--bg-card)',
      }}>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
          textTransform: 'uppercase', letterSpacing: '0.06em',
          color: 'var(--text-muted)', marginBottom: 12,
        }}>
          Preview
        </p>

        <CronPreview value={activeCron} />

        {activeCron && (
          <div style={{
            marginTop: 16, padding: '10px 12px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)',
          }}>
            <p style={{
              fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
              marginBottom: 4,
            }}>
              Expression
            </p>
            <p style={{
              fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 600,
              color: 'var(--text-primary)', margin: 0,
            }}>
              {activeCron}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
