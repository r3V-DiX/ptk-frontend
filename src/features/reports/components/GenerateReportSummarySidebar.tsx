// Path: src/features/reports/components/GenerateReportSummarySidebar.tsx
// Authoritative Report Summary Sidebar Card for Generate Report Modal (Matching media_1787587862016.jpg)

'use client';

import React from 'react';
import { Globe, Clock, Send, Info, FileText, FileSpreadsheet, Code2, ShieldAlert, Layers, Building2 } from 'lucide-react';
import type { ReportFormat, ReportTemplate, ReportSeverityFilter } from '../types';
import type { Scan } from '@/features/scans/services/scans.service';
import { relativeTime } from '@/lib/utils/time';
import { getPresetInfo } from '@/app/dashboard/reports/shared';

interface GenerateReportSummarySidebarProps {
  selectedScan: Scan | null;
  selectedFormat: ReportFormat;
  selectedTemplate?: ReportTemplate | string;
  selectedSeverity?: string;
  includeEvidence?: boolean;
  clientName?: string;
}

const FORMAT_META: Record<ReportFormat, { label: string; icon: React.ElementType; color: string; bg: string; border: string }> = {
  html: { label: 'HTML Interactive', icon: Globe, color: 'text-violet-500', bg: 'bg-violet-500/10', border: 'border-violet-500/20' },
  pdf:  { label: 'PDF Document',     icon: FileText, color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
  docx: { label: 'Word (DOCX)',      icon: FileText, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  csv:  { label: 'CSV Data',          icon: FileSpreadsheet, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  json: { label: 'JSON Payload',      icon: Code2, color: 'text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
};

export function GenerateReportSummarySidebar({
  selectedScan,
  selectedFormat,
  selectedTemplate = 'technical_v2',
  selectedSeverity = 'All',
  includeEvidence = true,
  clientName,
}: GenerateReportSummarySidebarProps) {
  const formatMeta = FORMAT_META[selectedFormat] || FORMAT_META.html;
  const FormatIcon = formatMeta.icon;
  const preset = selectedScan ? getPresetInfo(selectedScan.preset ?? undefined, selectedScan.tools || []) : null;

  const templateLabel =
    selectedTemplate === 'executive_summary'
      ? 'Executive Summary'
      : selectedTemplate === 'compliance'
      ? 'Compliance & Audit'
      : 'Technical Assessment';

  return (
    <div className="space-y-2.5">
      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
        Report Summary
      </h3>

      {/* 1. Selected Scan Card */}
      <div className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1.5 shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="size-7.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shrink-0 shadow-2xs">
            <Globe size={15} strokeWidth={2.2} />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Selected Scan
            </span>
            <span className="font-bold text-xs text-[var(--text-primary)] truncate block" title={selectedScan?.target || 'None'}>
              {selectedScan ? selectedScan.target : 'No scan selected'}
            </span>
            {selectedScan && (
              <span className="text-[10px] text-[var(--text-muted)] block">
                {preset?.label || 'Quick Check'}
              </span>
            )}
          </div>
        </div>

        {selectedScan && (
          <div className="pt-1.5 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-[10px] font-medium text-emerald-500">
            <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span>Completed {relativeTime(selectedScan.completed_at || selectedScan.created_at)}</span>
          </div>
        )}
      </div>

      {/* 2. Deliverable Format & Template Card */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-2 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div className={`size-7.5 rounded-lg border flex items-center justify-center shrink-0 shadow-2xs ${formatMeta.bg} ${formatMeta.border} ${formatMeta.color}`}>
            <FormatIcon size={15} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Deliverable Format
            </span>
            <span className="font-bold text-xs text-[var(--text-primary)] block">
              {formatMeta.label}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2 text-[10.5px]">
          <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Layers size={12} className="text-indigo-400 shrink-0" />
            <span className="truncate" title={templateLabel}>{templateLabel}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <ShieldAlert size={12} className="text-amber-400 shrink-0" />
            <span className="truncate">{selectedSeverity === 'All' ? 'All Findings' : `≥ ${selectedSeverity}`}</span>
          </div>
        </div>

        {clientName && clientName.trim() && (
          <div className="pt-1.5 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
            <Building2 size={11} className="text-violet-400 shrink-0" />
            <span className="truncate font-medium text-[var(--text-secondary)]">Client: {clientName.trim()}</span>
          </div>
        )}
      </div>

      {/* 3. Estimated Generation Time Card */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-0.5 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="size-6 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Clock size={13} strokeWidth={2.2} />
          </div>
          <div>
            <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Estimated Generation Time
            </span>
            <span className="font-bold text-xs text-[var(--text-primary)] block">
              ~ 1–2 minutes
            </span>
          </div>
        </div>
        <p className="text-[9.5px] text-[var(--text-muted)] m-0 leading-tight pl-8">
          Actual time may vary based on data volume.
        </p>
      </div>

      {/* 4. Delivery Method Card */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-0.5 shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="size-6 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
            <Send size={13} strokeWidth={2.2} />
          </div>
          <div>
            <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Delivery Method
            </span>
            <span className="font-bold text-xs text-[var(--text-primary)] block">
              Download
            </span>
          </div>
        </div>
        <p className="text-[9.5px] text-[var(--text-muted)] m-0 leading-tight pl-8">
          You will be able to download the report once generated.
        </p>
      </div>

      {/* 5. Info Box */}
      <div className="p-2.5 sm:p-3 rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.04] space-y-1 text-xs text-[var(--text-secondary)] shadow-2xs">
        <div className="flex items-center gap-1.5 text-indigo-400 font-bold text-[11px]">
          <Info size={13} className="shrink-0" />
          <span>Info</span>
        </div>
        <p className="text-[10px] leading-relaxed text-[var(--text-muted)] m-0">
          The report will be generated from completed scan data without performing a new scan.
        </p>
      </div>
    </div>
  );
}
