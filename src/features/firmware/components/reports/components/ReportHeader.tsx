'use client';

import React from 'react';
import { FileText, Printer, Archive, X } from 'lucide-react';

interface ReportHeaderProps {
  deviceTitle: string;
  auditId: string;
  downloadingBundle: boolean;
  onPrint: () => void;
  onDownloadBundle: () => void;
  onClose: () => void;
}

export function ReportHeader({
  deviceTitle,
  auditId,
  downloadingBundle,
  onPrint,
  onDownloadBundle,
  onClose,
}: ReportHeaderProps) {
  return (
    <div className="p-4 sm:p-6 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
      {/* Title & Audit info */}
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25 shrink-0 mt-0.5 sm:mt-0">
          <FileText size={20} strokeWidth={2.4} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-xl font-bold text-[var(--text-primary)] tracking-tight truncate m-0">
              Executive Security Report
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              OFFICIAL AUDIT DELIVERABLE
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono truncate m-0 mt-0.5">
            {deviceTitle} • Audit ID: {auditId.slice(0, 16)}...
          </p>
        </div>
      </div>

      {/* Header Actions */}
      <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-all cursor-pointer shadow-2xs"
          title="Print or Save as PDF"
        >
          <Printer size={13} />
          <span>Print / PDF</span>
        </button>

        <button
          type="button"
          onClick={onDownloadBundle}
          disabled={downloadingBundle}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono font-bold rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transition-all shadow-md shadow-purple-600/20 cursor-pointer disabled:opacity-50"
          title="Download Complete Deliverable ZIP Bundle"
        >
          <Archive size={13} className={downloadingBundle ? 'animate-spin' : ''} />
          <span>Deliverable Bundle (ZIP)</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          title="Close modal (Esc)"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
