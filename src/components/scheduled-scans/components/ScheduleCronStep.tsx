'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Clock, Sun, Calendar, Settings, RotateCw, Sparkles, Check, Globe, ChevronDown } from 'lucide-react';
import CronPreview, { describeLocal } from '../CronPreview';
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

// ── Cron <-> friendly-field conversion ──────────────────────────────────────

type MinuteMode = 'every' | 'interval' | 'at';
type HourMode = 'every' | 'interval' | 'at';
type DomMode = 'every' | 'at';
type MonthMode = 'every' | 'at';
type DowMode = 'every' | 'selected';

interface CronFields {
  minuteMode: MinuteMode;
  minuteInterval: number;
  minuteAt: number;
  hourMode: HourMode;
  hourInterval: number;
  hourAt: number;
  domMode: DomMode;
  domAt: number;
  monthMode: MonthMode;
  monthAt: number;
  dowMode: DowMode;
  dowSelected: number[];
}

const DEFAULT_FIELDS: CronFields = {
  minuteMode: 'at',
  minuteInterval: 15,
  minuteAt: 0,
  hourMode: 'at',
  hourInterval: 6,
  hourAt: 9,
  domMode: 'every',
  domAt: 1,
  monthMode: 'every',
  monthAt: 1,
  dowMode: 'every',
  dowSelected: [],
};

const MINUTE_INTERVALS = [5, 10, 15, 20, 30];
const HOUR_INTERVALS = [1, 2, 3, 4, 6, 8, 12];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function expandDowField(raw: string): number[] {
  const out = new Set<number>();
  raw.split(',').forEach((piece) => {
    const rangeMatch = piece.match(/^(\d)-(\d)$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      for (let d = start; d <= end; d++) out.add(d % 7);
    } else if (/^\d$/.test(piece)) {
      out.add(parseInt(piece, 10) % 7);
    }
  });
  return Array.from(out).sort((a, b) => a - b);
}

function parseCron(expr: string): CronFields {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return { ...DEFAULT_FIELDS };

  const [min, hour, dom, month, dow] = parts;
  const fields: CronFields = { ...DEFAULT_FIELDS };

  if (min === '*') {
    fields.minuteMode = 'every';
  } else if (/^\*\/\d+$/.test(min)) {
    fields.minuteMode = 'interval';
    fields.minuteInterval = parseInt(min.slice(2), 10);
  } else if (/^\d+$/.test(min)) {
    fields.minuteMode = 'at';
    fields.minuteAt = parseInt(min, 10);
  } else {
    return { ...DEFAULT_FIELDS };
  }

  if (hour === '*') {
    fields.hourMode = 'every';
  } else if (/^\*\/\d+$/.test(hour)) {
    fields.hourMode = 'interval';
    fields.hourInterval = parseInt(hour.slice(2), 10);
  } else if (/^\d+$/.test(hour)) {
    fields.hourMode = 'at';
    fields.hourAt = parseInt(hour, 10);
  } else {
    return { ...DEFAULT_FIELDS };
  }

  if (dom === '*') {
    fields.domMode = 'every';
  } else if (/^\d+$/.test(dom)) {
    fields.domMode = 'at';
    fields.domAt = parseInt(dom, 10);
  } else {
    return { ...DEFAULT_FIELDS };
  }

  if (month === '*') {
    fields.monthMode = 'every';
  } else if (/^\d+$/.test(month)) {
    fields.monthMode = 'at';
    fields.monthAt = parseInt(month, 10);
  } else {
    return { ...DEFAULT_FIELDS };
  }

  if (dow === '*') {
    fields.dowMode = 'every';
  } else {
    const selected = expandDowField(dow);
    if (selected.length === 0) return { ...DEFAULT_FIELDS };
    fields.dowMode = 'selected';
    fields.dowSelected = selected;
  }

  return fields;
}

function buildCron(f: CronFields): string {
  const min =
    f.minuteMode === 'every' ? '*' : f.minuteMode === 'interval' ? `*/${f.minuteInterval}` : String(f.minuteAt);
  const hour =
    f.hourMode === 'every' ? '*' : f.hourMode === 'interval' ? `*/${f.hourInterval}` : String(f.hourAt);
  const dom = f.domMode === 'every' ? '*' : String(f.domAt);
  const month = f.monthMode === 'every' ? '*' : String(f.monthAt);
  const dow =
    f.dowMode === 'every' ? '*' : f.dowSelected.length > 0 ? f.dowSelected.slice().sort((a, b) => a - b).join(',') : '*';

  return `${min} ${hour} ${dom} ${month} ${dow}`;
}

// ── Small UI helpers ────────────────────────────────────────────────────────

function FieldSelect({
  value,
  onChange,
  options,
  'aria-label': ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  'aria-label': string;
}) {
  return (
    <div className="relative">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none px-3 py-2 pr-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-xs font-medium text-[var(--text-primary)] outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all cursor-pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
      />
    </div>
  );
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

  const [fields, setFields] = useState<CronFields>(() => parseCron(customCron || '0 9 * * 1'));
  const lastPushedCron = useRef<string>('');
  const [showRawCron, setShowRawCron] = useState(false);

  // Keep local fields in sync when customCron changes from outside this
  // component (quick template click, loading an existing schedule, etc.)
  useEffect(() => {
    if (customCron === lastPushedCron.current) return;
    setFields(parseCron(customCron || '0 9 * * 1'));
  }, [customCron]);

  // Push the generated cron expression up whenever the friendly fields change.
  useEffect(() => {
    if (selectedPreset !== 'custom') return;
    const next = buildCron(fields);
    lastPushedCron.current = next;
    setCustomCron(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields, selectedPreset]);

  const update = <K extends keyof CronFields>(key: K, value: CronFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const toggleDow = (d: number) => {
    setFields((prev) => {
      const has = prev.dowSelected.includes(d);
      const nextSelected = has ? prev.dowSelected.filter((x) => x !== d) : [...prev.dowSelected, d];
      return { ...prev, dowSelected: nextSelected };
    });
  };

  const summary = customCron.trim() ? describeLocal(customCron.trim()) : 'Choose a schedule below';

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
            Choose an automated recurring cadence or define an exact custom schedule.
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

        {/* ── Custom Schedule Editor ────────────────────────────────── */}
        {selectedPreset === 'custom' && (
          <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] space-y-4 shadow-2xs">
            <div className="flex items-center gap-1.5">
              <Settings size={14} className="text-indigo-500" />
              <span className="text-xs font-bold text-[var(--text-primary)]">Custom Schedule</span>
            </div>

            {/* Readable summary */}
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-indigo-500/20 bg-indigo-500/5">
              <Check size={14} className="text-indigo-500 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-indigo-500">
                Runs {summary.charAt(0).toLowerCase() + summary.slice(1)} ({userTimezone})
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Minute */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Minute
                </label>
                <FieldSelect
                  aria-label="Minute mode"
                  value={fields.minuteMode}
                  onChange={(v) => update('minuteMode', v as MinuteMode)}
                  options={[
                    { value: 'at', label: 'At specific minute' },
                    { value: 'interval', label: 'Every N minutes' },
                    { value: 'every', label: 'Every minute' },
                  ]}
                />
                {fields.minuteMode === 'at' && (
                  <FieldSelect
                    aria-label="Minute value"
                    value={String(fields.minuteAt)}
                    onChange={(v) => update('minuteAt', parseInt(v, 10))}
                    options={Array.from({ length: 60 }, (_, i) => ({
                      value: String(i),
                      label: i.toString().padStart(2, '0'),
                    }))}
                  />
                )}
                {fields.minuteMode === 'interval' && (
                  <FieldSelect
                    aria-label="Minute interval"
                    value={String(fields.minuteInterval)}
                    onChange={(v) => update('minuteInterval', parseInt(v, 10))}
                    options={MINUTE_INTERVALS.map((n) => ({ value: String(n), label: `Every ${n} min` }))}
                  />
                )}
              </div>

              {/* Hour */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Hour
                </label>
                <FieldSelect
                  aria-label="Hour mode"
                  value={fields.hourMode}
                  onChange={(v) => update('hourMode', v as HourMode)}
                  options={[
                    { value: 'at', label: 'At specific hour' },
                    { value: 'interval', label: 'Every N hours' },
                    { value: 'every', label: 'Every hour' },
                  ]}
                />
                {fields.hourMode === 'at' && (
                  <FieldSelect
                    aria-label="Hour value"
                    value={String(fields.hourAt)}
                    onChange={(v) => update('hourAt', parseInt(v, 10))}
                    options={Array.from({ length: 24 }, (_, h) => {
                      const ampm = h >= 12 ? 'PM' : 'AM';
                      const h12 = h % 12 || 12;
                      return { value: String(h), label: `${h12}:00 ${ampm}` };
                    })}
                  />
                )}
                {fields.hourMode === 'interval' && (
                  <FieldSelect
                    aria-label="Hour interval"
                    value={String(fields.hourInterval)}
                    onChange={(v) => update('hourInterval', parseInt(v, 10))}
                    options={HOUR_INTERVALS.map((n) => ({ value: String(n), label: `Every ${n} hr` }))}
                  />
                )}
              </div>

              {/* Day of Month */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Day of Month
                </label>
                <FieldSelect
                  aria-label="Day of month mode"
                  value={fields.domMode}
                  onChange={(v) => update('domMode', v as DomMode)}
                  options={[
                    { value: 'every', label: 'Every day' },
                    { value: 'at', label: 'On specific day' },
                  ]}
                />
                {fields.domMode === 'at' && (
                  <FieldSelect
                    aria-label="Day of month value"
                    value={String(fields.domAt)}
                    onChange={(v) => update('domAt', parseInt(v, 10))}
                    options={Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))}
                  />
                )}
              </div>

              {/* Month */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  Month
                </label>
                <FieldSelect
                  aria-label="Month mode"
                  value={fields.monthMode}
                  onChange={(v) => update('monthMode', v as MonthMode)}
                  options={[
                    { value: 'every', label: 'Every month' },
                    { value: 'at', label: 'Specific month' },
                  ]}
                />
                {fields.monthMode === 'at' && (
                  <FieldSelect
                    aria-label="Month value"
                    value={String(fields.monthAt)}
                    onChange={(v) => update('monthAt', parseInt(v, 10))}
                    options={MONTH_NAMES.map((name, i) => ({ value: String(i + 1), label: name }))}
                  />
                )}
              </div>
            </div>

            {/* Day of Week */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
                Day of Week
              </label>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => update('dowMode', 'every')}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer',
                    fields.dowMode === 'every'
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-500'
                      : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                  )}
                >
                  Every day
                </button>
                {DOW_NAMES.map((name, i) => {
                  const active = fields.dowMode === 'selected' && fields.dowSelected.includes(i);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        if (fields.dowMode !== 'selected') update('dowMode', 'selected');
                        toggleDow(i);
                        if (fields.dowMode !== 'selected' && fields.dowSelected.length === 0) {
                          update('dowSelected', [i]);
                        }
                      }}
                      className={cn(
                        'size-9 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer',
                        active
                          ? 'border-indigo-500 bg-indigo-500 text-white'
                          : 'border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                      )}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] text-[var(--text-muted)] font-semibold">Quick templates:</span>
              <div className="flex flex-wrap gap-2">
                {quickCustomExamples.map((ex) => (
                  <button
                    key={ex.cron}
                    type="button"
                    onClick={() => {
                      lastPushedCron.current = ex.cron;
                      setCustomCron(ex.cron);
                      setFields(parseCron(ex.cron));
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:border-indigo-500/40 text-xs font-medium text-[var(--text-secondary)] hover:text-indigo-400 transition-colors cursor-pointer"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Generated cron expression — advanced / hidden by default */}
            <details
              className="pt-1"
              open={showRawCron}
              onToggle={(e) => setShowRawCron((e.target as HTMLDetailsElement).open)}
            >
              <summary className="text-[11px] text-[var(--text-muted)] cursor-pointer select-none hover:text-[var(--text-secondary)]">
                Advanced: view generated cron expression
              </summary>
              <div className="mt-2 px-3 py-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] font-mono text-xs text-[var(--text-secondary)]">
                {customCron}
              </div>
            </details>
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
