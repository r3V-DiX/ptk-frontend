'use client';

import React from 'react';
import { Trash2 } from 'lucide-react';

interface ScheduledScanDeleteCardProps {
  onDeleteClick: () => void;
}

export function ScheduledScanDeleteCard({ onDeleteClick }: ScheduledScanDeleteCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs p-4 sm:p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-0.5 min-w-0">
        <h4 className="text-xs font-semibold text-[var(--text-primary)] m-0">
          Delete Schedule
        </h4>
        <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
          Permanently terminate recurring dispatches. Historical scan runs remain preserved.
        </p>
      </div>
      <button
        type="button"
        onClick={onDeleteClick}
        className="h-8 px-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-red-500/30 text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-400 text-xs font-medium transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-1.5 shadow-2xs"
      >
        <Trash2 size={12} />
        <span>Delete</span>
      </button>
    </div>
  );
}
