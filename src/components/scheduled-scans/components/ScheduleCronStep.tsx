'use client';

import React from 'react';
import { Clock, Sun, Calendar, Settings, RotateCw, Sparkles, Check, Globe } from 'lucide-react';
import CronPreview from '../CronPreview';
import { cn } from '@/lib/cn';

const PRESETS: {
  key: string;
  label: string;
  sub: string;
  cron: string;
  freq: string;
  icon: React.ElementType;
}[] = [
  { key: 'hourly',         label: 'Every hour',     sub: 'Continuous monitoring',   cron: '0 * * * *',  freq: 'HIGH',    icon: RotateCw },
  { key: 'daily_9am',      label: 'Daily at 9 AM',  sub: 'Morning digest',          cron: '0 9 * * *',  freq: 'DAILY',   icon: Sun },
  { key: 'daily_midnight', label: 'Daily midnight', sub: 'Off-hours scan',          cron: '0 0 * * *',  freq: 'DAILY',   icon: Clock },
  { key: 'weekly_monday',  label: 'Monday 9 AM',    sub: 'Start of week audit',     cron: '0 9 * * 1',  freq: 'WEEKLY',  icon: Calendar },
  { key: 'weekly_friday',  label: 'Friday 9 AM',    sub: 'End of week review',      cron: '0 9 * * 5',  freq: 'WEEKLY',  icon: Calendar },
  { key: 'monthly_1st',    label: '1st of month',   sub: 'Monthly perimeter sweep', cron: '0 9 1 * *',  freq: 'MONTHLY', icon: Calendar },
  { key: 'custom',         label: 'Custom cron',    sub: 'Advanced custom interval',cron: '',           freq: 'CUSTOM',  icon: Settings },
];

export { PRESETS };

interface Props {
  selectedPreset: string;
  setPreset: (v: string) => void;
  customCron: string;
  setCustomCron: (v: string) => void;
  activeCron: string;
}

export default function ScheduleCronStep({
  selectedPreset,
  setPreset,
  customCron,
  setCustomCron,
  activeCron,
}: Props) {
  const userTimezone = typeof Intl !== 'undefined'
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : 'UTC';

  const quickCustomExamples = [
    { label: 'Every 15 min', cron: '*/15 * * * *' },
    { label: 'Every 6 hours', cron: '0 */6 * * *' },
    { label: 'Weekdays 9 AM', cron: '0 9 * * 1-5' },
    { label: 'Sundays at midnight', cron: '0 0 * * 0' },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row gap-6 items-start">
      {/* ── Left / Presets Grid Card ──────────────────────────────────── */}
      <div className="flex-1 w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
            <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wider font-mono">
              Cadence &amp; Recurrence
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
            When should it run?
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 mb-0 leading-relaxed">
            Choose an automated recurring cadence or define an exact custom cron schedule.
          </p>
        </div>

        {/* ── Preset Cards Grid ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRESETS.map((p) => {
            const isSelected = selectedPreset === p.key;
            const Icon = p.icon;

            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                className={cn(
                  'group flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden',
                  isSelected
                    ? 'border-indigo-500 bg-indigo-500/5 ring-1 ring-indigo-500/20 shadow-xs'
                    : 'border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)]'
                )}
              >
                {isSelected && (
                  <span className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-500 to-violet-600" />
                )}

                <div
                  className={cn(
                    'size-10 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                    isSelected
                      ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                      : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
                  )}
                >
                  <Icon size={18} strokeWidth={2.2} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                      {p.label}
                    </span>
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider border shrink-0',
                        isSelected
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)]'
                      )}
                    >
                      {p.freq}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--text-muted)] line-clamp-1 mb-2">
                    {p.sub}
                  </p>

                  <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                    {p.cron ? (
                      <span className={cn(isSelected ? 'text-indigo-500 font-semibold' : 'text-[var(--text-muted)]')}>
                        {p.cron}
                      </span>
                    ) : (
                      <span className="text-indigo-500 italic">Configure cron →</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* ── Custom Cron Editor ────────────────────────────────────── */}
        {selectedPreset === 'custom' && (
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <label
                htmlFor="custom-cron-input"
                className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5"
              >
                <Settings size={14} className="text-indigo-500" />
                <span>Custom Cron Expression</span>
              </label>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                min hour dom month dow
              </span>
            </div>

            <input
              id="custom-cron-input"
              type="text"
              value={customCron}
              onChange={(e) => setCustomCron(e.target.value)}
              placeholder="e.g. 0 9 * * 1 (Every Monday at 9 AM)"
              autoFocus
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] font-mono text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all shadow-2xs"
            />

            <div className="space-y-1.5">
              <span className="text-[11px] text-[var(--text-muted)] font-semibold">Quick templates:</span>
              <div className="flex flex-wrap gap-2">
                {quickCustomExamples.map((ex) => (
                  <button
                    key={ex.cron}
                    type="button"
                    onClick={() => setCustomCron(ex.cron)}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-indigo-500/40 text-xs font-mono text-[var(--text-secondary)] hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    {ex.label} <span className="text-[var(--text-muted)]">({ex.cron})</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Right / Live Cron Preview & Timezone Card ─────────────────── */}
      <div className="w-full lg:w-80 shrink-0 space-y-4">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
            <Clock size={16} className="text-indigo-500" />
            <span>Cadence Preview</span>
          </div>

          <CronPreview value={activeCron} />

          {activeCron && (
            <div className="p-3.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-1.5 shadow-2xs">
              <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider block">
                Active Cron Syntax
              </span>
              <span className="font-mono text-sm font-bold text-[var(--text-primary)] block">
                {activeCron}
              </span>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1 text-xs">
            <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
              <Globe size={13} />
              <span>Execution Timezone:</span>
            </div>
            <div className="font-mono font-semibold text-[var(--text-primary)] pl-5">
              {userTimezone}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 flex items-start gap-3 text-xs text-[var(--text-secondary)] shadow-2xs">
          <Sparkles size={16} className="text-indigo-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="text-[var(--text-primary)] block font-semibold">
              Reliable Worker Execution
            </strong>
            <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
              Schedules are distributed to background workers with automatic jitter to prevent target DDoS.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
