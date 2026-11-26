'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ArrowSquareOut, Clock } from '@phosphor-icons/react';
import { Finding, formatDate, findingsAPI, type RemediationResult } from '@/features/findings/services/findings.service';
import { FindingDetailModalHeader, FindingDetailTab } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { extractReferencesAndResources } from './detail/finding-references';
import { FindingOverviewTab } from './detail/FindingOverviewTab';
import { FindingRemediationTab } from './detail/FindingRemediationTab';
import { FindingEvidenceTab } from './detail/FindingEvidenceTab';
import { FindingReferencesTab } from './detail/FindingReferencesTab';
import { FindingExploitIntelTab } from './detail/FindingExploitIntelTab';
import { ExploitCodeModal } from '@/features/exploits/components/ExploitCodeModal';
import { type ExploitItem } from '@/features/exploits/services/exploits.service';
import { generateCurlCommand } from '@/lib/utils/curl-reproducer';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
  findingsList?: Finding[];
  onNavigateFinding?: (finding: Finding) => void;
  /** Optional context shown above the tab content (e.g. which target a bulk finding belongs to). */
  scopeBanner?: React.ReactNode;
}

export default function FindingDetailModal({
  finding,
  onClose,
  onStatusChange,
  findingsList,
  onNavigateFinding,
  scopeBanner,
}: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);
  const [activeTab, setActiveTab] = useState<FindingDetailTab>('overview');
  const [selectedExploit, setSelectedExploit] = useState<ExploitItem | null>(null);
  const trapRef = useFocusTrap(true);
  const titleId = 'finding-modal-title';

  const raw = finding.ai_remediation as Record<string, unknown> | null;
  const existingRemediation =
    raw && !raw.__error__
      ? (raw as unknown as RemediationResult)
      : null;

  const [liveRemediation, setLiveRemediation] = useState<RemediationResult | null>(existingRemediation || null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamingTokens, setStreamingTokens] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync internal state when navigating between findings (React official pattern)
  const [prevFindingId, setPrevFindingId] = useState(finding.id);
  if (finding.id !== prevFindingId) {
    setPrevFindingId(finding.id);
    setCurrentStatus(finding.status);
    setStatusError(null);
    setSaveOk(false);
    setLiveRemediation(existingRemediation || null);
    setIsStreaming(false);
    setStreamError(null);
    setStreamingTokens('');
  }

  // Abort any in-flight stream when finding changes or component unmounts
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [finding.id]);

  // Trigger on-demand AI Remediation Stream
  const handleGenerateAiRemediation = useCallback(async (force = false) => {
    if (isStreaming) return;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsStreaming(true);
    setStreamError(null);
    setStreamingTokens('');

    try {
      let accumulated = '';
      await findingsAPI.streamRemediation(
        finding.id,
        {
          onToken: (tok) => {
            if (controller.signal.aborted) return;
            accumulated += tok;
            setStreamingTokens(accumulated);
          },
          onComplete: (rem) => {
            if (controller.signal.aborted) return;
            setLiveRemediation(rem as RemediationResult);
            setIsStreaming(false);
            setStreamingTokens('');
          },
          onError: async (errMsg) => {
            if (controller.signal.aborted) return;
            try {
              const fallbackRem = await findingsAPI.getRemediation(finding.id);
              if (!controller.signal.aborted && fallbackRem) {
                setLiveRemediation(fallbackRem as RemediationResult);
                setIsStreaming(false);
                setStreamingTokens('');
                return;
              }
            } catch {
              // fallback failed
            }
            setStreamError(errMsg);
            setIsStreaming(false);
          },
        },
        controller.signal,
        { force }
      );
    } catch (err: unknown) {
      if (!controller.signal.aborted && (err as Error)?.name !== 'AbortError') {
        try {
          const fallbackRem = await findingsAPI.getRemediation(finding.id);
          if (!controller.signal.aborted && fallbackRem) {
            setLiveRemediation(fallbackRem as RemediationResult);
            setIsStreaming(false);
            setStreamingTokens('');
            return;
          }
        } catch {
          // ignore
        }
        setStreamError((err as Error)?.message || 'Failed to stream remediation');
      }
      setIsStreaming(false);
    }
  }, [finding.id, isStreaming]);

  const references = useMemo(() => extractReferencesAndResources(finding), [finding]);
  const curlCmd = useMemo(() => generateCurlCommand(finding), [finding]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (findingsList && onNavigateFinding) {
        const targetEl = e.target as HTMLElement;
        const tag = targetEl?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || targetEl?.isContentEditable) return;

        const idx = findingsList.findIndex((f) => f.id === finding.id);
        if (e.key === 'ArrowLeft' && idx > 0) {
          onNavigateFinding(findingsList[idx - 1]);
        } else if (e.key === 'ArrowRight' && idx !== -1 && idx < findingsList.length - 1) {
          onNavigateFinding(findingsList[idx + 1]);
        }
      }
    };
    window.addEventListener('keydown', handler);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', handler);
    };
  }, [onClose, finding.id, findingsList, onNavigateFinding]);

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

  const hasRemediationLoaded = Boolean(
    existingRemediation && (
      existingRemediation.what_it_means ||
      (existingRemediation.steps && existingRemediation.steps.length > 0) ||
      existingRemediation.verify ||
      existingRemediation.text
    )
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[1000] bg-slate-950/60 dark:bg-black/75 backdrop-blur-[4px] flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      style={{ zIndex: 1000 }}
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl overflow-hidden flex flex-col shadow-2xl animate-fadeUp font-sans"
        style={{
          height: 'min(90vh, 860px)',
          maxHeight: 'min(90vh, 860px)',
        }}
      >
        <FindingDetailModalHeader
          titleId={titleId}
          finding={finding}
          currentStatus={currentStatus}
          updating={updating}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          referencesCount={references.length}
          hasEvidence={!!finding.evidence}
          hasAiRemediation={hasRemediationLoaded}
          onClose={onClose}
          onStatusChange={handleStatusChange}
          onOpenInvestigation={openInFindingsWorkspace}
          findingsList={findingsList}
          onNavigateFinding={onNavigateFinding}
        />

        <div
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4 bg-[var(--bg-primary)] overscroll-contain"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border-default) transparent',
          }}
        >
          {scopeBanner}

          {activeTab === 'overview' && (
            <FindingOverviewTab
              finding={finding}
              existingRemediation={liveRemediation || existingRemediation}
              currentStatus={currentStatus}
              onStatusChange={handleStatusChange}
              updating={updating}
              onOpenRemediationTab={() => setActiveTab('remediation')}
            />
          )}

          {activeTab === 'remediation' && (
            <FindingRemediationTab
              finding={finding}
              remediation={liveRemediation || existingRemediation}
              isStreaming={isStreaming}
              streamError={streamError}
              onGenerateRemediation={handleGenerateAiRemediation}
              streamingTokens={streamingTokens}
            />
          )}

          {activeTab === 'evidence' && (
            <FindingEvidenceTab finding={finding} curlCmd={curlCmd} />
          )}

          {activeTab === 'exploits' && (
            <FindingExploitIntelTab
              finding={finding}
              onSelectExploit={(exp) => setSelectedExploit(exp)}
              onOpenRemediationTab={() => setActiveTab('remediation')}
            />
          )}

          {activeTab === 'references' && <FindingReferencesTab references={references} />}

          {statusError && <ErrorRetryBanner error={statusError} compact showRequestId={false} />}

          {saveOk && currentStatus === 'fixed' && (
            <div className="p-3.5 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-center justify-between gap-3 flex-wrap shadow-2xs">
              <span className="text-xs sm:text-sm text-[var(--status-success)] font-semibold">
                Marked as fixed — re-scan target to verify remediation.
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
                  className="px-3 py-1.5 text-xs font-bold rounded-lg text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-5 sm:px-6 py-3 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between flex-shrink-0 flex-wrap gap-3 select-none">
          <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5">
              <Clock size={13} className="text-[var(--text-muted)]" />
              <span>Created {formatDate(finding.created_at)}</span>
              {finding.updated_at && <span>· Updated {formatDate(finding.updated_at)}</span>}
            </div>

            <span className="text-[var(--border-strong)] hidden sm:inline">|</span>

            <button
              type="button"
              onClick={openInFindingsWorkspace}
              className="inline-flex items-center gap-1.5 bg-transparent border-none text-[var(--accent-primary-text)] hover:underline text-xs font-semibold cursor-pointer p-0 transition-colors"
            >
              <ArrowSquareOut size={13} weight="bold" />
              <span>Open in Investigation Console</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[var(--text-muted)] hidden sm:inline">
              Press <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[10px]">Esc</kbd> to close
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-semibold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Exploit PoC Code Modal Viewer */}
      {selectedExploit && (
        <ExploitCodeModal
          exploit={selectedExploit}
          onClose={() => setSelectedExploit(null)}
        />
      )}
    </div>,
    document.body
  );
}
export { FindingDetailModal };
