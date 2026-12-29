'use client';
// Path: src/features/pqc/components/PqcExportButtons.tsx

import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { pqcApi } from '../api';
import type { PqcExportFormat } from '../types';
import { extractApiError } from '@/lib/utils/api-error';

interface PqcExportButtonsProps {
  projectId: string;
  scanId: string;
  compact?: boolean;
  onError?: (msg: string) => void;
}

const EXPORT_FORMATS: { format: PqcExportFormat; label: string }[] = [
  { format: 'pdf', label: 'Executive PDF' },
  { format: 'docx', label: 'Word Report' },
  { format: 'xlsx', label: 'Spreadsheet (XLSX)' },
  { format: 'csv', label: 'CSV Register' },
  { format: 'cbom', label: 'CBOM (CycloneDX)' },
  { format: 'sarif', label: 'SARIF' },
];

export function PqcExportButtons({ projectId, scanId, compact = false, onError }: PqcExportButtonsProps) {
  const [downloading, setDownloading] = useState<PqcExportFormat | null>(null);

  const handleDownload = async (format: PqcExportFormat) => {
    setDownloading(format);
    try {
      await pqcApi.downloadScanExport(projectId, scanId, format);
    } catch (err) {
      const msg = extractApiError(err, `Failed to export ${format.toUpperCase()}.`);
      onError?.(msg);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {EXPORT_FORMATS.map(({ format, label }) => (
        <button
          key={format}
          type="button"
          disabled={downloading !== null}
          onClick={() => handleDownload(format)}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-semibold transition-all cursor-pointer disabled:opacity-50 ${
            compact ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-xs'
          }`}
        >
          <Download size={compact ? 11 : 13} className={downloading === format ? 'animate-bounce text-indigo-700 dark:text-indigo-400' : 'text-[var(--text-muted)]'} />
          <span>{downloading === format ? 'Exporting...' : compact ? format.toUpperCase() : label}</span>
        </button>
      ))}
    </div>
  );
}
