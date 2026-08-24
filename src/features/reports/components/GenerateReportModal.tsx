'use client';

/**
 * src/features/reports/components/GenerateReportModal.tsx
 *
 * Modal workflow for initiating asynchronous report generation.
 * Allows user to:
 *   1. Search and select from completed scans in the workspace.
 *   2. Select desired format (HTML, PDF, DOCX, CSV, JSON) with entitlement checks.
 *   3. Triggers useGenerateReport mutation and initiates lifecycle tracking.
 */

import React, { useState, useEffect } from 'react';
import { X, Search, FileText, Check, Lock, AlertCircle, Loader2 } from 'lucide-react';
import { listScans, type Scan } from '@/features/scans/services/scans.service';
import { useGenerateReport } from '../hooks/use-generate-report';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { relativeTime } from '@/lib/utils/time';
import { getPresetInfo } from '@/app/dashboard/reports/shared';
import type { ReportFormat } from '../types';

export interface GenerateReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormatOption {
  format: ReportFormat;
  label: string;
  desc: string;
  featureKey?: string;
  badge?: string;
}

const FORMAT_OPTIONS: FormatOption[] = [
  { format: 'html', label: 'HTML Interactive', desc: 'Full interactive vulnerability report with insights' },
  { format: 'pdf',  label: 'PDF Document',     desc: 'Print-ready executive summary & technical breakdown', featureKey: 'reports.export_pdf' },
  { format: 'docx', label: 'Word (DOCX)',      desc: 'Editable document for customer deliverables' },
  { format: 'csv',  label: 'CSV Data',          desc: 'Raw spreadsheet of all findings and metadata', featureKey: 'reports.export_csv' },
  { format: 'json', label: 'JSON Payload',      desc: 'Machine-readable structured vulnerability export' },
];

export function GenerateReportModal({ isOpen, onClose, onSuccess }: GenerateReportModalProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [scans, setScans] = useState<Scan[]>([]);
  const [isLoadingScans, setIsLoadingScans] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScanId, setSelectedScanId] = useState<string>('');
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>('html');

  // Entitlements
  const { isEntitled: pdfAllowed } = useEntitlement('reports.export_pdf');
  const { isEntitled: csvAllowed } = useEntitlement('reports.export_csv');

  const { mutateAsync: generate, isPending: isGenerating } = useGenerateReport();

  useEffect(() => {
    if (!isOpen) return;

    let mounted = true;
    (async () => {
      setIsLoadingScans(true);
      try {
        const res = await listScans({ limit: 50, status: 'completed' });
        if (mounted) {
          setScans(res.items || []);
          if (res.items && res.items.length > 0 && !selectedScanId) {
            setSelectedScanId(res.items[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load completed scans:', err);
      } finally {
        if (mounted) setIsLoadingScans(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [isOpen, selectedScanId]);

  if (!isOpen) return null;

  const filteredScans = scans.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return s.target.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
  });

  const handleGenerate = async () => {
    if (!selectedScanId) {
      toastError('Please select a scan to generate a report for.');
      return;
    }

    try {
      await generate({ scanId: selectedScanId, format: selectedFormat });
      toastSuccess(`Report generation started for ${selectedFormat.toUpperCase()}.`);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      toastError(e?.error?.detail ?? e?.message ?? 'Report generation failed');
    }
  };

  const isFormatLocked = (opt: FormatOption) => {
    if (opt.format === 'pdf') return !pdfAllowed;
    if (opt.format === 'csv') return !csvAllowed;
    return false;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Generate Report"
        className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-scaleUp"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center">
              <FileText size={16} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] m-0">Generate Report</h2>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">
                Create a security assessment deliverable for a completed scan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded-md transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* 1. Select Completed Scan */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              1. Select Completed Scan
            </label>

            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                <Search size={14} />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scans by target or ID..."
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] outline-none"
              />
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] divide-y divide-[var(--border-subtle)]">
              {isLoadingScans ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                  <Loader2 size={14} className="animate-spin" />
                  <span>Loading completed scans...</span>
                </div>
              ) : filteredScans.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                  {searchQuery ? 'No completed scans match your search.' : 'No completed scans available.'}
                </div>
              ) : (
                filteredScans.map((s) => {
                  const isSelected = selectedScanId === s.id;
                  const preset = getPresetInfo(s.preset ?? undefined, s.tools || []);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedScanId(s.id)}
                      className={`w-full text-left p-3 flex items-center justify-between transition-colors cursor-pointer border-none ${
                        isSelected
                          ? 'bg-[var(--accent-subtle)] text-[var(--text-primary)]'
                          : 'bg-transparent hover:bg-[var(--bg-hover)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 mr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-[var(--text-primary)] truncate">
                            {s.target}
                          </span>
                          <span
                            className="text-[10px] font-medium px-1.5 py-0.2 rounded"
                            style={{ color: preset.color }}
                          >
                            {preset.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center gap-2">
                          <span>{s.findings_count ?? 0} findings</span>
                          <span>·</span>
                          <span>Completed {relativeTime(s.completed_at || s.created_at)}</span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center">
                            <Check size={12} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* 2. Select Deliverable Format */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              2. Select Deliverable Format
            </label>

            <div className="grid grid-cols-1 gap-2">
              {FORMAT_OPTIONS.map((opt) => {
                const locked = isFormatLocked(opt);
                const isSelected = selectedFormat === opt.format;

                return (
                  <button
                    key={opt.format}
                    type="button"
                    disabled={locked}
                    onClick={() => !locked && setSelectedFormat(opt.format)}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                      locked
                        ? 'opacity-50 cursor-not-allowed bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                        : isSelected
                        ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] shadow-2xs'
                        : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">{opt.label}</span>
                        {locked && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)] bg-[var(--bg-card)] px-1.5 py-0.5 rounded border border-[var(--border-subtle)]">
                            <Lock size={10} />
                            <span>Upgrade Required</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">{opt.desc}</p>
                    </div>

                    <div className="shrink-0 ml-2">
                      {isSelected && !locked && (
                        <div className="w-5 h-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center">
                          <Check size={12} />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isGenerating}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!selectedScanId || isGenerating}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-colors cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating && <Loader2 size={13} className="animate-spin" />}
            <span>{isGenerating ? 'Starting Generation...' : 'Generate Deliverable'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
