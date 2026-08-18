// src/components/findings/FindingDetailModal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Finding, formatDate } from '@/features/findings/services/findings.service';
import { useRouter } from 'next/navigation';
import { AIAnalysisPanel } from '@/components/investigation/AIAnalysisPanel';
import { FindingDetailModalHeader } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { Sparkle, ArrowSquareOut, Terminal } from '@phosphor-icons/react';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

export default function FindingDetailModal({ finding, onClose, onStatusChange }: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);
  const trapRef = useFocusTrap(true);
  const titleId = 'finding-modal-title';

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const existingRemediation =
    raw && !raw.__error__
      ? (raw as unknown as Parameters<typeof AIAnalysisPanel>[0]['initialData'])
      : null;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleStatusChange = async (newStatus: Finding['status']) => {
    if (updating || currentStatus === newStatus) return;
    setUpdating(true);
    setStatusError(null);
    setSaveOk(false);
    const result = await onStatusChange(finding.id, newStatus);
    if (result.success) {
      setCurrentStatus(newStatus);
      setSaveOk(true);
      if (newStatus !== 'fixed') setTimeout(() => setSaveOk(false), 2000);
    } else {
      setStatusError(result.error || 'Failed to update status');
    }
    setUpdating(false);
  };

  const openInFindingsWorkspace = () => {
    onClose();
    router.push(`/dashboard/findings?search=${encodeURIComponent(finding.title)}`);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl overflow-hidden flex flex-col shadow-2xl animate-fadeUp transition-all font-sans"
      >
        <FindingDetailModalHeader
          titleId={titleId}
          finding={finding}
          currentStatus={currentStatus}
          updating={updating}
          onClose={onClose}
          onStatusChange={handleStatusChange}
          onOpenInvestigation={openInFindingsWorkspace}
        />

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 flex flex-col gap-5 bg-[var(--bg-primary)]">
          {/* AI Remediation Section — Always Accessible */}
          <div className="p-4 sm:p-5 bg-[var(--bg-card)] border border-[var(--accent-border)] rounded-xl shadow-xs">
            <AIAnalysisPanel findingId={finding.id} initialData={existingRemediation} />
          </div>

          {/* Description */}
          {finding.description && (
            <div className="p-4 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl shadow-2xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 mb-2">
                Vulnerability Description
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-primary)] m-0">
                {finding.description}
              </p>
            </div>
          )}

          {/* Evidence */}
          {finding.evidence && (
            <div className="p-4 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl shadow-2xs">
              <div className="flex items-center gap-2 mb-2">
                <Terminal size={14} className="text-[var(--text-muted)]" />
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
                  Raw Evidence &amp; Proof of Concept
                </p>
              </div>
              <pre className="font-mono text-xs leading-relaxed p-3.5 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] whitespace-pre-wrap break-all overflow-x-auto m-0 max-h-56">
                {finding.evidence}
              </pre>
            </div>
          )}

          {/* Notes */}
          {finding.notes && (
            <div className="p-4 sm:p-5 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl shadow-2xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 mb-2">
                Analyst Notes
              </p>
              <p className="text-xs sm:text-sm leading-relaxed m-0 text-[var(--text-secondary)]">
                {finding.notes}
              </p>
            </div>
          )}

          {statusError && (
            <div className="flex items-center gap-2 p-3 text-xs font-semibold text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] rounded-xl">
              {statusError}
            </div>
          )}

          {saveOk && currentStatus === 'fixed' && (
            <div className="p-4 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs sm:text-sm text-[var(--status-success)] font-semibold">
                Marked as fixed — re-scan to verify remediation.
              </span>
              {finding.scan_info?.target && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(
                      `/dashboard/scans/new?target=${encodeURIComponent(finding.scan_info!.target!)}&preset=quick`
                    );
                  }}
                  className="px-3.5 py-1.5 text-xs font-bold rounded-lg text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="p-4 sm:px-6 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between flex-shrink-0 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-muted)]">
            <p className="m-0">
              Created: {formatDate(finding.created_at)}
              {finding.updated_at && <span> · Updated: {formatDate(finding.updated_at)}</span>}
            </p>
            <button
              type="button"
              onClick={openInFindingsWorkspace}
              className="inline-flex items-center gap-1 bg-transparent border-none text-[var(--accent-primary-text)] hover:underline text-xs font-bold cursor-pointer p-0"
            >
              <ArrowSquareOut size={13} />
              <span>Open in Investigation Console</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
