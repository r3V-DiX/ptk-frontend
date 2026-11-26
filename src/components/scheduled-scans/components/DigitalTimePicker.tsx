// Path: src/components/scheduled-scans/components/DigitalTimePicker.tsx
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown, Clock, Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/cn';

interface DigitalTimePickerProps {
  hour: number; // 0-23
  minute: number; // 0-59
  onChange: (hour: number, minute: number) => void;
  className?: string;
}

export default function DigitalTimePicker({
  hour,
  minute,
  onChange,
  className,
}: DigitalTimePickerProps) {
  const isPm = hour >= 12;
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;

  const [hourText, setHourText] = useState(() => hour12.toString().padStart(2, '0'));
  const [minText, setMinText] = useState(() => minute.toString().padStart(2, '0'));
  const [isHourFocused, setIsHourFocused] = useState(false);
  const [isMinFocused, setIsMinFocused] = useState(false);

  const minuteInputRef = useRef<HTMLInputElement>(null);

  // Synchronize when outer hour/minute changes and field is not actively focused
  useEffect(() => {
    if (!isHourFocused) {
      setHourText(hour12.toString().padStart(2, '0'));
    }
  }, [hour12, isHourFocused]);

  useEffect(() => {
    if (!isMinFocused) {
      setMinText(minute.toString().padStart(2, '0'));
    }
  }, [minute, isMinFocused]);

  const to24Hour = (h12: number, pm: boolean): number => {
    if (h12 === 12) {
      return pm ? 12 : 0;
    }
    return pm ? h12 + 12 : h12;
  };

  const commitHourValue = (num: number) => {
    let clamped = num;
    if (clamped < 1) clamped = 1;
    if (clamped > 12) clamped = 12;
    const finalH = to24Hour(clamped, isPm);
    onChange(finalH, minute);
    setHourText(clamped.toString().padStart(2, '0'));
  };

  const commitMinuteValue = (num: number) => {
    let clamped = num;
    if (clamped < 0) clamped = 0;
    if (clamped > 59) clamped = 59;
    onChange(hour, clamped);
    setMinText(clamped.toString().padStart(2, '0'));
  };

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
    setHourText(raw);

    if (raw.length === 2) {
      const num = parseInt(raw, 10);
      if (!isNaN(num)) {
        commitHourValue(num);
        minuteInputRef.current?.focus();
        minuteInputRef.current?.select();
      }
    }
  };

  const handleHourBlur = () => {
    setIsHourFocused(false);
    if (!hourText.trim()) {
      commitHourValue(hour12);
      return;
    }
    const num = parseInt(hourText, 10);
    commitHourValue(isNaN(num) ? hour12 : num);
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 2);
    setMinText(raw);

    if (raw.length === 2) {
      const num = parseInt(raw, 10);
      if (!isNaN(num)) {
        commitMinuteValue(num);
      }
    }
  };

  const handleMinuteBlur = () => {
    setIsMinFocused(false);
    if (!minText.trim()) {
      commitMinuteValue(minute);
      return;
    }
    const num = parseInt(minText, 10);
    commitMinuteValue(isNaN(num) ? minute : num);
  };

  const handleHourStep = (delta: number) => {
    let nextH12 = hour12 + delta;
    if (nextH12 > 12) nextH12 = 1;
    if (nextH12 < 1) nextH12 = 12;
    commitHourValue(nextH12);
  };

  const handleMinuteStep = (delta: number) => {
    let nextMin = minute + delta;
    if (nextMin >= 60) nextMin = 0;
    if (nextMin < 0) nextMin = 55;
    commitMinuteValue(nextMin);
  };

  const handleHourKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleHourStep(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleHourStep(-1);
    } else if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  const handleMinuteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleMinuteStep(5);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleMinuteStep(-5);
    } else if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  const handleAmPmToggle = (targetIsPm: boolean) => {
    if (targetIsPm === isPm) return;
    const finalH = to24Hour(hour12, targetIsPm);
    onChange(finalH, minute);
  };

  const quickTimes = [
    { label: '9:00 AM', h: 9, m: 0 },
    { label: '12:00 PM', h: 12, m: 0 },
    { label: '6:00 PM', h: 18, m: 0 },
    { label: '12:00 AM', h: 0, m: 0 },
  ];

  return (
    <div className={cn('flex flex-col items-center justify-center space-y-3 font-sans select-none w-full max-w-[280px]', className)}>
      <div className="flex items-center gap-1.5 self-start text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
        <Clock size={12} className="text-indigo-400" />
        <span>Execution Time</span>
      </div>

      {/* ── Compact Digital Time Display ────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gradient-to-b from-[var(--bg-card)] via-[var(--bg-elevated)] to-[var(--bg-card)] border border-indigo-500/20 hover:border-indigo-500/40 shadow-xs transition-all duration-200 w-full justify-center">
        {/* Hour Control */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => handleHourStep(1)}
            aria-label="Increment hour"
            className="p-0.5 rounded text-[var(--text-muted)] hover:text-indigo-400 hover:bg-indigo-500/10 active:scale-90 transition-all cursor-pointer"
          >
            <ChevronUp size={14} />
          </button>

          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            value={hourText}
            onChange={handleHourChange}
            onFocus={(e) => {
              setIsHourFocused(true);
              e.target.select();
            }}
            onBlur={handleHourBlur}
            onKeyDown={handleHourKeyDown}
            title="Click or type hours (1-12)"
            aria-label="Hours"
            className={cn(
              'w-11 h-9 rounded-lg bg-[var(--bg-elevated)] border text-center font-mono text-lg font-black text-[var(--text-primary)] shadow-2xs outline-none transition-all duration-150 cursor-text',
              isHourFocused
                ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-[0_0_8px_rgba(99,102,241,0.25)] scale-105'
                : 'border-[var(--border-subtle)] hover:border-indigo-500/40'
            )}
          />

          <button
            type="button"
            onClick={() => handleHourStep(-1)}
            aria-label="Decrement hour"
            className="p-0.5 rounded text-[var(--text-muted)] hover:text-indigo-400 hover:bg-indigo-500/10 active:scale-90 transition-all cursor-pointer"
          >
            <ChevronDown size={14} />
          </button>
          <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Hours
          </span>
        </div>

        {/* Colon Separator */}
        <div className="font-mono text-lg font-black text-indigo-400 pb-3 drop-shadow-[0_0_6px_rgba(99,102,241,0.6)] animate-pulse">
          :
        </div>

        {/* Minute Control */}
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => handleMinuteStep(5)}
            aria-label="Increment minutes"
            className="p-0.5 rounded text-[var(--text-muted)] hover:text-indigo-400 hover:bg-indigo-500/10 active:scale-90 transition-all cursor-pointer"
          >
            <ChevronUp size={14} />
          </button>

          <input
            ref={minuteInputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            value={minText}
            onChange={handleMinuteChange}
            onFocus={(e) => {
              setIsMinFocused(true);
              e.target.select();
            }}
            onBlur={handleMinuteBlur}
            onKeyDown={handleMinuteKeyDown}
            title="Click or type minutes (0-59)"
            aria-label="Minutes"
            className={cn(
              'w-11 h-9 rounded-lg bg-[var(--bg-elevated)] border text-center font-mono text-lg font-black text-[var(--text-primary)] shadow-2xs outline-none transition-all duration-150 cursor-text',
              isMinFocused
                ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-[0_0_8px_rgba(99,102,241,0.25)] scale-105'
                : 'border-[var(--border-subtle)] hover:border-indigo-500/40'
            )}
          />

          <button
            type="button"
            onClick={() => handleMinuteStep(-5)}
            aria-label="Decrement minutes"
            className="p-0.5 rounded text-[var(--text-muted)] hover:text-indigo-400 hover:bg-indigo-500/10 active:scale-90 transition-all cursor-pointer"
          >
            <ChevronDown size={14} />
          </button>
          <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase tracking-wider">
            Minutes
          </span>
        </div>

        {/* AM / PM Segmented Toggle */}
        <div className="flex flex-col gap-1 pl-2 border-l border-[var(--border-subtle)] pb-2.5">
          <button
            type="button"
            onClick={() => handleAmPmToggle(false)}
            className={cn(
              'px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer flex items-center gap-1',
              !isPm
                ? 'bg-gradient-to-br from-amber-500/20 to-orange-500/15 text-amber-400 border border-amber-500/40 shadow-xs font-black scale-102'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            )}
          >
            <Sun size={11} className={!isPm ? 'text-amber-400' : ''} />
            <span>AM</span>
          </button>

          <button
            type="button"
            onClick={() => handleAmPmToggle(true)}
            className={cn(
              'px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all duration-150 cursor-pointer flex items-center gap-1',
              isPm
                ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white border border-indigo-500 shadow-xs font-black scale-102'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            )}
          >
            <Moon size={11} />
            <span>PM</span>
          </button>
        </div>
      </div>

      {/* ── Quick Time Chips ────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 flex-wrap justify-center pt-0.5">
        {quickTimes.map((item) => {
          const isSelected = hour === item.h && minute === item.m;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onChange(item.h, item.m)}
              className={cn(
                'px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all duration-150 cursor-pointer border',
                isSelected
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-indigo-500 shadow-2xs font-bold scale-105'
                  : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-indigo-500/40 hover:bg-[var(--bg-hover)]'
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
