'use client';

/**
 * src/features/reports/components/ReportFilters.tsx
 *
 * Advanced Filters popover panel (Chunk 6). Supports filtering by:
 *   - Report Status (QUEUED | RUNNING | READY | FAILED | BLOCKED)
 *   - Report Format (PDF | HTML | DOCX | CSV | JSON)
 *   - Generated Date (Any time | Today | Last 7 days | Last 30 days | Custom range)
 *
 * Implements draft-vs-applied state so selecting options inside the popover
 * does not trigger server requests until "Apply" is clicked.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Filter, X, Check, RotateCcw } from 'lucide-react';
import type { ReportStatus, ReportFormat } from '../types';

export type DatePreset = 'any' | 'today' | '7d' | '30d' | 'custom';

export interface ReportFilterValues {
  status?: ReportStatus;
  format?: ReportFormat;
  datePreset: DatePreset;
  customFrom?: string; // YYYY-MM-DD
  customTo?: string;   // YYYY-MM-DD
}

export interface ReportFiltersProps {
  status?: ReportStatus;
  format?: ReportFormat;
  dateFrom?: string;
  dateTo?: string;
  onApply: (filters: {
    status?: ReportStatus;
    format?: ReportFormat;
    dateFrom?: string;
    dateTo?: string;
  }) => void;
  onReset: () => void;
  activeCount: number;
}

const STATUS_OPTIONS: { key: ReportStatus | 'all'; label: string; dotColor?: string }[] = [
  { key: 'all',     label: 'All Statuses' },
  { key: 'READY',   label: 'Ready',   dotColor: 'var(--status-success)' },
  { key: 'RUNNING', label: 'Running', dotColor: 'var(--status-info)' },
  { key: 'QUEUED',  label: 'Queued',  dotColor: 'var(--text-muted)' },
  { key: 'FAILED',  label: 'Failed',  dotColor: 'var(--sev-critical-dot)' },
  { key: 'BLOCKED', label: 'Blocked', dotColor: 'var(--warning-text)' },
];

const FORMAT_OPTIONS: { key: ReportFormat | 'all'; label: string }[] = [
  { key: 'all',  label: 'All Formats' },
  { key: 'pdf',  label: 'PDF Document' },
  { key: 'html', label: 'HTML Interactive' },
  { key: 'docx', label: 'Word (DOCX)' },
  { key: 'csv',  label: 'CSV Data' },
  { key: 'json', label: 'JSON Payload' },
];

const DATE_PRESET_OPTIONS: { key: DatePreset; label: string }[] = [
  { key: 'any',    label: 'Any time' },
  { key: 'today',  label: 'Today' },
  { key: '7d',     label: 'Last 7 days' },
  { key: '30d',    label: 'Last 30 days' },
  { key: 'custom', label: 'Custom range' },
];

export function computeDateRange(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string,
  referenceDate: Date = new Date()
): { dateFrom?: string; dateTo?: string } {
  if (preset === 'any') return {};

  const now = new Date(referenceDate);

  if (preset === 'today') {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0));
    return { dateFrom: start.toISOString() };
  }

  if (preset === '7d') {
    const start = new Date(now.getTime() - 7 * 86_400_000);
    return { dateFrom: start.toISOString() };
  }

  if (preset === '30d') {
    const start = new Date(now.getTime() - 30 * 86_400_000);
    return { dateFrom: start.toISOString() };
  }

  if (preset === 'custom') {
    const res: { dateFrom?: string; dateTo?: string } = {};
    if (customFrom) {
      const fromD = new Date(`${customFrom}T00:00:00.000Z`);
      if (!isNaN(fromD.getTime())) res.dateFrom = fromD.toISOString();
    }
    if (customTo) {
      const toD = new Date(`${customTo}T23:59:59.999Z`);
      if (!isNaN(toD.getTime())) res.dateTo = toD.toISOString();
    }
    return res;
  }

  return {};
}

export function ReportFilters({
  status,
  format,
  dateFrom,
  dateTo,
  onApply,
  onReset,
  activeCount,
}: ReportFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Draft state inside popover
  const [draftStatus, setDraftStatus] = useState<ReportStatus | undefined>(status);
  const [draftFormat, setDraftFormat] = useState<ReportFormat | undefined>(format);
  const [draftPreset, setDraftPreset] = useState<DatePreset>('any');
  const [draftCustomFrom, setDraftCustomFrom] = useState('');
  const [draftCustomTo, setDraftCustomTo] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  const handleToggleOpen = () => {
    if (!isOpen) {
      // Sync drafts on open
      setDraftStatus(status);
      setDraftFormat(format);
      if (dateFrom || dateTo) {
        setDraftPreset('custom');
        setDraftCustomFrom(dateFrom ? dateFrom.slice(0, 10) : '');
        setDraftCustomTo(dateTo ? dateTo.slice(0, 10) : '');
      } else {
        setDraftPreset('any');
        setDraftCustomFrom('');
        setDraftCustomTo('');
      }
      setDateError(null);
    }
    setIsOpen((prev) => !prev);
  };

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleApply = () => {
    if (draftPreset === 'custom' && draftCustomFrom && draftCustomTo) {
      if (draftCustomFrom > draftCustomTo) {
        setDateError('"From" date must be earlier than or equal to "To" date.');
        return;
      }
    }
    setDateError(null);

    const dateRange = computeDateRange(draftPreset, draftCustomFrom, draftCustomTo);

    onApply({
      status: draftStatus,
      format: draftFormat,
      dateFrom: dateRange.dateFrom,
      dateTo: dateRange.dateTo,
    });
    setIsOpen(false);
  };

  const handleResetDraft = () => {
    setDraftStatus(undefined);
    setDraftFormat(undefined);
    setDraftPreset('any');
    setDraftCustomFrom('');
    setDraftCustomTo('');
    setDateError(null);
    onReset();
  };

  return (
    <div className="relative" ref={popoverRef}>
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label="Filter reports"
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer shadow-2xs whitespace-nowrap ${
          activeCount > 0
            ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-border)] font-bold'
            : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-default)]'
        }`}
      >
        <Filter size={13} className={activeCount > 0 ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-mono font-bold bg-[var(--accent-primary)] text-white">
            {activeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Filter Reports"
          className="absolute right-0 sm:right-0 left-auto top-full mt-1.5 w-[310px] sm:w-[360px] rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl z-50 p-4 animate-fadeUp max-h-[85vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <Filter size={14} className="text-[var(--accent-primary)]" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
                Filter Reports
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1 rounded-md"
              aria-label="Close filter panel"
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-4 py-3 text-xs">
            {/* Status Filter */}
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
                Report Status
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((opt) => {
                  const isSelected = (draftStatus ?? 'all') === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDraftStatus(opt.key === 'all' ? undefined : (opt.key as ReportStatus))}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] font-bold shadow-2xs'
                          : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        {opt.dotColor && (
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: opt.dotColor }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </div>
                      {isSelected && <Check size={12} className="shrink-0 text-[var(--accent-primary)]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Format Filter */}
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
                Format Artifact
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {FORMAT_OPTIONS.map((opt) => {
                  const isSelected = (draftFormat ?? 'all') === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDraftFormat(opt.key === 'all' ? undefined : (opt.key as ReportFormat))}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary)] font-bold shadow-2xs'
                          : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && <Check size={12} className="shrink-0 text-[var(--accent-primary)]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Generated Date Filter */}
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
                Generated Date
              </label>
              <div className="flex flex-wrap gap-1 mb-2">
                {DATE_PRESET_OPTIONS.map((opt) => {
                  const isSelected = draftPreset === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDraftPreset(opt.key)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] font-bold'
                          : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {draftPreset === 'custom' && (
                <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2 mt-2">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <label className="block text-[10px] text-[var(--text-muted)] font-mono uppercase mb-0.5">
                        From
                      </label>
                      <input
                        type="date"
                        value={draftCustomFrom}
                        onChange={(e) => setDraftCustomFrom(e.target.value)}
                        aria-label="Filter from date"
                        className="w-full h-7 px-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-[10px] text-[var(--text-muted)] font-mono uppercase mb-0.5">
                        To
                      </label>
                      <input
                        type="date"
                        value={draftCustomTo}
                        onChange={(e) => setDraftCustomTo(e.target.value)}
                        aria-label="Filter to date"
                        className="w-full h-7 px-2 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  </div>
                  {dateError && (
                    <div className="text-[10px] text-[var(--sev-critical-text)] font-semibold leading-tight">
                      {dateError}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] gap-2">
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border-none bg-transparent cursor-pointer transition-colors"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-default)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white cursor-pointer shadow-xs transition-colors"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
