'use client';

import React from 'react';
import { Package, ExternalLink, Download } from 'lucide-react';

interface ReportFooterProps {
  downloading: Record<string, boolean>;
  onDownload: (format: 'html' | 'cyclonedx' | 'spdx') => void;
}

export function ReportFooter({ downloading, onDownload }: ReportFooterProps) {
  return (
    <div className="p-4 sm:p-5 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-2">
        <Package size={14} className="text-[var(--text-muted)] shrink-0" />
        <span className="text-xs font-mono font-medium text-[var(--text-secondary)]">
          Standalone Audit Deliverables:
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => onDownload('html')}
          disabled={downloading.html}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-600/30 border border-indigo-200 dark:border-indigo-500/30 hover:border-indigo-300 dark:hover:border-indigo-500/60 rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
          title="Download standalone executive HTML summary"
        >
          <ExternalLink size={13} className={downloading.html ? 'animate-spin' : ''} />
          <span>Executive HTML</span>
        </button>

        <button
          type="button"
          onClick={() => onDownload('cyclonedx')}
          disabled={downloading.cyclonedx}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-white bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 border border-emerald-200 dark:border-emerald-500/30 hover:border-emerald-300 dark:hover:border-emerald-500/60 rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
          title="Download CycloneDX 1.5 JSON SBOM"
        >
          <Download size={13} className={downloading.cyclonedx ? 'animate-spin' : ''} />
          <span>CycloneDX 1.5</span>
        </button>

        <button
          type="button"
          onClick={() => onDownload('spdx')}
          disabled={downloading.spdx}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-sky-700 dark:text-sky-300 hover:text-sky-900 dark:hover:text-white bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-600/30 border border-sky-200 dark:border-sky-500/30 hover:border-sky-300 dark:hover:border-sky-500/60 rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
          title="Download SPDX 2.3 JSON SBOM"
        >
          <Download size={13} className={downloading.spdx ? 'animate-spin' : ''} />
          <span>SPDX 2.3</span>
        </button>
      </div>
    </div>
  );
}
