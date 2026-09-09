// Path: src/features/reports/components/GenerateReportModal.tsx
// Authoritative Pentoolkit V2 Generate Report Modal (Matching Reference UI media_1787587862016.jpg)

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  Check,
  Loader2,
  Filter,
  Eye,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Globe,
} from 'lucide-react';
import { listScans, type Scan } from '@/features/scans/services/scans.service';
import { useGenerateReport } from '../hooks/use-generate-report';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { relativeTime } from '@/lib/utils/time';
import { getPresetInfo } from '@/app/dashboard/reports/shared';
import { GenerateReportFormatCards } from './GenerateReportFormatCards';
import { GenerateReportSummarySidebar } from './GenerateReportSummarySidebar';
import type { ReportFormat } from '../types';

export interface GenerateReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialScanId?: string;
  initialFormat?: ReportFormat;
}

const SEVERITY_OPTIONS = ['All', 'Critical', 'High', 'Medium', 'Low', 'Info'] as const;

export function GenerateReportModal({
  isOpen,
  onClose,
  onSuccess,
  initialScanId,
  initialFormat,
}: GenerateReportModalProps) {
  const { success: toastSuccess, error: toastError } = useToast();
  const [scans, setScans] = useState<Scan[]>([]);
  const [isLoadingScans, setIsLoadingScans] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScanId, setSelectedScanId] = useState<string>(initialScanId || '');
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>(initialFormat || 'html');

  // Options state
  const [selectedTemplate, setSelectedTemplate] = useState<'technical' | 'executive_summary' | 'compliance'>('technical');
  const [clientName, setClientName] = useState<string>('');
  const [includeExecSummary, setIncludeExecSummary] = useState(true);
  const [includeRemediation, setIncludeRemediation] = useState(true);
  const [includeScreenshots, setIncludeScreenshots] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('All');
  const [scanPage, setScanPage] = useState(1);
  const SCANS_PER_PAGE = 5;

  // Entitlements
  const { isEntitled: pdfAllowed } = useEntitlement('reports.export_pdf');
  const { isEntitled: csvAllowed } = useEntitlement('reports.export_csv');

  const { mutateAsync: generate, isPending: isGenerating } = useGenerateReport();

  useEffect(() => {
    if (!isOpen) return;

    if (initialScanId) {
      setSelectedScanId(initialScanId);
    }
    if (initialFormat) {
      setSelectedFormat(initialFormat);
    }

    let mounted = true;
    (async () => {
      setIsLoadingScans(true);
      try {
        const res = await listScans({ limit: 100, status: 'completed' });
        if (mounted) {
          const list = res.items || [];
          setScans(list);
          if (list.length > 0 && !initialScanId && !selectedScanId) {
            setSelectedScanId(list[0].id);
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
  }, [isOpen, initialScanId, initialFormat]);

  const filteredScans = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return scans;
    return scans.filter((s) => s.target.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));
  }, [scans, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredScans.length / SCANS_PER_PAGE));
  const currentScans = useMemo(() => {
    const start = (scanPage - 1) * SCANS_PER_PAGE;
    return filteredScans.slice(start, start + SCANS_PER_PAGE);
  }, [filteredScans, scanPage]);

  const selectedScan = useMemo(() => {
    return scans.find((s) => s.id === selectedScanId) || (scans.length > 0 ? scans[0] : null);
  }, [scans, selectedScanId]);

  // Clean, truncated pagination list
  const paginationPages = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (scanPage <= 3) {
      return [1, 2, 3, 4];
    }
    if (scanPage >= totalPages - 2) {
      return [totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
    }
    return [scanPage - 1, scanPage, scanPage + 1];
  }, [totalPages, scanPage]);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!selectedScanId) {
      toastError('Please select a scan to generate a report for.');
      return;
    }

    try {
      await generate({
        scanId: selectedScanId,
        format: selectedFormat,
        options: {
          template: selectedTemplate,
          min_severity: selectedSeverity.toLowerCase() as any,
          include_evidence: includeScreenshots,
          include_exec_summary: includeExecSummary,
          include_remediation: includeRemediation,
          client_name: clientName.trim() || undefined,
        },
      });
      toastSuccess(`Report generation started for ${selectedFormat.toUpperCase()}.`);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      toastError(e?.error?.detail ?? e?.message ?? 'Report generation failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/75 backdrop-blur-md animate-fadeIn overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Generate Report"
        className="w-full max-w-5xl rounded-3xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col my-auto max-h-[85vh]"
      >
        {/* ── Modal Header ── */}
        <div className="flex items-start justify-between px-5 sm:px-6 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
              Generate Report
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
              Create a security assessment deliverable from a completed scan.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-elevated)] transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Step Tracker Progress Bar ── */}
        <div className="px-5 sm:px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center gap-4 text-xs font-semibold text-[var(--text-muted)] overflow-x-auto shrink-0">
          <div className="flex items-center gap-2 text-indigo-400 shrink-0">
            <span className="size-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
              1
            </span>
            <span className="font-bold text-[var(--text-primary)]">Select Completed Scan</span>
          </div>

          <div className="h-px w-8 bg-[var(--border-default)] shrink-0" />

          <div className="flex items-center gap-2 text-[var(--text-secondary)] shrink-0">
            <span className="size-5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] flex items-center justify-center text-[10px] font-bold">
              2
            </span>
            <span>Choose Deliverable Format</span>
          </div>

          <div className="h-px w-8 bg-[var(--border-default)] shrink-0" />

          <div className="flex items-center gap-2 text-[var(--text-secondary)] shrink-0">
            <span className="size-5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] flex items-center justify-center text-[10px] font-bold">
              3
            </span>
            <span>Report Options</span>
          </div>
        </div>

        {/* ── Modal Body (2-Column Grid) ── */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ── LEFT COLUMN (8 Cols) ── */}
          <div className="lg:col-span-8 space-y-4">
            {/* 1. Select Completed Scan Section */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setScanPage(1);
                    }}
                    placeholder="Search scans by target or ID..."
                    className="w-full h-8 pl-8.5 pr-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-indigo-500 transition"
                  />
                </div>
                <button
                  type="button"
                  className="h-8 px-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer shadow-2xs"
                >
                  <Filter size={13} />
                </button>
              </div>

              {/* Scans Table Container */}
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="py-2 px-3 w-8"></th>
                      <th className="py-2 px-3">Scan / Target</th>
                      <th className="py-2 px-3">Scan Type</th>
                      <th className="py-2 px-3 text-center">Findings</th>
                      <th className="py-2 px-3">Profile</th>
                      <th className="py-2 px-3 text-right">Completed &darr;</th>
                      <th className="py-2 px-3 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {isLoadingScans ? (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-[var(--text-muted)]">
                          <Loader2 size={15} className="animate-spin inline mr-2" />
                          <span>Loading scans...</span>
                        </td>
                      </tr>
                    ) : currentScans.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-[var(--text-muted)]">
                          No completed scans found.
                        </td>
                      </tr>
                    ) : (
                      currentScans.map((s) => {
                        const isSelected = selectedScanId === s.id;
                        const preset = getPresetInfo(s.preset ?? undefined, s.tools || []);
                        return (
                          <tr
                            key={s.id}
                            onClick={() => setSelectedScanId(s.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-indigo-500/[0.08] hover:bg-indigo-500/[0.12]'
                                : 'hover:bg-[var(--bg-elevated)]'
                            }`}
                          >
                            <td className="py-2 px-3 text-center">
                              <div className={`size-3.5 rounded-full border flex items-center justify-center ${
                                isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-[var(--border-default)] bg-[var(--bg-card)]'
                              }`}>
                                {isSelected && <div className="size-1.5 rounded-full bg-white" />}
                              </div>
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-2">
                                <div className="size-6 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                                  <Globe size={12} strokeWidth={2} />
                                </div>
                                <span className="font-bold text-[var(--text-primary)] truncate max-w-[130px]">
                                  {s.target}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-[var(--text-secondary)] text-[11px]">
                              {s.schedule_id ? 'Scheduled' : 'Quick Check'}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-center text-[var(--text-primary)]">
                              {s.findings_count ?? 0}
                            </td>
                            <td className="py-2 px-3 text-[var(--text-muted)] truncate max-w-[90px] text-[11px]">
                              {preset.label || 'Default Profile'}
                            </td>
                            <td className="py-2 px-3 text-right text-[var(--text-muted)] font-mono text-[11px]">
                              {relativeTime(s.completed_at || s.created_at)}
                            </td>
                            <td className="py-2 px-3 text-center">
                              {isSelected && (
                                <div className="size-4 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                                  <Check size={10} strokeWidth={3} />
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Clean Pagination Bar */}
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-0.5">
                <span>
                  Showing {filteredScans.length > 0 ? (scanPage - 1) * SCANS_PER_PAGE + 1 : 0} to{' '}
                  {Math.min(filteredScans.length, scanPage * SCANS_PER_PAGE)} of {filteredScans.length} completed scans
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={scanPage === 1}
                    onClick={() => setScanPage((p) => Math.max(1, p - 1))}
                    className="p-1 rounded-lg border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronLeft size={12} />
                  </button>
                  {paginationPages.map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setScanPage(pageNum)}
                      className={`size-5.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        scanPage === pageNum
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={scanPage === totalPages}
                    onClick={() => setScanPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1 rounded-lg border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                  >
                    <ChevronRight size={12} />
                  </button>
                </div>
              </div>
            </div>

            {/* 2. Choose Deliverable Format Section */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <span className="size-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
                  2
                </span>
                <span>Choose Deliverable Format</span>
              </div>

              <GenerateReportFormatCards
                selectedFormat={selectedFormat}
                onSelectFormat={setSelectedFormat}
                pdfAllowed={pdfAllowed}
                csvAllowed={csvAllowed}
              />
            </div>

            {/* 3. Report Options Section */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <span className="size-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold">
                  3
                </span>
                <span>Report Options</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Toggles Column */}
                <div className="space-y-2">
                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <span className="font-semibold text-[var(--text-primary)] text-xs">Include executive summary</span>
                    <input
                      type="checkbox"
                      checked={includeExecSummary}
                      onChange={(e) => setIncludeExecSummary(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4.5 bg-[var(--border-default)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-600 relative"></div>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <span className="font-semibold text-[var(--text-primary)] text-xs">Include remediation mapping</span>
                    <input
                      type="checkbox"
                      checked={includeRemediation}
                      onChange={(e) => setIncludeRemediation(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4.5 bg-[var(--border-default)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-600 relative"></div>
                  </label>

                  <label className="flex items-center justify-between cursor-pointer select-none">
                    <span className="font-semibold text-[var(--text-primary)] text-xs">Include screenshots</span>
                    <input
                      type="checkbox"
                      checked={includeScreenshots}
                      onChange={(e) => setIncludeScreenshots(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4.5 bg-[var(--border-default)] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-indigo-600 relative"></div>
                  </label>
                </div>

                {/* Severity Filter & Branding Column */}
                <div className="space-y-2">
                  <div className="space-y-1">
                    <span className="font-semibold text-[var(--text-secondary)] text-[11px]">Severity threshold</span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {SEVERITY_OPTIONS.map((sev) => {
                        const isSelected = selectedSeverity === sev;
                        return (
                          <button
                            key={sev}
                            type="button"
                            onClick={() => setSelectedSeverity(sev)}
                            className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold transition cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-2xs'
                                : 'border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {sev}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <span className="font-semibold text-[var(--text-secondary)] text-[11px]">Report template</span>
                      <div className="relative">
                        <select
                          value={selectedTemplate}
                          onChange={(e) => setSelectedTemplate(e.target.value as any)}
                          className="w-full h-7.5 pl-2.5 pr-7 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-medium text-[var(--text-primary)] appearance-none cursor-pointer outline-none focus:border-indigo-500"
                        >
                          <option value="technical">Technical Assessment</option>
                          <option value="executive_summary">Executive Summary</option>
                          <option value="compliance">Compliance & Audit</option>
                        </select>
                        <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="font-semibold text-[var(--text-secondary)] text-[11px]">Client / Org branding</span>
                      <input
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. Acme Corp (optional)"
                        maxLength={100}
                        className="w-full h-7.5 px-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── RIGHT COLUMN (4 Cols) ── */}
          <div className="lg:col-span-4 sticky top-0">
            <GenerateReportSummarySidebar
              selectedScan={selectedScan}
              selectedFormat={selectedFormat}
              selectedTemplate={selectedTemplate}
              selectedSeverity={selectedSeverity}
              includeEvidence={includeScreenshots}
              clientName={clientName}
            />
          </div>
        </div>

        {/* ── Modal Bottom Action Footer ── */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => {
                if (selectedScanId) {
                  window.open(`/dashboard/scans/${selectedScanId}`, '_blank');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              <Eye size={13} className="text-indigo-400" />
              <span>Preview Sample</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={!selectedScanId || isGenerating}
            className="inline-flex items-center gap-2 px-5 sm:px-6 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 shadow-md shadow-indigo-500/25 active:scale-[0.98] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGenerating ? (
              <Loader2 size={14} className="animate-spin text-white" />
            ) : (
              <FileText size={14} className="text-white" />
            )}
            <span className="text-white font-bold">{isGenerating ? 'Generating...' : 'Generate Deliverable'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
