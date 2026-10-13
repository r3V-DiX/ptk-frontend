// Path: src/features/reports/components/GenerateReportModal.tsx
// Modernized 2-Step Pentoolkit V2 Generate Report Modal with Live Progress Tracker

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Search,
  Check,
  Loader2,
  FileText,
  ChevronLeft,
  ChevronRight,
  Globe,
  Download,
  Sparkles,
} from 'lucide-react';
import { listScans, type Scan } from '@/features/scans/services/scans.service';
import { useGenerateReport } from '../hooks/use-generate-report';
import { useReportProgress } from '../hooks/use-report-progress';
import { downloadReport } from '../services/reports.service';
import { useEntitlement } from '@/features/entitlements/hooks/use-organization-policy';
import { useToast } from '@/contexts/toast-context';
import { relativeTime } from '@/lib/utils/time';
import { getPresetInfo } from '@/app/dashboard/reports/shared';
import { ReportDeliverableTypeCards } from './ReportDeliverableTypeCards';
import { GenerateReportFormatCards } from './GenerateReportFormatCards';
import { GenerateReportSummarySidebar } from './GenerateReportSummarySidebar';
import { logger } from '@/lib/utils/logger';
import type { ReportFormat, ReportTemplate } from '../types';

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
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>(initialFormat || 'pdf');

  // Wizard active step: 1 = Target & Deliverable Type, 2 = Customization & Format, 3 = Generating/Complete
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Deliverable options
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate>('technical_v2');
  const [clientName, setClientName] = useState<string>('');
  const [includeExecSummary, setIncludeExecSummary] = useState(true);
  const [includeRemediation, setIncludeRemediation] = useState(true);
  const [includeScreenshots, setIncludeScreenshots] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('All');
  const [scanPage, setScanPage] = useState(1);
  const SCANS_PER_PAGE = 4;

  // In-flight generation tracking
  const [generationTriggered, setGenerationTriggered] = useState(false);
  const [readyScanId, setReadyScanId] = useState<string | null>(null);

  // Entitlements
  const { isEntitled: pdfAllowed } = useEntitlement('reports.export_pdf');
  const { isEntitled: csvAllowed } = useEntitlement('reports.export_csv');

  const [mounted, setMounted] = useState(false);

  const { mutateAsync: generate, isPending: isGenerating } = useGenerateReport();

  // Progress Tracker Hook
  const {
    stage: progressStage,
    percent: progressPercent,
    message: progressMessage,
    reset: resetProgress,
  } = useReportProgress(selectedScanId, generationTriggered);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && currentStep !== 3) onClose();
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, currentStep, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(1);
      setGenerationTriggered(false);
      setReadyScanId(null);
      resetProgress();
      return;
    }

    if (initialScanId) {
      setSelectedScanId(initialScanId);
      setCurrentStep(2);
    } else {
      setCurrentStep(1);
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
        logger.error('Failed to load completed scans', { err });
      } finally {
        if (mounted) setIsLoadingScans(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [isOpen, initialScanId, initialFormat, resetProgress, selectedScanId]);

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

  if (!isOpen) return null;

  const handleStartGeneration = async () => {
    if (!selectedScanId) {
      toastError('Please select a scan to generate a report for.');
      return;
    }

    setCurrentStep(3);
    setGenerationTriggered(true);

    try {
      await generate({
        scanId: selectedScanId,
        format: selectedFormat,
        options: {
          template: selectedTemplate,
          min_severity: selectedSeverity.toLowerCase(),
          include_evidence: includeScreenshots,
          include_exec_summary: includeExecSummary,
          include_remediation: includeRemediation,
          client_name: clientName.trim() || undefined,
        },
      });
      setReadyScanId(selectedScanId);
      onSuccess();
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      toastError(e?.error?.detail ?? e?.message ?? 'Report generation failed');
    }
  };

  const handleDownloadReady = async () => {
    if (!selectedScanId) return;
    try {
      await downloadReport(selectedScanId, selectedFormat);
      toastSuccess(`${selectedFormat.toUpperCase()} deliverable downloaded!`);
      onClose();
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      toastError(e?.error?.detail ?? e?.message ?? 'Download failed');
    }
  };

  const isDone = progressStage === 'done' || readyScanId != null;

  if (!isOpen || !mounted || typeof document === 'undefined') return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/45 dark:bg-black/60 backdrop-blur-xs animate-fadeIn overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && currentStep !== 3) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Generate Deliverable"
        className="w-full max-w-5xl rounded-3xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-card)] shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Sparkles size={14} />
              </span>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                Generate Security Deliverable
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
              Create an executive or technical report package from completed assessment telemetry.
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

        {/* 2-Step Navigation Tracker */}
        <div className="px-6 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex items-center gap-4 text-xs font-semibold overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => currentStep !== 3 && setCurrentStep(1)}
            disabled={currentStep === 3}
            className={`flex items-center gap-2 cursor-pointer border-none bg-transparent transition ${
              currentStep === 1 ? 'text-indigo-400 font-bold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className={`size-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
              currentStep === 1 ? 'bg-indigo-600 text-white' : 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]'
            }`}>
              1
            </span>
            <span>Target &amp; Deliverable Type</span>
          </button>

          <div className="h-px w-8 bg-[var(--border-default)] shrink-0" />

          <button
            type="button"
            onClick={() => currentStep !== 3 && selectedScanId && setCurrentStep(2)}
            disabled={currentStep === 3 || !selectedScanId}
            className={`flex items-center gap-2 cursor-pointer border-none bg-transparent transition ${
              currentStep === 2 ? 'text-indigo-400 font-bold' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className={`size-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
              currentStep === 2 ? 'bg-indigo-600 text-white' : 'bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]'
            }`}>
              2
            </span>
            <span>Format &amp; Customization</span>
          </button>

          {currentStep === 3 && (
            <>
              <div className="h-px w-8 bg-[var(--border-default)] shrink-0" />
              <div className="flex items-center gap-2 text-indigo-400 font-bold">
                <span className="size-5 rounded-full bg-indigo-600 text-white flex items-center justify-center text-[10px] font-bold animate-pulse">
                  3
                </span>
                <span>Generating Deliverable</span>
              </div>
            </>
          )}
        </div>

        {/* Modal Main Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* ── STEP 1: TARGET HOST & DELIVERABLE TYPE ── */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Deliverable Type Cards */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    1. Choose Deliverable Objective
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Tailored presentation &amp; technical depth
                  </span>
                </div>
                <ReportDeliverableTypeCards
                  selectedTemplate={selectedTemplate}
                  onSelectTemplate={setSelectedTemplate}
                />
              </div>

              {/* Target Scan Picker */}
              <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    2. Select Assessment Target
                  </span>
                  <div className="relative w-64">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setScanPage(1);
                      }}
                      placeholder="Search targets or IDs..."
                      className="w-full h-7.5 pl-7.5 pr-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                {/* Scans List Table */}
                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        <th className="py-2.5 px-3.5 w-8"></th>
                        <th className="py-2.5 px-3">Target Assessment</th>
                        <th className="py-2.5 px-3">Assessment Profile</th>
                        <th className="py-2.5 px-3 text-center">Findings</th>
                        <th className="py-2.5 px-3 text-right">Finished</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {isLoadingScans ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                            <Loader2 size={16} className="animate-spin inline mr-2 text-indigo-400" />
                            <span>Loading assessment telemetry…</span>
                          </td>
                        </tr>
                      ) : currentScans.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                            No completed assessments found.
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
                              <td className="py-2.5 px-3.5 text-center">
                                <div className={`size-4 rounded-full border flex items-center justify-center ${
                                  isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-[var(--border-default)] bg-[var(--bg-card)]'
                                }`}>
                                  {isSelected && <div className="size-1.5 rounded-full bg-white" />}
                                </div>
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="size-6.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                                    <Globe size={13} strokeWidth={2} />
                                  </div>
                                  <div>
                                    <div className="font-bold text-xs text-[var(--text-primary)]">
                                      {s.target}
                                    </div>
                                    <div className="text-[10px] text-[var(--text-muted)] font-mono">
                                      {s.id.slice(0, 16)}…
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                                  {preset.label || 'Default'}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono font-bold text-center text-[var(--text-primary)]">
                                {s.findings_count ?? 0}
                              </td>
                              <td className="py-2.5 px-3 text-right text-[var(--text-muted)] font-mono text-[11px]">
                                {relativeTime(s.completed_at || s.created_at)}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-1">
                    <span>Page {scanPage} of {totalPages}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={scanPage === 1}
                        onClick={() => setScanPage((p) => Math.max(1, p - 1))}
                        className="p-1 rounded-lg border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronLeft size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={scanPage === totalPages}
                        onClick={() => setScanPage((p) => Math.min(totalPages, p + 1))}
                        className="p-1 rounded-lg border border-[var(--border-default)] hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                      >
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── STEP 2: FORMAT & CUSTOMIZATION ── */}
          {currentStep === 2 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Formats & Toggles */}
              <div className="lg:col-span-8 space-y-6">
                {/* Format Selection Cards */}
                <div className="space-y-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Deliverable Format
                  </span>
                  <GenerateReportFormatCards
                    selectedFormat={selectedFormat}
                    onSelectFormat={setSelectedFormat}
                    pdfAllowed={pdfAllowed}
                    csvAllowed={csvAllowed}
                  />
                </div>

                {/* Customization Options */}
                <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Report Parameters &amp; Branding
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        Client / Organization Branding
                      </span>
                      <input
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. Acme Corporation (optional)"
                        maxLength={80}
                        className="w-full h-8 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        Minimum Severity Threshold
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {SEVERITY_OPTIONS.map((sev) => {
                          const isSelected = selectedSeverity === sev;
                          return (
                            <button
                              key={sev}
                              type="button"
                              onClick={() => setSelectedSeverity(sev)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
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
                  </div>

                  {/* Toggles */}
                  <div className="pt-2 space-y-2 text-xs">
                    <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                      <span className="font-semibold text-[var(--text-primary)]">Include executive summary section</span>
                      <input
                        type="checkbox"
                        checked={includeExecSummary}
                        onChange={(e) => setIncludeExecSummary(e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                      <span className="font-semibold text-[var(--text-primary)]">Include remediation guidance &amp; code fixes</span>
                      <input
                        type="checkbox"
                        checked={includeRemediation}
                        onChange={(e) => setIncludeRemediation(e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] cursor-pointer">
                      <span className="font-semibold text-[var(--text-primary)]">Include exploit evidence &amp; screenshots</span>
                      <input
                        type="checkbox"
                        checked={includeScreenshots}
                        onChange={(e) => setIncludeScreenshots(e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Right Column: Dynamic Summary */}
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
          )}

          {/* ── STEP 3: LIVE PROGRESS TRACKER CHECKLIST ── */}
          {currentStep === 3 && (
            <div className="p-8 max-w-xl mx-auto space-y-6 text-center animate-fadeIn">
              <div className="space-y-2">
                <div className={`size-14 rounded-2xl flex items-center justify-center mx-auto shadow-md ${
                  isDone
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-emerald-500/10'
                    : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-indigo-500/10'
                }`}>
                  {isDone ? (
                    <Check size={28} strokeWidth={2.6} />
                  ) : (
                    <Loader2 size={28} className="animate-spin text-indigo-500" />
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                  {isDone ? 'Deliverable Ready!' : 'Generating Assessment Report…'}
                </h3>
                <p className="text-xs text-[var(--text-muted)] m-0">
                  {isDone
                    ? 'Your security report has been generated and is ready for export.'
                    : (progressMessage || 'Compiling vulnerability metrics and rendering styled deliverable…')}
                </p>
              </div>

              {/* Real-time Checklist Cards */}
              <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-3 text-left shadow-xs">
                {[
                  {
                    label: 'Snapshot scan telemetry & findings',
                    done: progressPercent >= 30 || isDone,
                    active: progressPercent > 0 && progressPercent < 30,
                  },
                  {
                    label: 'Compute severity distribution & charts',
                    done: progressPercent >= 60 || isDone,
                    active: progressPercent >= 30 && progressPercent < 60,
                  },
                  {
                    label: `Render ${selectedFormat.toUpperCase()} deliverable template`,
                    done: progressPercent >= 90 || isDone,
                    active: progressPercent >= 60 && progressPercent < 90,
                  },
                  {
                    label: 'Finalize package & presign storage artifact',
                    done: isDone,
                    active: progressPercent >= 90 && !isDone,
                  },
                ].map((step, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <div className={`size-5 rounded-full flex items-center justify-center shrink-0 ${
                      step.done
                        ? 'bg-emerald-500 text-white'
                        : step.active
                        ? 'bg-indigo-600 text-white animate-pulse'
                        : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-muted)]'
                    }`}>
                      {step.done ? (
                        <Check size={11} strokeWidth={3} />
                      ) : step.active ? (
                        <Loader2 size={10} className="animate-spin" />
                      ) : (
                        <span className="text-[10px] font-bold">{idx + 1}</span>
                      )}
                    </div>
                    <span className={`font-medium ${step.done ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'}`}>
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>

              {/* Direct Actions Upon Completion */}
              {isDone && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDownloadReady}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 shadow-md shadow-emerald-500/25 transition cursor-pointer"
                  >
                    <Download size={14} />
                    <span>Download {selectedFormat.toUpperCase()} Now</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-default)] transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={currentStep === 3 && !isDone}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>

            {currentStep === 2 && (
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                <ChevronLeft size={13} />
                <span>Back to Target</span>
              </button>
            )}
          </div>

          {currentStep === 1 && (
            <button
              type="button"
              disabled={!selectedScanId}
              onClick={() => setCurrentStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-indigo-500/20"
            >
              <span>Next: Customize Deliverable</span>
              <ChevronRight size={13} />
            </button>
          )}

          {currentStep === 2 && (
            <button
              type="button"
              onClick={handleStartGeneration}
              disabled={isGenerating}
              className="inline-flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 shadow-md shadow-indigo-500/25 active:scale-[0.98] transition cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileText size={14} />
              )}
              <span>Build Deliverable</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
