// src/components/new-scan/components/SchedulePanel.tsx
'use client';

import React from 'react';
import CronPreview from '@/components/scheduled-scans/CronPreview';
import { Clock, Calendar, Sparkle, Tag, EnvelopeSimple, Bell } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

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
    <div className="flex items-center gap-1">
      {[0, 1, 2, 3].map(i => (
        <span
          key={i}
          className={cn(
            'size-1.5 rounded-full transition-colors',
            i < n ? 'bg-primary' : 'bg-border'
          )}
        />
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
  const isCustom = preset.key === 'custom';

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-150 relative overflow-hidden cursor-pointer',
        selected
          ? 'border-primary bg-primary/5 shadow-sm ring-1 ring-primary/20'
          : 'border-border bg-card hover:border-border-strong hover:bg-surface-2'
      )}
    >
      {selected && (
        <span className="absolute top-0 left-0 bottom-0 w-1 bg-primary" />
      )}

      {/* Top row */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className={cn('text-xs font-bold truncate', selected ? 'text-primary' : 'text-text-primary')}>
          {preset.label}
        </span>
        <span className={cn(
          'rounded px-1.5 py-0.5 text-[9px] font-bold font-mono tracking-wider border',
          selected ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-surface-1 text-text-muted'
        )}>
          {preset.freq}
        </span>
      </div>

      {/* Subtitle */}
      <p className="text-[11px] text-text-muted line-clamp-1 mb-3">
        {preset.sub}
      </p>

      {/* Bottom row: expression + dots */}
      <div className="flex items-center justify-between text-[11px] font-mono">
        {!isCustom ? (
          <span className={cn(selected ? 'text-primary font-semibold' : 'text-text-muted')}>
            {preset.cron}
          </span>
        ) : (
          <span className="text-text-muted italic">define expression →</span>
        )}
        <FreqDots freq={preset.freq} />
      </div>
    </button>
  );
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

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-surface-1 rounded-2xl border border-border">
      {/* ── Left — presets & configuration ── */}
      <div className="flex-1 p-6 md:p-8 overflow-y-auto border-r border-border space-y-6">
        {/* Schedule Name / Label (Title) */}
        {setScheduleLabel && (
          <div className="rounded-2xl border border-border bg-card p-4 space-y-2 shadow-2xs">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                <Tag size={14} className="text-primary" weight="bold" />
                <span>Schedule Name / Title</span>
              </label>
              <span className="text-[11px] text-text-muted">Identifier for this recurring scan</span>
            </div>
            <input
              type="text"
              value={scheduleLabel || ''}
              onChange={(e) => setScheduleLabel(e.target.value)}
              placeholder="e.g. Weekly Production Audit, Perimeter Scan..."
              className="w-full rounded-xl border border-border bg-surface-1 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-text-primary placeholder:text-text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all shadow-2xs"
            />
          </div>
        )}

        {/* Notifications & Report Delivery (Recipients & CC) */}
        {setRecipientEmails && (
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-text-primary flex items-center gap-1.5">
                <EnvelopeSimple size={14} className="text-primary" weight="bold" />
                <span>Report Delivery & Email Recipients</span>
              </label>
              <span className="text-[11px] text-text-muted">Delivered upon scan completion</span>
            </div>

            <div className="space-y-1.5">
              <input
                type="text"
                value={recipientEmails || ''}
                onChange={(e) => setRecipientEmails(e.target.value)}
                placeholder="e.g. security-team@company.com, ciso@company.com"
                className="w-full rounded-xl border border-border bg-surface-1 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-text-primary placeholder:text-text-muted outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all shadow-2xs font-mono"
              />
              <p className="text-[11px] text-text-muted">
                Add additional recipient or CC email addresses (comma or space separated) to receive the completed scan report.
              </p>
            </div>

            {(setNotifyOnComplete || setNotifyOnFailure) && (
              <div className="pt-2 border-t border-border flex items-center gap-6">
                {setNotifyOnComplete && (
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-text-secondary hover:text-text-primary transition-colors">
                    <input
                      type="checkbox"
                      checked={notifyOnComplete}
                      onChange={(e) => setNotifyOnComplete(e.target.checked)}
                      className="size-3.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <span>Email on completion</span>
                  </label>
                )}
                {setNotifyOnFailure && (
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-text-secondary hover:text-text-primary transition-colors">
                    <input
                      type="checkbox"
                      checked={notifyOnFailure}
                      onChange={(e) => setNotifyOnFailure(e.target.checked)}
                      className="size-3.5 rounded border-border text-primary focus:ring-primary"
                    />
                    <span>Email on failure</span>
                  </label>
                )}
              </div>
            )}
          </div>
        )}

        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
              <Calendar size={12} weight="bold" />
              Step 2 · Recurrence
            </span>
            <h2 className="text-lg font-bold text-text-primary tracking-tight m-0">
              When should this scan run?
            </h2>
          </div>
          <p className="text-xs text-text-muted leading-relaxed m-0">
            Choose an automated schedule frequency or enter a custom cron expression for precision timing.
          </p>
        </div>

        {/* Preset grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRESETS.map(p => (
            <PresetCard
              key={p.key}
              preset={p}
              selected={selectedPreset === p.key}
              onSelect={() => setPreset(p.key)}
            />
          ))}
        </div>

        {/* Custom cron input */}
        {selectedPreset === 'custom' && (
          <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-text-primary">
                Cron Expression
              </label>
              <span className="text-[11px] font-mono text-text-muted">
                min · hour · dom · month · dow
              </span>
            </div>
            <input
              type="text"
              aria-label="Cron expression"
              value={customCron}
              onChange={e => setCustomCron(e.target.value)}
              placeholder="0 9 * * 1-5"
              autoFocus
              className="w-full rounded-lg border border-border bg-surface-1 px-3 py-2 font-mono text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <div className="flex items-center gap-2 flex-wrap pt-1">
              <span className="text-[11px] text-text-muted">Quick templates:</span>
              {[
                { label: '*/15 * * * *', hint: 'Every 15min' },
                { label: '0 */6 * * *', hint: 'Every 6h' },
                { label: '0 9 * * 1-5', hint: 'Weekdays 9AM' },
              ].map(eg => (
                <button
                  key={eg.label}
                  type="button"
                  onClick={() => setCustomCron(eg.label)}
                  className="rounded border border-border bg-surface-1 px-2 py-0.5 text-[11px] font-mono text-text-secondary hover:border-primary hover:text-primary transition-colors"
                >
                  {eg.hint}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Right — cron preview ── */}
      <div className="w-80 shrink-0 bg-card flex flex-col overflow-hidden">
        {/* Preview header */}
        <div className="p-4 border-b border-border bg-surface-1">
          <span className="text-[11px] font-bold text-text-muted uppercase tracking-wider block mb-1">
            Upcoming Scan Executions
          </span>
          {activeCron ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-mono font-bold text-primary">
              <span className="size-2 rounded-full bg-primary animate-pulse" />
              {activeCron}
            </div>
          ) : (
            <span className="text-xs text-text-muted">Select a frequency preset</span>
          )}
        </div>

        {/* Cron preview component */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeCron ? (
            <CronPreview value={activeCron} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center text-text-muted opacity-60">
              <Clock size={32} />
              <p className="text-xs">
                Select a schedule preset on the left<br />to preview upcoming runtimes.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}