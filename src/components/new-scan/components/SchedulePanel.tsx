// src/components/new-scan/components/SchedulePanel.tsx

'use client';
import React from 'react';
import { MONO } from '../shared';
import CronPreview from '@/components/scheduled-scans/CronPreview';

// ─── Presets ──────────────────────────────────────────────────────────────────
export const PRESETS = [
  { key: 'hourly',         label: 'Every hour',     sub: 'Continuous monitoring',  cron: '0 * * * *', freq: 'HIGH'   },
  { key: 'daily_9am',      label: 'Daily at 9 AM',  sub: 'Morning digest',         cron: '0 9 * * *', freq: 'DAILY'  },
  { key: 'daily_midnight', label: 'Daily midnight', sub: 'Off-hours scan',         cron: '0 0 * * *', freq: 'DAILY'  },
  { key: 'weekly_monday',  label: 'Mon 9 AM',       sub: 'Start of week',          cron: '0 9 * * 1', freq: 'WEEKLY' },
  { key: 'weekly_friday',  label: 'Fri 9 AM',       sub: 'End of week',            cron: '0 9 * * 5', freq: 'WEEKLY' },
  { key: 'monthly_1st',    label: '1st of month',   sub: 'Monthly sweep',          cron: '0 9 1 * *', freq: 'MONTHLY'},
  { key: 'custom',         label: 'Custom cron',    sub: 'Advanced scheduling',    cron: '',           freq: 'CUSTOM' },
];

const FREQ_COLOR: Record<string, string> = {
  HIGH:    'var(--danger)',
  DAILY:   'var(--accent)',
  WEEKLY:  'var(--info)',
  MONTHLY: 'var(--warn)',
  CUSTOM:  'var(--text-muted)',
};

const FREQ_DIM: Record<string, string> = {
  HIGH:    'var(--danger-dim)',
  DAILY:   'var(--accent-dim)',
  WEEKLY:  'rgba(91,156,246,0.10)',
  MONTHLY: 'rgba(232,159,0,0.10)',
  CUSTOM:  'var(--bg-hover)',
};

// Frequency dot indicator
function FreqDots({ freq }: { freq: string }) {
  const counts: Record<string, number> = { HIGH: 4, DAILY: 3, WEEKLY: 2, MONTHLY: 1, CUSTOM: 0 };
  const n = counts[freq] ?? 0;
  const color = FREQ_COLOR[freq];
  return (
    <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
      {[0, 1, 2, 3].map(i => (
        <div key={i} style={{
          width: 5, height: 5, borderRadius: '50%',
          backgroundColor: i < n ? color : 'var(--border-strong)',
          transition: 'background-color .15s',
        }} />
      ))}
    </div>
  );
}

export function getActiveCron(preset: string, customCron: string): string {
  if (preset === 'custom') return customCron;
  return PRESETS.find(p => p.key === preset)?.cron ?? '';
}

// ─── Preset card ─────────────────────────────────────────────────────────────
function PresetCard({
  preset, selected, onSelect,
}: {
  preset: typeof PRESETS[number];
  selected: boolean;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = React.useState(false);
  const isCustom = preset.key === 'custom';
  const color = FREQ_COLOR[preset.freq];
  const dimBg = FREQ_DIM[preset.freq];

  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', flexDirection: 'column',
        padding: '12px 14px', borderRadius: 2,
        textAlign: 'left', cursor: 'pointer', outline: 'none',
        border: `1px solid ${selected ? color + '66' : hovered ? 'var(--border-strong)' : 'var(--border-default)'}`,
        backgroundColor: selected ? dimBg : hovered ? 'var(--bg-hover)' : 'var(--bg-card)',
        transition: 'all .12s',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Selected left accent */}
      {selected && (
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: 2,
          backgroundColor: color,
        }} />
      )}

      {/* Top row: label + freq tag */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
        <span style={{
          ...MONO, fontSize: 11, fontWeight: 700,
          color: selected ? color : hovered ? 'var(--text-primary)' : 'var(--text-secondary)',
          transition: 'color .12s',
        }}>
          {preset.label}
        </span>
        <span style={{
          ...MONO, fontSize: 8, fontWeight: 700, letterSpacing: '0.12em',
          padding: '1px 5px', borderRadius: 2,
          border: `1px solid ${selected ? color + '55' : 'var(--border-subtle)'}`,
          backgroundColor: selected ? color + '15' : 'transparent',
          color: selected ? color : 'var(--text-ghost)',
          transition: 'all .12s',
        }}>
          {preset.freq}
        </span>
      </div>

      {/* Sub label */}
      <p style={{
        ...MONO, fontSize: 9,
        color: selected ? 'var(--text-muted)' : 'var(--text-ghost)',
        marginBottom: 8, lineHeight: 1,
        transition: 'color .12s',
      }}>
        {preset.sub}
      </p>

      {/* Bottom row: cron expression + frequency dots */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {!isCustom ? (
          <span style={{
            ...MONO, fontSize: 9, letterSpacing: '0.06em',
            color: selected ? color : 'var(--text-ghost)',
            transition: 'color .12s',
          }}>
            {preset.cron}
          </span>
        ) : (
          <span style={{ ...MONO, fontSize: 9, color: 'var(--text-ghost)' }}>
            define expression →
          </span>
        )}
        <FreqDots freq={preset.freq} />
      </div>
    </button>
  );
}

// ─── SchedulePanel ────────────────────────────────────────────────────────────
export function SchedulePanel({
  selectedPreset, setPreset, customCron, setCustomCron,
}: {
  selectedPreset: string;
  setPreset: (v: string) => void;
  customCron: string;
  setCustomCron: (v: string) => void;
}) {
  const activeCron = getActiveCron(selectedPreset, customCron);
  const activePreset = PRESETS.find(p => p.key === selectedPreset);
  const accentColor = activePreset ? FREQ_COLOR[activePreset.freq] : 'var(--accent)';

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

      {/* ── Left — presets ── */}
      <div style={{
        flex: 1, padding: '24px 28px', overflowY: 'auto',
        borderRight: '1px solid var(--border-default)',
      }}>
        {/* Header */}
        <div style={{ marginBottom: 20 }}>
          <p style={{
            ...MONO, fontSize: 9, color: 'var(--text-ghost)',
            textTransform: 'uppercase', letterSpacing: '0.18em', marginBottom: 6,
          }}>
            Step 02 · Schedule
          </p>
          <h2 style={{ ...MONO, fontSize: 22, fontWeight: 900, color: 'var(--text-primary)', lineHeight: 1.2, marginBottom: 5 }}>
            When should it <span style={{ color: 'var(--accent)' }}>run?</span>
          </h2>
          <p style={{ ...MONO, fontSize: 11, color: 'var(--text-faint)', lineHeight: 1.7 }}>
            Choose a frequency preset or write a custom cron expression.
          </p>
        </div>

        {/* Preset grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 7,
          marginBottom: 16,
        }}>
          {PRESETS.map(p => (
            <PresetCard
              key={p.key}
              preset={p}
              selected={selectedPreset === p.key}
              onSelect={() => setPreset(p.key)}
            />
          ))}
        </div>

        {/* Custom cron input — only when custom selected */}
        {selectedPreset === 'custom' && (
          <div style={{
            padding: '16px 18px', borderRadius: 2,
            border: '1px solid var(--border-strong)',
            backgroundColor: 'var(--bg-card)',
            marginTop: 4,
          }}>
            <p style={{
              ...MONO, fontSize: 9, textTransform: 'uppercase',
              letterSpacing: '0.14em', color: 'var(--text-faint)', marginBottom: 8,
            }}>
              Cron expression — min · hour · dom · month · dow
            </p>
            <input
              type="text"
              aria-label="Cron expression — min · hour · dom · month · dow"
              value={customCron}
              onChange={e => setCustomCron(e.target.value)}
              placeholder="0 9 * * 1-5"
              autoFocus
              style={{
                width: '100%',
                padding: '10px 14px',
                ...MONO, fontSize: 16, letterSpacing: '0.1em',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-hover)',
                border: '1px solid var(--border-strong)',
                borderRadius: 2, outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color .15s',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-border)')}
              onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-strong)')}
            />
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {[
                { label: '*/15 * * * *', hint: 'Every 15min' },
                { label: '0 */6 * * *', hint: 'Every 6h' },
                { label: '0 9 * * 1-5', hint: 'Weekdays 9AM' },
              ].map(eg => (
                <button
                  key={eg.label}
                  type="button"
                  onClick={() => setCustomCron(eg.label)}
                  style={{
                    ...MONO, fontSize: 9,
                    padding: '3px 8px', borderRadius: 2,
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-ghost)',
                    cursor: 'pointer', transition: 'all .12s',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.color = 'var(--accent)';
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.color = 'var(--text-ghost)';
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
                  }}
                >
                  {eg.hint}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Right — cron preview ── */}
      <div style={{
        width: 256, flexShrink: 0,
        backgroundColor: 'var(--bg-card)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Preview header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-default)',
          flexShrink: 0,
        }}>
          <p style={{
            ...MONO, fontSize: 9, textTransform: 'uppercase',
            letterSpacing: '0.14em', color: 'var(--text-ghost)', marginBottom: 6,
          }}>
            Upcoming runs
          </p>
          {/* Active expression badge */}
          {activeCron ? (
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '4px 10px', borderRadius: 2,
              border: `1px solid ${accentColor}55`,
              backgroundColor: accentColor + '12',
            }}>
              <div style={{
                width: 5, height: 5, borderRadius: '50%',
                backgroundColor: accentColor,
              }} />
              <span style={{ ...MONO, fontSize: 12, fontWeight: 900, color: accentColor, letterSpacing: '0.08em' }}>
                {activeCron}
              </span>
            </div>
          ) : (
            <span style={{ ...MONO, fontSize: 10, color: 'var(--text-ghost)' }}>
              Select a schedule
            </span>
          )}
        </div>

        {/* CronPreview component */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 20px' }}>
          {activeCron ? (
            <CronPreview value={activeCron} />
          ) : (
            <div style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              height: '100%', gap: 10, opacity: 0.4,
            }}>
              {/* Clock icon */}
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="16" r="12" stroke="var(--text-faint)" strokeWidth="1.5" />
                <path d="M16 10v6l4 3" stroke="var(--text-faint)" strokeWidth="1.5"
                  strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ ...MONO, fontSize: 10, color: 'var(--text-faint)', textAlign: 'center' }}>
                Choose a preset<br />to see upcoming runs
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}