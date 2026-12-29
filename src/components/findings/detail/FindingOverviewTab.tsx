'use client';
// src/components/findings/detail/FindingOverviewTab.tsx
// 2-Column Responsive Finding Overview Layout matching the new design specification

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Tag as TagIcon,
  Layers,
  Sparkles,
  Copy,
  Check,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import type { Finding, RemediationResult } from '@/features/findings/services/findings.service';
import { formatDate, findingsAPI } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';
import { extractReferencesAndResources } from './finding-references';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';


interface Props {
  finding: Finding;
  existingRemediation?: RemediationResult | null;
  currentStatus?: Finding['status'];
  onStatusChange?: (status: Finding['status']) => void;
  updating?: boolean;
  onOpenRemediationTab?: () => void;
}

const STATUS_OPTIONS: { value: Finding['status']; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'fixed', label: 'Fixed' },
  { value: 'accepted_risk', label: 'Accepted Risk' },
  { value: 'false_positive', label: 'False Positive' },
];

/**
 * Clean all raw markdown, special characters, HTML entities, and formatting artifacts
 * into clean, readable plain text.
 */
/** CVSS version as declared by the finding's own vector prefix (e.g. "CVSS:4.0/..." → "4.0"); null when not stated. */
function cvssVersionFromVector(vector: string | null | undefined): string | null {
  if (typeof vector !== 'string') return null;
  const m = /^\s*CVSS:(\d+\.\d+)\//i.exec(vector);
  return m ? m[1] : null;
}

function cleanPlainString(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/_([^_]+)_/g, '$1')
    .replace(/[*_`~]+/g, '')
    .replace(/^[•\s]+/, '')
    .replace(/^[-*](?!\*)\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts important action title / label (to highlight in bold) and clean body text,
 * stripping all markdown syntax, rogue stars, backticks, and bullet characters.
 */
function cleanAndExtractStep(raw: string): { label: string; body: string } {
  if (!raw) return { label: '', body: '' };

  let str = raw.trim();
  // Strip bullet symbols safely without destroying leading markdown bold markers
  str = str.replace(/^[•\s]+/, '');
  str = str.replace(/^[-*](?!\*)\s*/, '');
  str = str.replace(/^\d+[\.\)]\s*/, '');
  str = str.replace(/^[•\s]+/, '');
  str = str.replace(/^[-*](?!\*)\s*/, '');
  str = str.trim();

  let label = '';
  let body = str;

  // Pattern 1: Step starts with **Label:** or **Label**:
  const boldPrefix = body.match(/^\*\*([^*]+?)\*\*([:\s]*[\s\S]*)$/);
  if (boldPrefix) {
    label = boldPrefix[1].replace(/[:\s]+$/, '').trim();
    body = (boldPrefix[2] || '').replace(/^[:\s]+/, '').trim();
  } else {
    // Pattern 2: Step starts with Label**: (orphan trailing **)
    const orphanBold = body.match(/^([A-Za-z0-9\s\/\-_]+)\*\*[:\s]*([\s\S]*)$/);
    if (orphanBold) {
      label = orphanBold[1].trim();
      body = (orphanBold[2] || '').replace(/^[:\s]+/, '').trim();
    } else {
      // Pattern 3: Step starts with concise action title "Action Title: rest" (2 to 40 chars)
      const colonPrefix = body.match(/^([A-Z][A-Za-z0-9\s\/\-_]{1,40}):\s+([\s\S]*)$/);
      if (colonPrefix) {
        label = colonPrefix[1].trim();
        body = colonPrefix[2].trim();
      }
    }
  }

  return {
    label: cleanPlainString(label),
    body: cleanPlainString(body),
  };
}

export function FindingOverviewTab({
  finding,
  existingRemediation,
  currentStatus = finding.status,
  onStatusChange,
  updating = false,
  onOpenRemediationTab,
}: Props) {
  const cleanDescription = (finding.description || '').trim();

  // AI Streaming Remediation State
  const [liveRemediation, setLiveRemediation] = useState<RemediationResult | null>(existingRemediation || null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [copiedSteps, setCopiedSteps] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Sync remediation when navigating between findings (React official pattern)
  const [prevFindingId, setPrevFindingId] = useState(finding.id);
  if (finding.id !== prevFindingId) {
    setPrevFindingId(finding.id);
    setLiveRemediation(existingRemediation || null);
    setIsStreaming(false);
    setStreamError(null);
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

    try {
      await findingsAPI.streamRemediation(
        finding.id,
        {
          onComplete: (rem) => {
            if (controller.signal.aborted) return;
            setLiveRemediation(rem as RemediationResult);
            setIsStreaming(false);
          },
          onError: async (errMsg) => {
            if (controller.signal.aborted) return;
            try {
              const fallbackRem = await findingsAPI.getRemediation(finding.id);
              if (!controller.signal.aborted && fallbackRem) {
                setLiveRemediation(fallbackRem as RemediationResult);
                setIsStreaming(false);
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

  // Extract structured mitigation steps from live or existing remediation
  const activeRemediation = liveRemediation || existingRemediation;
  const hasRemediation = Boolean(
    activeRemediation && (
      activeRemediation.what_it_means ||
      (activeRemediation.steps && activeRemediation.steps.length > 0) ||
      activeRemediation.verify ||
      activeRemediation.text
    )
  );

  const mitigationSteps = useMemo<string[]>(() => {
    if (activeRemediation?.steps && Array.isArray(activeRemediation.steps)) {
      const valid = (activeRemediation.steps as string[]).filter((s: string): s is string => typeof s === 'string' && s.trim().length > 0);
      if (valid.length > 0) return valid;
    }
    if (activeRemediation?.text && typeof activeRemediation.text === 'string' && activeRemediation.text.trim()) {
      const lines = activeRemediation.text.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
      if (lines.length > 0) return lines;
    }
    if (activeRemediation?.what_it_means && typeof activeRemediation.what_it_means === 'string' && activeRemediation.what_it_means.trim()) {
      return [activeRemediation.what_it_means.trim()];
    }
    return [
      `Review server configuration and enforcement settings for ${getToolDisplayName(finding.tool)}.`,
      'Apply standard least-privilege defense headers and authentication policies.',
      'Re-scan target to verify remediation effectiveness.',
    ];
  }, [activeRemediation, finding.tool]);

  // Copy all steps helper
  const handleCopySteps = async () => {
    const textToCopy = mitigationSteps.map((s: string, idx: number) => `${idx + 1}. ${s}`).join('\n');
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        setCopiedSteps(true);
        setTimeout(() => setCopiedSteps(false), 2000);
      }
    } catch {
      // ignore clipboard error
    }
  };

  // Copy individual field helper
  const handleCopyField = async (fieldName: string, value: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 1500);
      }
    } catch {
      // ignore
    }
  };

  // Extract external reference links
  const references = useMemo(() => extractReferencesAndResources(finding), [finding]);
  const cvssVersion = cvssVersionFromVector(finding.cvss_vector);

  // Build tags list
  const tags = useMemo(() => {
    const list: string[] = [];
    if (finding.tool) list.push(finding.tool.toLowerCase());
    if (finding.owasp_category) list.push(finding.owasp_category.split(':')[0].toLowerCase());
    if (finding.cwe_id) list.push(finding.cwe_id.toLowerCase());
    if (Array.isArray(finding.cve_ids)) {
      finding.cve_ids.forEach((c) => {
        if (c && typeof c === 'string' && c.trim()) list.push(c.trim().toLowerCase());
      });
    }
    if (Array.isArray(finding.compliance_tags)) {
      finding.compliance_tags.forEach((t) => {
        if (t?.name) list.push(t.name.toLowerCase());
      });
    }
    return Array.from(new Set(list));
  }, [finding]);

  // Technical metadata
  const target = finding.target || finding.scan_info?.target || '–';
  const toolName = getToolDisplayName(finding.tool);
  const meta = (finding.meta_info || {}) as Record<string, unknown>;
  const rawPort = meta.port != null ? meta.port : (meta.ports != null ? meta.ports : (meta.endpoint ? 'HTTP(S)' : null));
  const portFormatted = Array.isArray(rawPort) ? rawPort.join(', ') : rawPort != null ? String(rawPort) : null;
  const rawProtocol = meta.protocol || meta.scheme || (meta.url ? 'HTTPS' : null);
  const protocolFormatted = rawProtocol ? String(rawProtocol).toUpperCase() : null;

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-5">
      {/* ── LEFT COLUMN: Description, Mitigations & External Links (col-span-7) ── */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* 1. Description Card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-2.5">
          <div className="flex items-center gap-2 text-[var(--text-primary)]">
            <FileText size={16} className="text-indigo-400" />
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider m-0 text-[var(--text-primary)]">
              Description
            </h3>
          </div>
          <p className="text-xs sm:text-[13.5px] leading-relaxed text-[var(--text-secondary)] m-0 whitespace-pre-wrap">
            {cleanDescription || 'No detailed vulnerability description provided for this finding.'}
          </p>
        </div>

        {/* 2. Recommended Mitigations Summary Card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <ShieldCheck size={16} className="text-emerald-400" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider m-0 text-[var(--text-primary)]">
                Recommended Mitigations
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {hasRemediation && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] px-2.5 py-1 rounded-full border border-[var(--border-default)]">
                  <Sparkles size={11} className="text-[var(--text-primary)]" /> {activeRemediation?.model ? `AI Fix (${activeRemediation.model})` : 'AI Verified'}
                </span>
              )}

              <button
                type="button"
                onClick={handleCopySteps}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-md transition-all cursor-pointer shadow-2xs"
                title="Copy all mitigation steps to clipboard"
              >
                {copiedSteps ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                <span>{copiedSteps ? 'Copied Steps' : 'Copy All'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleGenerateAiRemediation(true)}
                disabled={isStreaming}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--border-strong)] disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-all cursor-pointer shadow-2xs"
                title="Re-analyze with LLM to generate fresh remediation steps"
              >
                {isStreaming ? (
                  <Loader2 size={12} className="animate-spin text-[var(--text-primary)]" />
                ) : (
                  <RotateCcw size={12} className="text-[var(--text-secondary)]" />
                )}
                <span>{isStreaming ? 'Generating...' : hasRemediation ? 'Re-analyze' : 'Generate AI Fix'}</span>
              </button>
            </div>
          </div>

          {/* AI Explanation / Context if available */}
          {activeRemediation?.what_it_means && (
            <div className="p-3.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-left text-xs leading-relaxed space-y-1.5">
              <span className="font-bold text-[var(--text-primary)] block">Impact Overview:</span>
              <p className="m-0 font-normal text-[var(--text-primary)] text-left leading-relaxed">
                {cleanPlainString(activeRemediation.what_it_means)}
              </p>
            </div>
          )}

          {/* Quick Steps List */}
          <div className="flex flex-col gap-3 text-left">
            {mitigationSteps.slice(0, 3).map((step: string, i: number) => {
              const { label, body } = cleanAndExtractStep(step);
              return (
                <div key={i} className="flex items-start gap-2.5 text-xs sm:text-[13px] leading-relaxed text-left">
                  <CheckCircle2
                    size={16}
                    className="text-emerald-500 shrink-0 mt-0.5"
                    strokeWidth={2.2}
                  />
                  <p className="m-0 text-[var(--text-primary)] text-left flex-1 min-w-0 leading-relaxed font-normal">
                    {label ? (
                      <>
                        <span className="font-bold text-[var(--text-primary)] mr-1.5">{label}:</span>
                        <span>{body}</span>
                      </>
                    ) : (
                      <span>{body}</span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Direct CTA link to full dedicated AI Fix Tab */}
          {onOpenRemediationTab && (
            <div className="mt-1 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 bg-[var(--bg-elevated)] -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 p-3 sm:p-4 rounded-b-xl border-t border-[var(--border-default)]">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-emerald-400 shrink-0" />
                <span className="text-xs text-[var(--text-secondary)] font-medium">
                  {hasRemediation
                    ? 'Complete multi-step configuration guide, DNS scripts & verification commands available.'
                    : 'Generate complete configuration playbooks, scripts & test vectors with AI.'}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenRemediationTab}
                className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
              >
                {hasRemediation ? 'Open Full Playbook ↗' : 'Generate Full Fix ↗'}
              </button>
            </div>
          )}

          {streamError && <ErrorRetryBanner error={streamError} compact showRequestId={false} onRetry={() => handleGenerateAiRemediation(true)} retryLabel="Try Again" />}
        </div>

        {/* 3. Related External Resources */}
        {references.length > 0 && (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <Layers size={16} className="text-sky-400" />
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider m-0 text-[var(--text-primary)]">
                Related External Resources
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              {references.slice(0, 6).map((ref) => (
                <a
                  key={ref.id}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-all no-underline shadow-2xs"
                >
                  <span className="text-indigo-400 font-mono text-[11px] font-bold">{ref.badge}</span>
                  <ExternalLink size={12} className="text-[var(--text-muted)]" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── RIGHT COLUMN: Technical Details & Tags (col-span-5) ──────── */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {/* 1. Technical Details Table Card */}
        <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-3">
          <div className="flex items-center gap-2 text-[var(--text-primary)] pb-2 border-b border-[var(--border-subtle)]">
            <TagIcon size={15} className="text-indigo-400" />
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider m-0 text-[var(--text-primary)]">
              Technical Details
            </h3>
          </div>

          <div className="flex flex-col divide-y divide-[var(--border-subtle)] text-xs">
            {/* Affected Asset with Copy */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)] font-medium shrink-0">Affected Asset</span>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-mono font-semibold text-[var(--text-primary)] truncate max-w-[180px]" title={target}>
                  {target}
                </span>
                {target !== '–' && (
                  <button
                    type="button"
                    onClick={() => handleCopyField('target', target)}
                    className="size-5 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shrink-0"
                    title="Copy target asset"
                  >
                    {copiedField === 'target' ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                  </button>
                )}
              </div>
            </div>

            {/* Service / Scanner Module */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)] font-medium shrink-0">Service / Module</span>
              <span className="font-semibold text-[var(--text-primary)] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                {toolName}
              </span>
            </div>

            {/* Protocol */}
            {protocolFormatted && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] font-medium shrink-0">Protocol</span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">{protocolFormatted}</span>
              </div>
            )}

            {/* Port */}
            {portFormatted && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] font-medium shrink-0">Port</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{portFormatted}</span>
                  <button
                    type="button"
                    onClick={() => handleCopyField('port', portFormatted)}
                    className="size-5 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer"
                    title="Copy port"
                  >
                    {copiedField === 'port' ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                  </button>
                </div>
              </div>
            )}

            {/* OWASP Category */}
            {finding.owasp_category && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] font-medium shrink-0">OWASP</span>
                <span className="font-mono font-bold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] px-2 py-0.5 rounded border border-[var(--accent-border)]">
                  {finding.owasp_category.split(':')[0]}
                </span>
              </div>
            )}

            {/* CWE ID */}
            {finding.cwe_id && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] font-medium shrink-0">CWE ID</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {finding.cwe_id.toUpperCase().startsWith('CWE-') ? finding.cwe_id.toUpperCase() : `CWE-${finding.cwe_id}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyField('cwe', finding.cwe_id!)}
                    className="size-5 rounded flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer"
                    title="Copy CWE ID"
                  >
                    {copiedField === 'cwe' ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                  </button>
                </div>
              </div>
            )}

            {/* CVSS Score */}
            {finding.cvss_score != null && finding.cvss_score > 0 && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] font-medium shrink-0">CVSS Score</span>
                <div className="flex items-center gap-1.5">
                  {cvssVersion && (
                    <span
                      className="font-mono text-[10px] font-semibold leading-none tracking-wide text-[var(--accent-primary)] bg-[color-mix(in_srgb,var(--accent-primary)_10%,transparent)] border border-[color-mix(in_srgb,var(--accent-primary)_28%,transparent)] px-1.5 py-[3px] rounded"
                      title={`Scored with CVSS v${cvssVersion}`}
                      aria-label={`CVSS version ${cvssVersion}`}
                    >
                      v{cvssVersion}
                    </span>
                  )}
                  <span className="font-mono font-bold text-[var(--text-primary)] bg-[var(--bg-elevated)] px-2.5 py-0.5 rounded-md border border-[var(--border-default)]">
                    {Number(finding.cvss_score).toFixed(1)}
                  </span>
                </div>
              </div>
            )}

            {/* First Seen & Occurrences */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)] font-medium shrink-0">First Seen</span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[var(--text-secondary)]">
                  {formatDate(finding.first_seen || finding.created_at)}
                </span>
                {finding.occurrence_count > 1 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    ×{finding.occurrence_count}
                  </span>
                )}
              </div>
            </div>

            {/* Last Seen: only when the backend recorded one */}
            {finding.last_seen && (
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[var(--text-muted)] font-medium shrink-0">Last Seen</span>
                <span className="font-mono text-[var(--text-secondary)]">{formatDate(finding.last_seen)}</span>
              </div>
            )}

            {/* Dynamic Status Dropdown Selector */}
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[var(--text-muted)] font-medium shrink-0">Status</span>
              {onStatusChange ? (
                <div className="relative">
                  <select
                    value={currentStatus}
                    onChange={(e) => onStatusChange(e.target.value as Finding['status'])}
                    disabled={updating}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)] cursor-pointer disabled:opacity-50"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="font-semibold capitalize text-[var(--text-primary)]">
                  {(currentStatus || 'open').replace('_', ' ')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 2. Security Tags Card */}
        {tags.length > 0 && (
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <TagIcon size={15} className="text-[var(--text-muted)]" />
              <h3 className="text-xs font-bold uppercase tracking-wider m-0 text-[var(--text-muted)]">
                Tags &amp; Taxonomy
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-mono text-[var(--text-secondary)] font-medium hover:border-[var(--accent-border)] transition-all cursor-default"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
