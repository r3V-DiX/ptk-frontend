// Path: src/components/scheduled-scans/components/CalendarDayPicker.tsx
'use client';

import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface CalendarDayPickerProps {
  dayOfMonth: number; // 1-31
  onChange: (day: number) => void;
  className?: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DOW_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type ViewMode = 'days' | 'months' | 'years';

export default function CalendarDayPicker({
  dayOfMonth,
  onChange,
  className,
}: CalendarDayPickerProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('days');
  const [yearPageStart, setYearPageStart] = useState(() => {
    const y = new Date().getFullYear();
    return y - 9; // Range: 2017 - 2037
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sun

  // Generate 42 calendar cells (6 weeks x 7 days)
  const calendarCells = useMemo(() => {
    const cells: { day: number; type: 'prev' | 'current' | 'next' }[] = [];

    // 1. Previous month overflow days
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      cells.push({
        day: daysInPrevMonth - i,
        type: 'prev',
      });
    }

    // 2. Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      cells.push({
        day: d,
        type: 'current',
      });
    }

    // 3. Next month overflow days up to 42 cells (or 35 if 5 rows fit)
    const targetLength = cells.length > 35 ? 42 : 35;
    const remaining = targetLength - cells.length;
    for (let d = 1; d <= remaining; d++) {
      cells.push({
        day: d,
        type: 'next',
      });
    }

    return cells;
  }, [firstDayOfWeek, daysInCurrentMonth, daysInPrevMonth]);

  // Year list for Year View (21 years: 7 rows x 3 cols)
  const yearList = useMemo(() => {
    const list: number[] = [];
    for (let y = yearPageStart; y < yearPageStart + 21; y++) {
      list.push(y);
    }
    return list;
  }, [yearPageStart]);

  const handlePrevStep = () => {
    if (viewMode === 'days') {
      const updated = new Date(year, month - 1, 1);
      setCurrentDate(updated);
      const maxDays = new Date(updated.getFullYear(), updated.getMonth() + 1, 0).getDate();
      if (dayOfMonth > maxDays) onChange(maxDays);
    } else if (viewMode === 'years') {
      setYearPageStart((prev) => prev - 12);
    } else if (viewMode === 'months') {
      setCurrentDate(new Date(year - 1, month, 1));
    }
  };

  const handleNextStep = () => {
    if (viewMode === 'days') {
      const updated = new Date(year, month + 1, 1);
      setCurrentDate(updated);
      const maxDays = new Date(updated.getFullYear(), updated.getMonth() + 1, 0).getDate();
      if (dayOfMonth > maxDays) onChange(maxDays);
    } else if (viewMode === 'years') {
      setYearPageStart((prev) => prev + 12);
    } else if (viewMode === 'months') {
      setCurrentDate(new Date(year + 1, month, 1));
    }
  };

  const handleCellClick = (cell: { day: number; type: 'prev' | 'current' | 'next' }) => {
    if (cell.type === 'current') {
      onChange(cell.day);
    } else if (cell.type === 'prev') {
      const updated = new Date(year, month - 1, 1);
      setCurrentDate(updated);
      onChange(cell.day);
    } else {
      const updated = new Date(year, month + 1, 1);
      setCurrentDate(updated);
      onChange(cell.day);
    }
  };

  const handleSelectYear = (selectedYear: number) => {
    setCurrentDate(new Date(selectedYear, month, 1));
    setViewMode('months');
  };

  const handleSelectMonth = (selectedMonth: number) => {
    const updated = new Date(year, selectedMonth, 1);
    setCurrentDate(updated);
    const maxDays = new Date(year, selectedMonth + 1, 0).getDate();
    if (dayOfMonth > maxDays) onChange(maxDays);
    setViewMode('days');
  };

  const toggleHeaderPicker = () => {
    if (viewMode === 'days') {
      setViewMode('years');
    } else {
      setViewMode('days');
    }
  };

  const getOrdinalSuffix = (d: number) => {
    if (d > 3 && d < 21) return 'th';
    switch (d % 10) {
      case 1:  return 'st';
      case 2:  return 'nd';
      case 3:  return 'rd';
      default: return 'th';
    }
  };

  const today = new Date();
  const isCurrentMonthThisMonth =
    today.getFullYear() === year && today.getMonth() === month;

  return (
    <div className={cn('space-y-2 font-sans w-full select-none', className)}>
      {/* ── Header: Month & Year Selector + Left/Right Steppers ──────── */}
      <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border-subtle)]">
        {/* Toggle Dropdown Header: e.g. "October 2026 ▾" */}
        <button
          type="button"
          onClick={toggleHeaderPicker}
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-indigo-500/10 text-xs font-bold text-[var(--text-primary)] hover:text-indigo-400 transition-all duration-150 cursor-pointer group active:scale-95"
          title="Click to change month and year"
        >
          <span>
            {MONTH_NAMES[month]} {year}
          </span>
          {viewMode === 'days' ? (
            <ChevronDown
              size={13}
              className="text-[var(--text-muted)] group-hover:text-indigo-400 group-hover:translate-y-0.5 transition-all duration-150"
            />
          ) : (
            <ChevronUp
              size={13}
              className="text-indigo-400 group-hover:-translate-y-0.5 transition-all duration-150"
            />
          )}
        </button>

        {/* Previous / Next Stepper Icons */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handlePrevStep}
            aria-label="Previous"
            className="size-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-indigo-400 hover:bg-indigo-500/10 active:scale-90 transition-all duration-150 cursor-pointer"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={handleNextStep}
            aria-label="Next"
            className="size-7 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-indigo-400 hover:bg-indigo-500/10 active:scale-90 transition-all duration-150 cursor-pointer"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* ── 1. Days Grid View ────────────────────────────────────────── */}
      {viewMode === 'days' && (
        <div className="space-y-1 animate-fadeIn transition-opacity duration-150">
          {/* Weekday Column Headers: S M T W T F S */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {DOW_HEADERS.map((h, i) => (
              <span
                key={`${h}-${i}`}
                className="text-[10px] font-bold text-[var(--text-muted)] uppercase py-0.5"
              >
                {h}
              </span>
            ))}
          </div>

          {/* 42 Calendar Day Cells */}
          <div className="grid grid-cols-7 gap-0.5 place-items-center">
            {calendarCells.map((cell, idx) => {
              const isSelected = cell.type === 'current' && dayOfMonth === cell.day;
              const isToday =
                isCurrentMonthThisMonth &&
                cell.type === 'current' &&
                today.getDate() === cell.day;

              return (
                <button
                  key={`${cell.type}-${cell.day}-${idx}`}
                  type="button"
                  onClick={() => handleCellClick(cell)}
                  className={cn(
                    'size-7 sm:size-7.5 rounded-full flex items-center justify-center text-[11px] font-mono transition-all duration-150 cursor-pointer relative',
                    // Selected state: glowing circular highlight matching reference
                    isSelected &&
                      'border-2 border-indigo-500 bg-gradient-to-br from-indigo-500/25 to-violet-500/30 text-indigo-300 font-bold shadow-[0_0_10px_rgba(99,102,241,0.35)] scale-105 z-10 ring-2 ring-indigo-500/30',
                    // Today state (unselected): subtle dashed border
                    !isSelected &&
                      isToday &&
                      'border border-dashed border-indigo-400 text-indigo-400 font-bold',
                    // Current month normal days
                    !isSelected &&
                      !isToday &&
                      cell.type === 'current' &&
                      'text-[var(--text-primary)] hover:bg-indigo-500/10 hover:text-indigo-300 hover:scale-110 active:scale-95',
                    // Previous / Next overflow days (faded)
                    cell.type !== 'current' &&
                      'text-[var(--text-muted)] opacity-30 hover:opacity-80 hover:bg-indigo-500/10 hover:text-indigo-400'
                  )}
                >
                  <span>{cell.day}</span>
                  {isToday && !isSelected && (
                    <span className="absolute bottom-0.5 size-1 rounded-full bg-indigo-500 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 2. Months Grid View ──────────────────────────────────────── */}
      {viewMode === 'months' && (
        <div className="py-1 animate-fadeIn space-y-1.5 transition-opacity duration-150">
          <div className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
            Select Month for {year}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {MONTH_SHORT.map((m, idx) => {
              const isCurrent = month === idx;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSelectMonth(idx)}
                  className={cn(
                    'py-2 px-2.5 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer text-center',
                    isCurrent
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs scale-102'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-indigo-500/15 hover:text-indigo-300 border border-[var(--border-subtle)] hover:scale-102'
                  )}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 3. Years Grid View (3 Columns x 7 Rows) ─────────────────── */}
      {viewMode === 'years' && (
        <div className="py-0.5 animate-fadeIn space-y-1.5 transition-opacity duration-150">
          <div className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">
            Select Year
          </div>
          <div className="grid grid-cols-3 gap-1 max-h-44 overflow-y-auto p-0.5">
            {yearList.map((y) => {
              const isCurrent = y === year;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => handleSelectYear(y)}
                  className={cn(
                    'py-1.5 px-2 rounded-full text-[11px] font-mono font-bold transition-all duration-150 cursor-pointer text-center',
                    isCurrent
                      ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs scale-105'
                      : 'text-[var(--text-secondary)] hover:bg-indigo-500/15 hover:text-indigo-300 hover:scale-105 active:scale-95'
                  )}
                >
                  {y}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Quick Day Presets & Status Footer ────────────────────────── */}
      <div className="pt-1.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 text-[11px] text-indigo-400 font-semibold">
          <Check size={12} className="text-indigo-400" />
          <span>
            Triggers on the{' '}
            <strong className="font-mono text-[var(--text-primary)]">
              {dayOfMonth}
              {getOrdinalSuffix(dayOfMonth)}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1">
          {[
            { label: '1st', val: 1 },
            { label: '15th', val: 15 },
            { label: `Last (${daysInCurrentMonth}th)`, val: daysInCurrentMonth },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.val)}
              className={cn(
                'px-2 py-0.5 rounded-md border text-[9px] font-bold transition-all duration-150 cursor-pointer',
                dayOfMonth === preset.val
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white border-indigo-500 shadow-2xs font-bold scale-105'
                  : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-indigo-300 hover:border-indigo-500/40 hover:bg-indigo-500/5'
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
