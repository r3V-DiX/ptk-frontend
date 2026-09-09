// Path: src/features/reports/components/GenerateReportFormatCards.tsx
// Deliverable Format Selector Cards with authentic colored icons (Matching media_1787587862016.jpg)

'use client';

import React from 'react';
import { Globe, FileSpreadsheet, Code2, Check, Lock, FileText } from 'lucide-react';
import type { ReportFormat } from '../types';

export interface FormatCardOption {
  format: ReportFormat;
  label: string;
  desc: string;
  iconBg: string;
  iconBorder: string;
  iconColor: string;
  badge?: string;
  featureKey?: string;
  renderIcon: () => React.ReactNode;
}

export const FORMAT_CARD_OPTIONS: FormatCardOption[] = [
  {
    format: 'html',
    label: 'HTML Interactive',
    desc: 'Full interactive report with insights, charts & filtering.',
    iconBg: 'bg-violet-500/10',
    iconBorder: 'border-violet-500/25',
    iconColor: 'text-violet-500',
    badge: 'Recommended',
    renderIcon: () => <Globe size={18} strokeWidth={2.2} className="text-violet-500" />,
  },
  {
    format: 'pdf',
    label: 'PDF Document',
    desc: 'Print-ready executive summary & technical breakdown.',
    iconBg: 'bg-rose-500/10',
    iconBorder: 'border-rose-500/25',
    iconColor: 'text-rose-500',
    featureKey: 'reports.export_pdf',
    renderIcon: () => (
      <div className="relative flex items-center justify-center">
        <FileText size={18} strokeWidth={2.2} className="text-rose-500" />
        <span className="absolute -bottom-1 -right-1 text-[7px] font-black bg-rose-500 text-white px-0.5 rounded leading-none">
          PDF
        </span>
      </div>
    ),
  },
  {
    format: 'docx',
    label: 'Word (DOCX)',
    desc: 'Editable document for customer deliverables.',
    iconBg: 'bg-blue-500/10',
    iconBorder: 'border-blue-500/25',
    iconColor: 'text-blue-500',
    renderIcon: () => (
      <div className="relative flex items-center justify-center">
        <FileText size={18} strokeWidth={2.2} className="text-blue-500" />
        <span className="absolute -bottom-1 -right-1 text-[7px] font-black bg-blue-500 text-white px-0.5 rounded leading-none">
          DOC
        </span>
      </div>
    ),
  },
  {
    format: 'csv',
    label: 'CSV Data',
    desc: 'Raw spreadsheet of findings and metadata.',
    iconBg: 'bg-emerald-500/10',
    iconBorder: 'border-emerald-500/25',
    iconColor: 'text-emerald-500',
    featureKey: 'reports.export_csv',
    renderIcon: () => (
      <div className="relative flex items-center justify-center">
        <FileSpreadsheet size={18} strokeWidth={2.2} className="text-emerald-500" />
        <span className="absolute -bottom-1 -right-1 text-[7px] font-black bg-emerald-500 text-white px-0.5 rounded leading-none">
          CSV
        </span>
      </div>
    ),
  },
  {
    format: 'json',
    label: 'JSON Payload',
    desc: 'Machine-readable structured vulnerability export.',
    iconBg: 'bg-indigo-500/10',
    iconBorder: 'border-indigo-500/25',
    iconColor: 'text-indigo-400',
    renderIcon: () => (
      <div className="relative flex items-center justify-center">
        <Code2 size={18} strokeWidth={2.2} className="text-indigo-400" />
      </div>
    ),
  },
];

interface GenerateReportFormatCardsProps {
  selectedFormat: ReportFormat;
  onSelectFormat: (format: ReportFormat) => void;
  pdfAllowed: boolean;
  csvAllowed: boolean;
}

export function GenerateReportFormatCards({
  selectedFormat,
  onSelectFormat,
  pdfAllowed,
  csvAllowed,
}: GenerateReportFormatCardsProps) {
  const isLocked = (opt: FormatCardOption) => {
    if (opt.format === 'pdf' || opt.format === 'docx') return !pdfAllowed;
    if (opt.format === 'csv') return !csvAllowed;
    return false;
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
      {FORMAT_CARD_OPTIONS.map((opt) => {
        const locked = isLocked(opt);
        const isSelected = selectedFormat === opt.format;

        return (
          <button
            key={opt.format}
            type="button"
            disabled={locked}
            onClick={() => !locked && onSelectFormat(opt.format)}
            className={`relative p-3 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer min-h-[110px] group ${
              locked
                ? 'opacity-40 cursor-not-allowed bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                : isSelected
                ? 'bg-indigo-500/[0.07] border-indigo-500 shadow-sm ring-1 ring-indigo-500/30'
                : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
          >
            {/* Selected Checkmark Badge on Top Right */}
            {isSelected && !locked && (
              <div className="absolute top-2.5 right-2.5 size-4.5 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <Check size={11} strokeWidth={3} />
              </div>
            )}

            {/* Lock Badge if locked */}
            {locked && (
              <div className="absolute top-2.5 right-2.5 size-4.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] flex items-center justify-center">
                <Lock size={10} />
              </div>
            )}

            <div className="space-y-1.5">
              <div className={`size-8 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${opt.iconBg} ${opt.iconBorder}`}>
                {opt.renderIcon()}
              </div>

              <div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] m-0 leading-tight">
                  {opt.label}
                </h4>
                <p className="text-[10px] text-[var(--text-muted)] mt-0.5 m-0 leading-tight">
                  {opt.desc}
                </p>
              </div>
            </div>

            {/* Optional "Recommended" badge at bottom */}
            {opt.badge && (
              <div className="mt-1.5 pt-1 border-t border-[var(--border-subtle)]">
                <span className="inline-block text-[8.5px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.2 rounded">
                  {opt.badge}
                </span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
