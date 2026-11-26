// Path: src/components/scheduled-scans/components/ScheduleCronStep.tsx
'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Clock,
  Sun,
  Calendar,
  Settings,
  RotateCw,
  Sparkles,
  Check,
  Sliders,
  Copy,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  Timer,
  CheckCircle2,
  Server,
  ShieldCheck,
  Radio,
} from 'lucide-react';
import CronPreview, { describeLocal } from '../CronPreview';
import DigitalTimePicker from './DigitalTimePicker';
import CalendarDayPicker from './CalendarDayPicker';
import NextScanLivePreview from './NextScanLivePreview';
import { getNextCronOccurrences } from './cron-utils';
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
  timezone?: string;
  setTimezone?: (v: string) => void;
}

type RepeatType = 'daily' | 'weekly' | 'monthly' | 'interval';

interface ScheduleState {
  repeatType: RepeatType;
  hour: number;
  minute: number;
  weekdays: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  dayOfMonth: number; // 1-31
  intervalUnit: 'minutes' | 'hours';
  intervalValue: number;
  isManualOverride: boolean;
}

const DOW_ITEMS = [
  { day: 1, label: 'Mon', full: 'Monday' },
  { day: 2, label: 'Tue', full: 'Tuesday' },
  { day: 3, label: 'Wed', full: 'Wednesday' },
  { day: 4, label: 'Thu', full: 'Thursday' },
  { day: 5, label: 'Fri', full: 'Friday' },
  { day: 6, label: 'Sat', full: 'Saturday' },
  { day: 0, label: 'Sun', full: 'Sunday' },
];

function parseCronToState(cron: string): ScheduleState {
  const defaultState: ScheduleState = {
    repeatType: 'weekly',
    hour: 9,
    minute: 0,
    weekdays: [1], // Monday
    dayOfMonth: 1,
    intervalUnit: 'hours',
    intervalValue: 6,
    isManualOverride: false,
  };

  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return defaultState;

  const [min, hour, dom, month, dow] = parts;

  // Interval: */15 * * * * or 0 */6 * * *
  if (min.startsWith('*/') && hour === '*' && dom === '*' && month === '*' && dow === '*') {
    const val = parseInt(min.slice(2), 10);
    return {
      ...defaultState,
      repeatType: 'interval',
      intervalUnit: 'minutes',
      intervalValue: isNaN(val) ? 15 : val,
    };
  }
  if (min === '0' && hour.startsWith('*/') && dom === '*' && month === '*' && dow === '*') {
    const val = parseInt(hour.slice(2), 10);
    return {
      ...defaultState,
      repeatType: 'interval',
      intervalUnit: 'hours',
      intervalValue: isNaN(val) ? 6 : val,
    };
  }

  const parsedMin = parseInt(min, 10);
  const parsedHour = parseInt(hour, 10);
  const finalMin = isNaN(parsedMin) ? 0 : parsedMin;
  const finalHour = isNaN(parsedHour) ? 9 : parsedHour;

  // Monthly: min hour dom * *
  if (dom !== '*' && dow === '*') {
    const parsedDom = parseInt(dom, 10);
    return {
      ...defaultState,
      repeatType: 'monthly',
      hour: finalHour,
      minute: finalMin,
      dayOfMonth: isNaN(parsedDom) ? 1 : parsedDom,
    };
  }

  // Weekly: min hour * * dow
  if (dow !== '*') {
    const dows = new Set<number>();
    dow.split(',').forEach((piece) => {
      const range = piece.match(/^(\d)-(\d)$/);
      if (range) {
        const start = parseInt(range[1], 10);
        const end = parseInt(range[2], 10);
        for (let d = start; d <= end; d++) dows.add(d % 7);
      } else if (/^\d$/.test(piece)) {
        dows.add(parseInt(piece, 10) % 7);
      }
    });

    return {
      ...defaultState,
      repeatType: 'weekly',
      hour: finalHour,
      minute: finalMin,
      weekdays: Array.from(dows).sort((a, b) => a - b),
    };
  }

  // Daily: min hour * * *
  return {
    ...defaultState,
    repeatType: 'daily',
    hour: finalHour,
    minute: finalMin,
  };
}

function buildCronFromState(st: ScheduleState): string {
  if (st.repeatType === 'interval') {
    if (st.intervalUnit === 'minutes') {
      return `*/${st.intervalValue} * * * *`;
    }
    return `0 */${st.intervalValue} * * *`;
  }

  const min = String(st.minute);
  const hour = String(st.hour);

  if (st.repeatType === 'daily') {
    return `${min} ${hour} * * *`;
  }

  if (st.repeatType === 'monthly') {
    return `${min} ${hour} ${st.dayOfMonth} * *`;
  }

  // Weekly
  const dow = st.weekdays.length > 0 ? st.weekdays.slice().sort((a, b) => a - b).join(',') : '*';
  return `${min} ${hour} * * ${dow}`;
}

export default function ScheduleCronStep({
  selectedPreset,
  setPreset,
  customCron,
  setCustomCron,
  activeCron,
  timezone,
  setTimezone,
}: Props) {
  const [state, setState] = useState<ScheduleState>(() =>
    parseCronToState(customCron || '0 9 * * 1')
  );

  const [showAdvancedCron, setShowAdvancedCron] = useState(false);
  const [copiedCron, setCopiedCron] = useState(false);
  const [copiedSidebarCron, setCopiedSidebarCron] = useState(false);
  const [manualCronInput, setManualCronInput] = useState(customCron || '0 9 * * 1');
  const lastEmittedCron = useRef<string>('');

  // Sync external changes (e.g. quick template button, preset change)
  useEffect(() => {
    if (customCron === lastEmittedCron.current) return;
    if (customCron.trim()) {
      setState(parseCronToState(customCron));
      setManualCronInput(customCron);
    }
  }, [customCron]);

  // Push generated cron to parent whenever state changes
  useEffect(() => {
    if (selectedPreset !== 'custom') return;
    if (state.isManualOverride) return;

    const nextCron = buildCronFromState(state);
    lastEmittedCron.current = nextCron;
    setCustomCron(nextCron);
    setManualCronInput(nextCron);
  }, [state, selectedPreset, setCustomCron]);

  const setRepeatType = (type: RepeatType) => {
    setState((prev) => ({ ...prev, repeatType: type, isManualOverride: false }));
  };

  const handleTimeChange = (h: number, m: number) => {
    setState((prev) => ({ ...prev, hour: h, minute: m, isManualOverride: false }));
  };

  const toggleWeekday = (day: number) => {
    setState((prev) => {
      const exists = prev.weekdays.includes(day);
      let nextWeekdays = exists
        ? prev.weekdays.filter((d) => d !== day)
        : [...prev.weekdays, day];
      if (nextWeekdays.length === 0) nextWeekdays = [day]; // Keep at least one
      return { ...prev, weekdays: nextWeekdays, isManualOverride: false };
    });
  };

  const setWeekdayPreset = (mode: 'weekdays' | 'weekends' | 'all') => {
    let days: number[] = [1, 2, 3, 4, 5];
    if (mode === 'weekends') days = [6, 0];
    if (mode === 'all') days = [0, 1, 2, 3, 4, 5, 6];
    setState((prev) => ({ ...prev, weekdays: days, isManualOverride: false }));
  };

  const handleCopyCron = () => {
    navigator.clipboard.writeText(activeCron || customCron);
    setCopiedCron(true);
    setTimeout(() => setCopiedCron(false), 2000);
  };

  const handleCopySidebarCron = () => {
    navigator.clipboard.writeText(activeCron || customCron);
    setCopiedSidebarCron(true);
    setTimeout(() => setCopiedSidebarCron(false), 2000);
  };

  // Compute next 4 upcoming scan occurrences for the timeline
  const upcomingRuns = useMemo(() => {
    const expr = activeCron || customCron || '0 9 * * 1';
    return getNextCronOccurrences(expr, undefined, 4);
  }, [activeCron, customCron]);

  const quickCustomExamples = [
    { label: 'Every 15 min', cron: '*/15 * * * *' },
    { label: 'Every 6 hours', cron: '0 */6 * * *' },
    { label: 'Weekdays 9 AM', cron: '0 9 * * 1-5' },
    { label: 'Sundays at midnight', cron: '0 0 * * 0' },
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row gap-5 items-start">
      {/* ── Left Column: Presets & Custom Schedule Form ──────────────── */}
      <div className="flex-1 w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
            <span className="text-[11px] font-semibold text-indigo-500 uppercase tracking-wider font-mono">
              Cadence &amp; Recurrence
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] m-0">
            When should it run?
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 mb-0 leading-relaxed">
            Choose an automated recurring cadence or build an exact visual schedule with custom repeat options.
          </p>
        </div>

        {/* ── Compact Preset Cards Grid ──────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PRESETS.map((p) => {
            const isSelected = selectedPreset === p.key;
            const Icon = p.icon;

            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                className={cn(
                  'group flex items-start gap-3 p-3 sm:p-3.5 rounded-xl border text-left transition-all cursor-pointer relative overflow-hidden',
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
                    'size-9 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                    isSelected
                      ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                      : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
                  )}
                >
                  <Icon size={16} strokeWidth={2.2} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-xs sm:text-[13px] font-bold text-[var(--text-primary)] truncate">
                      {p.label}
                    </span>
                    <span
                      className={cn(
                        'px-1.5 py-0.2 rounded text-[8.5px] font-mono font-bold tracking-wider border shrink-0',
                        isSelected
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)]'
                      )}
                    >
                      {p.freq}
                    </span>
                  </div>

                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mb-1.5">
                    {p.sub}
                  </p>

                  <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                    {p.cron ? (
                      <span className={cn(isSelected ? 'text-indigo-500 font-semibold' : 'text-[var(--text-muted)]')}>
                        {p.cron}
                      </span>
                    ) : (
                      <span className="text-indigo-500 font-medium">Configure visual schedule →</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* ── Compact Visual Custom Schedule Workspace ──────────────── */}
        {selectedPreset === 'custom' && (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3.5 sm:p-4 shadow-xs space-y-3.5">
            {/* Header: Title + Live Status Bar */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-indigo-500" />
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Custom Schedule
                </h3>
              </div>

              {/* Single-line live preview ribbon */}
              <NextScanLivePreview cronExpr={activeCron || customCron} />
            </div>

            {/* Recurrence Mode Selector */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] gap-0.5">
                {(
                  [
                    { id: 'daily', label: 'Daily', icon: Sun },
                    { id: 'weekly', label: 'Weekly', icon: CalendarDays },
                    { id: 'monthly', label: 'Monthly', icon: Calendar },
                    { id: 'interval', label: 'Interval', icon: Timer },
                  ] as const
                ).map((tab) => {
                  const active = state.repeatType === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRepeatType(tab.id)}
                      className={cn(
                        'flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer',
                        active
                          ? 'bg-indigo-500 text-white shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
                      )}
                    >
                      <Icon size={12} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-Column interactive stage: Digital Clock on Left, Recurrence Details on Right */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch pt-0.5">
              {/* Left Column: Digital Time Picker */}
              <div className="p-3 sm:p-4 rounded-xl border border-indigo-500/15 bg-gradient-to-b from-[var(--bg-elevated)]/90 via-[var(--bg-card)] to-[var(--bg-elevated)]/70 backdrop-blur-sm shadow-xs hover:border-indigo-500/30 transition-all duration-300 flex flex-col items-center justify-center">
                <DigitalTimePicker
                  hour={state.hour}
                  minute={state.minute}
                  onChange={handleTimeChange}
                />
              </div>

              {/* Right Column: Dynamic Recurrence details */}
              <div className="p-3 sm:p-4 rounded-xl border border-indigo-500/15 bg-gradient-to-b from-[var(--bg-elevated)]/90 via-[var(--bg-card)] to-[var(--bg-elevated)]/70 backdrop-blur-sm shadow-xs hover:border-indigo-500/30 transition-all duration-300 flex flex-col justify-between space-y-3">
                {/* Mode A: Weekly */}
                {state.repeatType === 'weekly' && (
                  <div className="space-y-2.5 my-auto animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        Select Days of the Week
                      </span>
                      <span className="text-[10px] font-mono text-indigo-400 font-bold px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/25">
                        {state.weekdays.length} selected
                      </span>
                    </div>

                    {/* Circular Day Buttons in single row */}
                    <div className="grid grid-cols-7 gap-1">
                      {DOW_ITEMS.map((item) => {
                        const isSelected = state.weekdays.includes(item.day);
                        return (
                          <button
                            key={item.day}
                            type="button"
                            onClick={() => toggleWeekday(item.day)}
                            title={item.full}
                            className={cn(
                              'size-8 sm:size-8.5 rounded-lg flex items-center justify-center text-xs font-bold transition-all duration-150 cursor-pointer border',
                              isSelected
                                ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white border-indigo-500 shadow-sm shadow-indigo-500/25 scale-105 ring-2 ring-indigo-500/20'
                                : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-300 hover:scale-105 active:scale-95'
                            )}
                          >
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick shortcuts */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] text-[var(--text-muted)] font-medium">Quick:</span>
                      {[
                        { label: 'Weekdays', mode: 'weekdays' as const },
                        { label: 'Weekends', mode: 'weekends' as const },
                        { label: 'All Days', mode: 'all' as const },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setWeekdayPreset(preset.mode)}
                          className="px-2 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-indigo-500/40 text-[10px] font-medium text-[var(--text-secondary)] hover:text-indigo-400 hover:bg-indigo-500/5 transition-all duration-150 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mode B: Monthly */}
                {state.repeatType === 'monthly' && (
                  <div className="my-auto">
                    <CalendarDayPicker
                      dayOfMonth={state.dayOfMonth}
                      onChange={(d) => setState((prev) => ({ ...prev, dayOfMonth: d, isManualOverride: false }))}
                    />
                  </div>
                )}

                {/* Mode C: Daily */}
                {state.repeatType === 'daily' && (
                  <div className="my-auto space-y-2 py-3 text-center">
                    <div className="size-9 rounded-xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center">
                      <Sun size={18} />
                    </div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      Runs Every Day
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] max-w-xs mx-auto m-0 leading-relaxed">
                      Scheduled to trigger daily at{' '}
                      <strong className="text-indigo-400 font-mono">
                        {(state.hour % 12 || 12).toString().padStart(2, '0')}:{state.minute.toString().padStart(2, '0')}{' '}
                        {state.hour >= 12 ? 'PM' : 'AM'}
                      </strong>.
                    </p>
                  </div>
                )}

                {/* Mode D: Interval */}
                {state.repeatType === 'interval' && (
                  <div className="my-auto space-y-2.5">
                    <span className="text-xs font-bold text-[var(--text-primary)] block">
                      Frequency Interval
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: '15 min', unit: 'minutes' as const, val: 15 },
                        { label: '30 min', unit: 'minutes' as const, val: 30 },
                        { label: '1 hour', unit: 'hours' as const, val: 1 },
                        { label: '2 hours', unit: 'hours' as const, val: 2 },
                        { label: '6 hours', unit: 'hours' as const, val: 6 },
                        { label: '12 hours', unit: 'hours' as const, val: 12 },
                      ].map((item) => {
                        const active =
                          state.intervalUnit === item.unit && state.intervalValue === item.val;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                intervalUnit: item.unit,
                                intervalValue: item.val,
                                isManualOverride: false,
                              }))
                            }
                            className={cn(
                              'py-1.5 rounded-lg border text-center text-xs font-bold transition-all cursor-pointer',
                              active
                                ? 'bg-indigo-500 text-white border-indigo-500 shadow-2xs'
                                : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                            )}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Subtle Quick Presets Line */}
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-1.5 flex-wrap text-xs">
                  <span className="text-[10px] text-[var(--text-muted)] font-medium">Templates:</span>
                  {quickCustomExamples.map((ex) => (
                    <button
                      key={ex.cron}
                      type="button"
                      onClick={() => {
                        setCustomCron(ex.cron);
                        setState(parseCronToState(ex.cron));
                      }}
                      className="px-2 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-indigo-500/40 text-[10px] font-medium text-[var(--text-muted)] hover:text-indigo-400 transition-colors cursor-pointer"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Discreet Advanced Cron String */}
            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[var(--text-muted)] font-medium">Cron:</span>
                  <code className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[11px] font-bold text-indigo-400">
                    {activeCron || customCron}
                  </code>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCron}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {copiedCron ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedCron ? 'Copied' : 'Copy'}</span>
                  </button>

                  <span className="text-[var(--border-default)]">|</span>

                  <button
                    type="button"
                    onClick={() => setShowAdvancedCron((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-[11px] text-indigo-500 hover:text-indigo-400 font-medium transition-colors cursor-pointer"
                  >
                    <Sliders size={12} />
                    <span>{showAdvancedCron ? 'Hide Manual' : 'Edit Raw'}</span>
                  </button>
                </div>
              </div>

              {showAdvancedCron && (
                <div className="mt-2.5 flex items-center gap-2 animate-fadeIn">
                  <input
                    type="text"
                    value={manualCronInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setManualCronInput(val);
                      setCustomCron(val);
                      setState((prev) => ({ ...prev, isManualOverride: true }));
                    }}
                    placeholder="* * * * *"
                    className="w-full h-8 px-2.5 font-mono text-xs rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] focus:border-indigo-500 outline-none"
                  />
                  {state.isManualOverride && (
                    <button
                      type="button"
                      onClick={() => {
                        const gen = buildCronFromState(state);
                        setManualCronInput(gen);
                        setCustomCron(gen);
                        setState((prev) => ({ ...prev, isManualOverride: false }));
                      }}
                      className="px-2.5 h-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-xs font-semibold text-indigo-500 whitespace-nowrap cursor-pointer"
                    >
                      Sync Visual
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Right Column: Rich Cadence Intelligence Sidebar ─────────── */}
      <div className="w-full lg:w-84 xl:w-88 shrink-0 space-y-3 lg:sticky lg:top-6">
        {/* Card 1: Cadence Overview Card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Clock size={13} className="text-indigo-500" />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Cadence Preview
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Active
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
            <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
              {describeLocal(activeCron || customCron || '0 9 * * 1')}
            </div>

            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--border-subtle)] text-[11px]">
              <code className="font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                {activeCron || customCron || '0 9 * * 1'}
              </code>
              <button
                type="button"
                onClick={handleCopySidebarCron}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-muted)] hover:text-indigo-400 transition-colors cursor-pointer"
                title="Copy cron expression"
              >
                {copiedSidebarCron ? (
                  <>
                    <Check size={11} className="text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy size={11} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Upcoming Execution Timeline (Next 4 Runs) */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <CalendarDays size={13} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Upcoming Scan Schedule
              </span>
            </div>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">
              Next 4 cycles
            </span>
          </div>

          {upcomingRuns.length > 0 ? (
            <div className="relative pl-3 space-y-2.5 before:absolute before:left-1 before:top-2 before:bottom-2 before:w-[1.5px] before:bg-gradient-to-b before:from-indigo-500 before:via-indigo-500/30 before:to-transparent">
              {upcomingRuns.map((run, idx) => {
                const isNext = idx === 0;
                return (
                  <div key={idx} className="relative flex items-start gap-2.5 group">
                    {/* Timeline bullet */}
                    <div
                      className={cn(
                        'size-2.5 rounded-full shrink-0 mt-1 transition-all',
                        isNext
                          ? 'bg-emerald-500 ring-3 ring-emerald-500/20 shadow-xs shadow-emerald-500/50 -translate-x-[1px]'
                          : 'bg-[var(--border-strong)] group-hover:bg-indigo-400'
                      )}
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            'text-xs font-medium font-sans truncate',
                            isNext ? 'font-bold text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                          )}
                        >
                          {run.formatted}
                        </span>
                        {isNext ? (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shrink-0">
                            {run.relative}
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                            {run.relative}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-[var(--bg-elevated)] text-center text-xs text-[var(--text-muted)]">
              Valid schedule required to preview upcoming scan cycles.
            </div>
          )}
        </div>

        {/* Card 3: Execution Infrastructure & SLA Card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Server size={13} />
              </div>
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Worker Fleet &amp; SLA
              </span>
            </div>
            <span className="text-[10px] font-semibold text-indigo-400">
              Ready &amp; Synced
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)] block">Execution Pool</span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] block">Distributed Celery</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)] block">Max SLA Cap</span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] block">60 min timeout</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)] block">Retry Policy</span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] block">3x exponential</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-0.5">
              <span className="text-[10px] font-medium text-[var(--text-muted)] block">Audit Trail</span>
              <span className="text-[11px] font-bold text-[var(--text-primary)] block">Live telemetry</span>
            </div>
          </div>
        </div>

        {/* Card 4: Best Practice Guideline Card */}
        <div className="rounded-xl border border-indigo-500/15 bg-gradient-to-br from-indigo-500/5 via-[var(--bg-card)] to-transparent p-3.5 flex items-start gap-2.5 text-xs shadow-2xs">
          <Sparkles size={14} className="text-indigo-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <strong className="text-[11px] font-bold text-[var(--text-primary)] block">
              Autonomous Scan Dispatcher
            </strong>
            <p className="text-[10.5px] text-[var(--text-muted)] m-0 leading-relaxed">
              Recurring scans trigger automatically on scheduled worker nodes. Results, vulnerability diffs, and alerts are published upon completion.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
