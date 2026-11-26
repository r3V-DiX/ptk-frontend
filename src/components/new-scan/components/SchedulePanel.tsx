// Path: src/components/new-scan/components/SchedulePanel.tsx
// Authoritative Pentoolkit V2 Schedule Step matching Target Scope & Review & Launch Design System

'use client';

import React from 'react';
import CronPreview from '@/components/scheduled-scans/CronPreview';
import { Clock, Calendar, Tag, EnvelopeSimple } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import '../target-scope.css';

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

function FreqDots({ freq }: { freq: string }) {
  const counts: Record<string, number> = { HIGH: 4, DAILY: 3, WEEKLY: 2, MONTHLY: 1, CUSTOM: 0 };
  const n = counts[freq] ?? 0;
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: i < n ? 'var(--brand)' : 'var(--line)',
            transition: 'background .2s',
          }}
        />
      ))}
    </div>
  );
}

export function getActiveCron(preset: string, customCron: string): string {
  if (preset === 'custom') return customCron;
  return PRESETS.find((p) => p.key === preset)?.cron ?? '';
}

// ─── SchedulePanel ────────────────────────────────────────────────────────────
export function SchedulePanel({
  selectedPreset,
  setPreset,
  customCron,
  setCustomCron,
  scheduleLabel,
  setScheduleLabel,
  recipientEmails,
  setRecipientEmails,
  notifyOnComplete = true,
  setNotifyOnComplete,
  notifyOnFailure = true,
  setNotifyOnFailure,
}: {
  selectedPreset: string;
  setPreset: (v: string) => void;
  customCron: string;
  setCustomCron: (v: string) => void;
  scheduleLabel?: string;
  setScheduleLabel?: (v: string) => void;
  recipientEmails?: string;
  setRecipientEmails?: (v: string) => void;
  notifyOnComplete?: boolean;
  setNotifyOnComplete?: (v: boolean) => void;
  notifyOnFailure?: boolean;
  setNotifyOnFailure?: (v: boolean) => void;
}) {
  const activeCron = getActiveCron(selectedPreset, customCron);
  const activePresetObj = PRESETS.find((p) => p.key === selectedPreset);

  return (
    <div className="ptk-target-scope">
      <div className="cols-host">
      <div className="cols sched-step-cols">
        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* LEFT COLUMN: Recurrence Presets & Configuration                      */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <section className="card rv" id="L">
          <div className="ch">
            <div className="ttl">
              <span className="gi">
                <Calendar size={18} weight="bold" />
              </span>
              <div>
                <h2>Recurrence schedule</h2>
                <p>When and how often should this automated scan run?</p>
              </div>
            </div>
            <span className="rp" data-s={activeCron ? 'ready' : 'error'}>
              <i />
              <span>{activeCron ? 'Schedule configured' : 'Select frequency'}</span>
            </span>
          </div>

          <div className="pbody">
            {/* Schedule Name / Label (Title) */}
            {setScheduleLabel && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--s2)',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <label
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--text)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Tag size={14} style={{ color: 'var(--brand)' }} weight="bold" />
                    <span>Schedule Title / Name</span>
                  </label>
                  <span style={{ fontSize: '11px', color: 'var(--mute)' }}>Identifier for this recurring scan</span>
                </div>
                <input
                  type="text"
                  value={scheduleLabel || ''}
                  onChange={(e) => setScheduleLabel(e.target.value)}
                  placeholder="e.g. Weekly Production Audit, Perimeter Scan..."
                  style={{
                    width: '100%',
                    height: '36px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    color: 'var(--text)',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
              </div>
            )}

            {/* Presets Grid Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '.04em',
                  textTransform: 'uppercase',
                  color: 'var(--mute)',
                }}
              >
                Frequency Presets
              </span>
              <span className="ty">7 Options</span>
            </div>

            {/* Presets Grid */}
            <div className="g2">
              {PRESETS.map((p) => {
                const isSelected = selectedPreset === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPreset(p.key)}
                    className="cell col"
                    style={{
                      cursor: 'pointer',
                      textAlign: 'left',
                      borderColor: isSelected ? 'var(--brand)' : undefined,
                      background: isSelected ? 'color-mix(in srgb, var(--brand) 7%, var(--surface))' : undefined,
                      boxShadow: isSelected ? '0 0 0 1px var(--brand)' : undefined,
                      position: 'relative',
                      padding: '12px 14px',
                      width: '100%',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <b style={{ color: isSelected ? 'var(--brand)' : 'var(--text)', fontSize: '13px' }}>
                        {p.label}
                      </b>
                      <span
                        className="mono"
                        style={{
                          fontSize: '9.5px',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '6px',
                          background: isSelected ? 'var(--soft)' : 'var(--s2)',
                          color: isSelected ? 'var(--brand)' : 'var(--mute)',
                          border: '1px solid var(--line)',
                        }}
                      >
                        {p.freq}
                      </span>
                    </div>
                    <span style={{ fontSize: '11.5px', color: 'var(--mute)' }}>{p.sub}</span>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', marginTop: '6px' }}>
                      <span className="mono" style={{ fontSize: '11px', color: isSelected ? 'var(--brand)' : 'var(--faint)' }}>
                        {p.cron || 'define cron →'}
                      </span>
                      <FreqDots freq={p.freq} />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Cron Input */}
            {selectedPreset === 'custom' && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--s2)',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text)' }}>
                    Cron Expression
                  </label>
                  <span className="mono" style={{ fontSize: '11px', color: 'var(--mute)' }}>
                    min · hour · dom · month · dow
                  </span>
                </div>
                <input
                  type="text"
                  aria-label="Cron expression"
                  value={customCron}
                  onChange={(e) => setCustomCron(e.target.value)}
                  placeholder="0 9 * * 1-5"
                  autoFocus
                  className="mono"
                  style={{
                    width: '100%',
                    height: '36px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    background: 'var(--surface)',
                    border: '1px solid var(--brand)',
                    color: 'var(--text)',
                    fontSize: '13.5px',
                    outline: 'none',
                  }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
                  <span style={{ fontSize: '11px', color: 'var(--mute)' }}>Templates:</span>
                  {[
                    { label: '*/15 * * * *', hint: 'Every 15m' },
                    { label: '0 */6 * * *', hint: 'Every 6h' },
                    { label: '0 9 * * 1-5', hint: 'Weekdays 9 AM' },
                  ].map((eg) => (
                    <button
                      key={eg.label}
                      type="button"
                      onClick={() => setCustomCron(eg.label)}
                      className="mono"
                      style={{
                        padding: '2px 8px',
                        borderRadius: '6px',
                        border: '1px solid var(--line)',
                        background: 'var(--surface)',
                        fontSize: '11px',
                        color: 'var(--mute)',
                        cursor: 'pointer',
                      }}
                    >
                      {eg.hint} ({eg.label})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Notifications & Report Delivery */}
            {setRecipientEmails && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--s2)',
                  border: '1px solid var(--line)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <label
                    style={{
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--text)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <EnvelopeSimple size={14} style={{ color: 'var(--brand)' }} weight="bold" />
                    <span>Report Delivery Recipients</span>
                  </label>
                  <span style={{ fontSize: '11px', color: 'var(--mute)' }}>Delivered upon scan completion</span>
                </div>
                <input
                  type="text"
                  value={recipientEmails || ''}
                  onChange={(e) => setRecipientEmails(e.target.value)}
                  placeholder="e.g. security-team@company.com, ciso@company.com"
                  className="mono"
                  style={{
                    width: '100%',
                    height: '36px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    background: 'var(--surface)',
                    border: '1px solid var(--line)',
                    color: 'var(--text)',
                    fontSize: '13px',
                    outline: 'none',
                  }}
                />
                {(setNotifyOnComplete || setNotifyOnFailure) && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '18px',
                      paddingTop: '6px',
                      borderTop: '1px solid var(--line2)',
                    }}
                  >
                    {setNotifyOnComplete && (
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12px',
                          color: 'var(--mute)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={notifyOnComplete}
                          onChange={(e) => setNotifyOnComplete(e.target.checked)}
                          style={{ accentColor: 'var(--brand)', cursor: 'pointer' }}
                        />
                        <span>Email on completion</span>
                      </label>
                    )}
                    {setNotifyOnFailure && (
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12px',
                          color: 'var(--mute)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={notifyOnFailure}
                          onChange={(e) => setNotifyOnFailure(e.target.checked)}
                          style={{ accentColor: 'var(--brand)', cursor: 'pointer' }}
                        />
                        <span>Email on failure</span>
                      </label>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════════════════════════ */}
        {/* RIGHT COLUMN: Schedule Forecast & Next Execution Times               */}
        {/* ══════════════════════════════════════════════════════════════════════ */}
        <aside className="card rv" id="R" data-s={activeCron ? 'ready' : 'error'}>
          <div className="ch">
            <div className="ttl">
              <span className="gi">
                <Clock size={18} weight="bold" />
              </span>
              <div>
                <h2>Schedule Forecast</h2>
                <p>Upcoming execution times</p>
              </div>
            </div>
            {activeCron ? (
              <span className="rp" data-s="ready">
                <i />
                <span className="mono">{activeCron}</span>
              </span>
            ) : (
              <span className="rp" data-s="error">
                <i />
                <span>No schedule</span>
              </span>
            )}
          </div>

          {/* KV Summary */}
          <div id="kv">
            <div className="kv">
              <span>Frequency</span>
              <b>{activePresetObj?.label || 'Custom expression'}</b>
            </div>
            <div className="kv">
              <span>Expression</span>
              <b className="mono">{activeCron || 'Not set'}</b>
            </div>
            <div className="kv">
              <span>Schedule title</span>
              <b>{scheduleLabel?.trim() || 'Automated Recurring Scan'}</b>
            </div>
            <div className="kv">
              <span>Report recipients</span>
              <b>
                {recipientEmails?.trim()
                  ? `${recipientEmails.split(/[\s,]+/).filter(Boolean).length} recipient(s)`
                  : 'Scan owner'}
              </b>
            </div>
          </div>

          {/* Upcoming Scan Executions Preview */}
          <div className="sec" style={{ flex: 1, minHeight: '180px', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: 600, color: 'var(--mute)' }}>
              Upcoming Scan Executions
            </h4>
            <div style={{ flex: 1, overflowY: 'auto', scrollbarWidth: 'thin' }}>
              {activeCron ? (
                <CronPreview value={activeCron} />
              ) : (
                <div style={{ padding: '24px 12px', textAlign: 'center', color: 'var(--faint)', fontSize: '12.5px' }}>
                  Select a schedule preset on the left to preview upcoming runtimes.
                </div>
              )}
            </div>
          </div>

          {/* Contextual Note */}
          <div className="note" style={{ marginTop: '12px' }}>
            <svg className="ico" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8h.01M11 12h1v5h1" />
            </svg>
            <span>
              Recurring scans run automatically at the specified cron interval. Results appear in your Scans dashboard.
            </span>
          </div>
        </aside>
      </div>
      </div>
    </div>
  );
}

export default SchedulePanel;
