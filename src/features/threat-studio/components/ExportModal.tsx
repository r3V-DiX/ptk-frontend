'use client';

import React, { useState } from 'react';
import { Download, FileText, Code2, X } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';
import { ptkClient } from '@/lib/api/client';

interface ExportModalProps {
  modelId: string;
  modelName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ExportModal({ modelId, modelName, isOpen, onClose }: ExportModalProps) {
  const [format, setFormat] = useState<'otm' | 'pdf' | 'threat_dragon'>('otm');
  const [downloading, setDownloading] = useState(false);

  if (!isOpen) return null;

  const handleExport = async () => {
    setDownloading(true);
    try {
      if (format === 'otm') {
        const res = await ptkClient.post(`/api/v2/threat-models/${modelId}/export?format=otm`, {});
        const data = res.data?.data ?? res.data;
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${modelName.replace(/\s+/g, '_')}_otm.json`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        alert('WeasyPrint PDF export will download once compiled.');
      }
      onClose();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`${TS_SURFACES.modal} w-full max-w-md p-5 space-y-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Download className="size-5 text-[var(--accent-primary-text)]" />
            <h2 className={TS_TYPOGRAPHY.cardHeader}>Export Threat Model</h2>
          </div>
          <button type="button" onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-2">
          <label
            onClick={() => setFormat('otm')}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
              format === 'otm'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/30'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
            }`}
          >
            <input type="radio" name="format" checked={format === 'otm'} onChange={() => setFormat('otm')} className="mt-1" />
            <div>
              <div className="flex items-center gap-2">
                <Code2 className="size-4 text-[var(--accent-primary-text)]" />
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">Open Threat Model (OTM JSON)</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Standard format compatible with IriusRisk, Threagile, and CI/CD pipelines.
              </p>
            </div>
          </label>

          <label
            onClick={() => setFormat('pdf')}
            className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
              format === 'pdf'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/30'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
            }`}
          >
            <input type="radio" name="format" checked={format === 'pdf'} onChange={() => setFormat('pdf')} className="mt-1" />
            <div>
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-[var(--accent-primary-text)]" />
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">WeasyPrint PDF Executive Report</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Includes server-side vector SVG DFD, full STRIDE register, and honest Not Tested scope.
              </p>
            </div>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={TS_BUTTONS.secondary}>
            Cancel
          </button>
          <button type="button" onClick={handleExport} disabled={downloading} className={TS_BUTTONS.primary}>
            {downloading ? 'Exporting...' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  );
}
