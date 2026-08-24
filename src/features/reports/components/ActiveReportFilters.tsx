'use client';

/**
 * src/features/reports/components/ActiveReportFilters.tsx
 *
 * Removable filter chips rendered below the toolbar when non-default
 * advanced filters (status, format, date range) are active.
 */

import React from 'react';
import { X } from 'lucide-react';
import type { ReportStatus, ReportFormat } from '../types';

export interface ActiveReportFiltersProps {
  status?: ReportStatus;
  format?: ReportFormat;
  dateFrom?: string;
  dateTo?: string;
  onRemoveStatus: () => void;
  onRemoveFormat: () => void;
  onRemoveDate: () => void;
  onClearAll: () => void;
  className?: string;
}

const STATUS_LABELS: Record<ReportStatus, string> = {
  READY: 'Ready',
  RUNNING: 'Running',
  QUEUED: 'Queued',
  FAILED: 'Failed',
  BLOCKED: 'Blocked',
};

const FORMAT_LABELS: Record<ReportFormat, string> = {
  pdf: 'PDF',
  html: 'HTML',
  docx: 'DOCX',
  csv: 'CSV',
  json: 'JSON',
};

function formatDateChip(dateFrom?: string, dateTo?: string): string {
  if (dateFrom && dateTo) {
    return `${dateFrom.slice(0, 10)} to ${dateTo.slice(0, 10)}`;
  }
  if (dateFrom) {
    return `From ${dateFrom.slice(0, 10)}`;
  }
  if (dateTo) {
    return `Until ${dateTo.slice(0, 10)}`;
  }
  return 'Date range';
}

export function ActiveReportFilters({
  status,
  format,
  dateFrom,
  dateTo,
  onRemoveStatus,
  onRemoveFormat,
  onRemoveDate,
  onClearAll,
  className = '',
}: ActiveReportFiltersProps) {
  const hasDate = Boolean(dateFrom || dateTo);
  const chips: { id: string; label: string; onRemove: () => void }[] = [];

  if (status) {
    chips.push({
      id: 'status',
      label: `Status: ${STATUS_LABELS[status] ?? status}`,
      onRemove: onRemoveStatus,
    });
  }

  if (format) {
    chips.push({
      id: 'format',
      label: `Format: ${FORMAT_LABELS[format] ?? format.toUpperCase()}`,
      onRemove: onRemoveFormat,
    });
  }

  if (hasDate) {
    chips.push({
      id: 'date',
      label: `Generated: ${formatDateChip(dateFrom, dateTo)}`,
      onRemove: onRemoveDate,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className={`flex items-center gap-1.5 flex-wrap pt-1 ${className}`}>
      <span className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mr-1">
        Active Filters:
      </span>
      {chips.map((chip) => (
        <span
          key={chip.id}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] shadow-2xs animate-fadeIn"
        >
          <span>{chip.label}</span>
          <button
            type="button"
            onClick={chip.onRemove}
            aria-label={`Remove ${chip.label} filter`}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 rounded-full hover:bg-[var(--bg-hover)] cursor-pointer transition-colors"
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="text-xs font-semibold text-[var(--accent-primary)] hover:underline ml-1 cursor-pointer bg-transparent border-none p-0"
      >
        Clear filters
      </button>
    </div>
  );
}
