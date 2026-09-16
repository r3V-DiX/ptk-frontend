'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowSquareOut, Terminal, TextAlignLeft, Code } from '@phosphor-icons/react';
import { Finding, formatDate, findingsAPI, type RemediationResult } from '@/features/findings/services/findings.service';
import { FindingDetailModalHeader, FindingDetailTab } from './FindingDetailModalHeader';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { extractReferencesAndResources } from './detail/finding-references';
import { FindingCopyButton, FindingSection } from './detail/FindingCopyButton';
import { FindingOverviewTab } from './detail/FindingOverviewTab';
import { FindingRemediationTab } from './detail/FindingRemediationTab';
import { FindingReferencesTab } from './detail/FindingReferencesTab';
import { FindingExploitIntelTab } from './detail/FindingExploitIntelTab';
import { ExploitCodeModal } from '@/features/exploits/components/ExploitCodeModal';
import { type ExploitItem } from '@/features/exploits/services/exploits.service';
import { generateCurlCommand } from '@/lib/utils/curl-reproducer';

interface Props {
  finding: Finding;
  onClose: () => void;
  onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
  findingsList?: Finding[];
  onNavigateFinding?: (finding: Finding) => void;
}

export default function FindingDetailModal({
  finding,
  onClose,
  onStatusChange,
  findingsList,
  onNavigateFinding,
}: Props) {
  const router = useRouter();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(finding.status);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState(false);
  const [activeTab, setActiveTab] = useState<FindingDetailTab>('overview');
  const [wrapEvidence, setWrapEvidence] = useState(true);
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

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/50 dark:bg-black/65 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      style={{ zIndex: 1000 }}
    >
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-[var(--bg-primary)] border border-[var(--border-default)] rounded-2xl overflow-hidden flex flex-col shadow-2xl animate-fadeUp font-sans"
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
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4 bg-[var(--bg-primary)] overscroll-contain"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'var(--border-default) transparent',
          }}
        >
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
            <div className="flex flex-col gap-4">
              {/* 1-Click Terminal Reproduction when cURL command can be generated */}
              {curlCmd && (
                <FindingSection
                  icon={<Code size={14} weight="bold" />}
                  title="1-Click Terminal Reproduction"
                  action={<FindingCopyButton text={curlCmd} label="Copy cURL" />}
                  accent
                >
                  <pre
                    className="font-mono text-xs leading-relaxed p-3 bg-[var(--bg-elevated)] border border-[var(--accent-border)] rounded-lg text-[var(--accent-primary-text)] whitespace-pre-wrap break-all overflow-x-auto overflow-y-auto max-h-[160px] m-0"
                    style={{
                      scrollbarWidth: 'thin',
                      scrollbarColor: 'var(--accent-border) transparent',
                    }}
                  >
                    {curlCmd}
                  </pre>
                </FindingSection>
              )}

              {/* Raw Scanner Output & Evidence */}
              {finding.evidence ? (
                <FindingSection
                  icon={<Terminal size={14} weight="bold" />}
                  title="Raw Evidence & Proof of Concept"
                  action={
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setWrapEvidence((prev) => !prev)}
                        title={wrapEvidence ? 'Disable line wrap (enable horizontal scroll)' : 'Wrap long lines'}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-all cursor-pointer shadow-2xs ${
                          wrapEvidence
                            ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
                            : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-default)]'
                        }`}
                      >
                        <TextAlignLeft size={12} weight={wrapEvidence ? 'bold' : 'regular'} />
                        <span>{wrapEvidence ? 'Wrapped' : 'No Wrap'}</span>
                      </button>
                      <FindingCopyButton text={finding.evidence} label="Copy Full Evidence" />
                    </div>
                  }
                >
                  <pre
                    className={`font-mono text-xs leading-relaxed p-3 sm:p-4 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] overflow-x-auto overflow-y-auto m-0 max-h-[460px] sm:max-h-[520px] select-text transition-all ${
                      wrapEvidence ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                    }`}
                    style={{
                      scrollbarWidth: 'thin',
                      scrollbarColor: 'var(--border-strong) var(--bg-elevated)',
                    }}
                  >
                    {finding.evidence}
                  </pre>
                </FindingSection>
              ) : (
                <div className="p-8 text-center text-xs text-[var(--text-muted)] bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl">
                  No raw evidence or scanner trace recorded for this finding.
                </div>
              )}
            </div>
          )}

          {activeTab === 'exploits' && (
            <FindingExploitIntelTab
              finding={finding}
              onSelectExploit={(exp) => setSelectedExploit(exp)}
              onOpenRemediationTab={() => setActiveTab('remediation')}
            />
          )}

          {activeTab === 'references' && <FindingReferencesTab references={references} />}

          {statusError && (
            <div className="flex items-center gap-2 p-3 text-xs font-semibold text-[var(--sev-high-text)] bg-[var(--sev-high-bg)] border border-[var(--sev-high-border)] rounded-xl">
              {statusError}
            </div>
          )}

          {saveOk && currentStatus === 'fixed' && (
            <div className="p-3 rounded-xl bg-[var(--status-success-bg)] border border-[var(--status-success-border)] flex items-center justify-between gap-3 flex-wrap">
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
                  className="px-3 py-1.5 text-xs font-bold rounded-lg text-[var(--accent-primary-text)] bg-[var(--bg-card)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer whitespace-nowrap shadow-2xs"
                >
                  Re-scan target
                </button>
              )}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between flex-shrink-0 flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap text-xs text-[var(--text-muted)]">
            <p className="m-0">
              Created: {formatDate(finding.created_at)}
              {finding.updated_at && <span> · Updated: {formatDate(finding.updated_at)}</span>}
            </p>
            <button
              type="button"
              onClick={openInFindingsWorkspace}
              className="inline-flex items-center gap-1 bg-transparent border-none text-[var(--accent-primary-text)] hover:underline text-xs font-semibold cursor-pointer p-0"
            >
              <ArrowSquareOut size={13} />
              <span>Open in Investigation Console</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
          >
            Close
          </button>
        </div>
      </div>

      {/* Exploit PoC Code Modal Viewer */}
      {selectedExploit && (
        <ExploitCodeModal
          exploit={selectedExploit}
          onClose={() => setSelectedExploit(null)}
        />
      )}
    </div>
  );
}
