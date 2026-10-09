'use client';
// src/components/findings/detail/FindingRemediationTab.tsx
// Dedicated AI Fix & Remediation Playbook Tab with full Markdown, code snippets, verification, and live streaming

import React, { useState, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Sparkles,
  ShieldAlert,
  Terminal,
  Server,
  Copy,
  Check,
  RotateCcw,
  Loader2,
  BookOpen,
} from 'lucide-react';
import type { Finding, RemediationResult } from '@/features/findings/services/findings.service';
import { formatDate } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';

interface Props {
  finding: Finding;
  remediation: RemediationResult | null;
  isStreaming: boolean;
  streamError: string | null;
  onGenerateRemediation: (force?: boolean) => void;
  streamingTokens?: string;
}

function CodeBlock({ code, language }: { code: string; language?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] overflow-hidden shadow-2xs">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[var(--bg-card)] border-b border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-muted)]">
        <span className="uppercase font-bold tracking-wider text-[var(--text-secondary)]">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer"
        >
          {copied ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 m-0 font-mono text-xs leading-relaxed text-[var(--text-primary)] overflow-x-auto whitespace-pre">
        {code}
      </pre>
    </div>
  );
}

export function FindingRemediationTab({
  finding,
  remediation,
  isStreaming,
  streamError,
  onGenerateRemediation,
  streamingTokens,
}: Props) {
  const [copiedFull, setCopiedFull] = useState(false);

  // Parse markdown content from structured steps or raw text
  const markdownContent = useMemo(() => {
    if (streamingTokens && streamingTokens.trim()) {
      return streamingTokens;
    }
    if (remediation?.steps && Array.isArray(remediation.steps) && remediation.steps.length > 0) {
      return remediation.steps
        .map((step: string, idx: number) => {
          const trimmed = step.trim();
          if (trimmed.startsWith('#') || trimmed.startsWith('**Step') || /^\d+[\.\)]/.test(trimmed)) {
            return trimmed;
          }
          return `**Step ${idx + 1}:** ${trimmed}`;
        })
        .join('\n\n');
    }
    if (remediation?.text && typeof remediation.text === 'string' && remediation.text.trim()) {
      let cleaned = remediation.text;
      // Strip duplicated section headers if already shown in dedicated cards
      if (remediation.what_it_means) {
        cleaned = cleaned.replace(/###\s*(?:What It Means|Overview|Explanation|Analysis)[\s\S]*?(?=###|\Z)/i, '');
      }
      if (remediation.verify) {
        cleaned = cleaned.replace(/###\s*(?:Verification Method|Verification|Verify|Validation)[\s\S]*?(?=###|\Z)/i, '');
      }
      if (remediation.docker_note) {
        cleaned = cleaned.replace(/###\s*(?:Docker|Container)[\s\S]*?(?=###|\Z)/i, '');
      }
      return cleaned.trim();
    }
    return '';
  }, [remediation, streamingTokens]);

  const hasContent = Boolean(
    markdownContent.trim() ||
    remediation?.what_it_means ||
    remediation?.verify ||
    remediation?.docker_note ||
    isStreaming
  );

  // Copy full playbook
  const handleCopyFullPlaybook = async () => {
    const sections: string[] = [];
    sections.push(`# AI Remediation Playbook: ${finding.title}`);
    sections.push(`**Target:** ${finding.target || finding.scan_info?.target || 'Unknown'}`);
    sections.push(`**Severity:** ${(finding.effective_severity || finding.severity || 'info').toUpperCase()}`);

    if (remediation?.what_it_means) {
      sections.push(`\n## Impact Overview\n${remediation.what_it_means}`);
    }
    if (markdownContent) {
      sections.push(`\n## Remediation Steps\n${markdownContent}`);
    }
    if (remediation?.verify) {
      sections.push(`\n## Verification Method\n${remediation.verify}`);
    }
    if (remediation?.docker_note) {
      sections.push(`\n## Infrastructure & Container Note\n${remediation.docker_note}`);
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(sections.join('\n'));
        setCopiedFull(true);
        setTimeout(() => setCopiedFull(false), 2000);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* ── Top Header & Actions Bar ────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs flex-wrap">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
            <Sparkles size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider m-0 text-[var(--text-primary)]">
                AI Remediation Playbook
              </h3>
              {remediation?.model && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] px-2.5 py-0.5 rounded-full border border-[var(--border-default)]">
                  {remediation.model}
                </span>
              )}
            </div>
            {remediation?.generated_at && (
              <p className="text-[11px] text-[var(--text-muted)] m-0 mt-0.5">
                Generated: {formatDate(remediation.generated_at)}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasContent && (
            <button
              type="button"
              onClick={handleCopyFullPlaybook}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-lg transition-all cursor-pointer shadow-2xs"
            >
              {copiedFull ? <Check size={13} className="text-[var(--text-primary)]" /> : <Copy size={13} />}
              <span>{copiedFull ? 'Copied Full Report' : 'Copy Full Playbook'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onGenerateRemediation(true)}
            disabled={isStreaming}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--border-strong)] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-all cursor-pointer shadow-2xs"
          >
            {isStreaming ? (
              <Loader2 size={13} className="animate-spin text-[var(--text-primary)]" />
            ) : (
              <RotateCcw size={13} className="text-[var(--text-secondary)]" />
            )}
            <span>{isStreaming ? 'Streaming AI Fix...' : hasContent ? 'Regenerate AI Fix' : 'Generate AI Fix'}</span>
          </button>
        </div>
      </div>

      {/* ── Empty State if not generated yet ─────────────────────────────────── */}
      {!hasContent && !isStreaming && (
        <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col items-center justify-center gap-4">
          <div className="size-12 rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] flex items-center justify-center">
            <Sparkles size={24} />
          </div>
          <div className="max-w-md">
            <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 mb-1">
              No AI Remediation Generated Yet
            </h4>
            <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
              Generate an intelligent, step-by-step mitigation plan with ready-to-run verification commands tailored for {getToolDisplayName(finding.tool)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onGenerateRemediation(false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white rounded-xl transition-all cursor-pointer shadow-md"
          >
            <Sparkles size={14} />
            <span>Generate AI Fix Now</span>
          </button>
        </div>
      )}

      {/* ── Active Streaming Loader Banner ──────────────────────────────────── */}
      {isStreaming && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center gap-3 animate-pulse">
          <Loader2 size={16} className="animate-spin text-[var(--text-primary)] shrink-0" />
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            AI is synthesizing security mitigation steps, configurations, and verification test vectors...
          </span>
        </div>
      )}

      {streamError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center justify-between gap-3">
          <span>{streamError}</span>
          <button
            type="button"
            onClick={() => onGenerateRemediation(true)}
            className="px-2.5 py-1 text-[11px] font-bold rounded bg-red-500/20 hover:bg-red-500 text-white transition-all cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Main Content Blocks ──────────────────────────────────────────────── */}
      {hasContent && (
        <div className="flex flex-col gap-4">
          {/* 1. Risk & Impact Overview Callout */}
          {remediation?.what_it_means && (
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-[var(--border-subtle)] text-[var(--text-primary)]">
                <ShieldAlert size={16} className="text-[var(--accent-primary-text)] shrink-0" />
                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
                  Security Impact &amp; Risk Overview
                </h4>
              </div>
              <p className="text-xs sm:text-[13.5px] leading-relaxed text-[var(--text-secondary)] m-0 font-normal">
                {remediation.what_it_means}
              </p>
            </div>
          )}

          {/* 2. Structured Markdown Playbook */}
          {markdownContent && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-6 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center gap-2 text-[var(--text-primary)] pb-2 border-b border-[var(--border-subtle)]">
                <BookOpen size={16} className="text-[var(--text-primary)]" />
                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider m-0 text-[var(--text-primary)]">
                  Step-by-Step Remediation Plan
                </h4>
              </div>

              <div className="text-xs sm:text-[13.5px] text-[var(--text-primary)] leading-relaxed prose dark:prose-invert max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h1: ({ ...props }) => (
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] mt-4 mb-2 first:mt-0 flex items-center gap-2" {...props} />
                    ),
                    h2: ({ ...props }) => (
                      <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-4 mb-2 first:mt-0 flex items-center gap-2" {...props} />
                    ),
                    h3: ({ ...props }) => (
                      <h5 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] mt-3 mb-1.5 first:mt-0" {...props} />
                    ),
                    p: ({ children, ...props }) => (
                      <p className="m-0 mb-3 text-[var(--text-primary)] leading-relaxed" {...props}>
                        {children}
                      </p>
                    ),
                    ul: ({ ...props }) => (
                      <ul className="m-0 mb-3 pl-5 space-y-1.5 list-disc" {...props} />
                    ),
                    ol: ({ ...props }) => (
                      <ol className="m-0 mb-3 pl-5 space-y-1.5 list-decimal" {...props} />
                    ),
                    li: ({ ...props }) => (
                      <li className="m-0 leading-relaxed text-[var(--text-primary)]" {...props} />
                    ),
                    strong: ({ ...props }) => (
                      <strong className="font-bold text-[var(--text-primary)]" {...props} />
                    ),
                    code({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeString = String(children).replace(/\n$/, '');
                      const isMultiLine = codeString.includes('\n');
                      if (match || isMultiLine) {
                        return <CodeBlock code={codeString} language={match ? match[1] : undefined} />;
                      }
                      return (
                        <code
                          className="px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)]"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {markdownContent}
                </ReactMarkdown>
              </div>
            </div>
          )}

          {/* 3. Verification Protocol */}
          {remediation?.verify && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-xs uppercase tracking-wider">
                  <Terminal size={15} className="text-[var(--text-primary)]" />
                  <span>Verification Method &amp; Testing Protocol</span>
                </div>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  Verify Fix After Deployment
                </span>
              </div>

              <div className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)]">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    p: ({ children, ...props }) => (
                      <p className="m-0 mb-2.5 text-[var(--text-primary)] leading-relaxed last:mb-0" {...props}>
                        {children}
                      </p>
                    ),
                    strong: ({ ...props }) => (
                      <strong className="font-bold text-[var(--text-primary)]" {...props} />
                    ),
                    code({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeString = String(children).replace(/\n$/, '');
                      const isMultiLine = codeString.includes('\n');
                      if (match || isMultiLine) {
                        return <CodeBlock code={codeString} language={match ? match[1] : 'bash'} />;
                      }
                      return (
                        <code
                          className="px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)]"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {remediation.verify}
                </ReactMarkdown>
              </div>
            </div>
          )}

          {/* 4. Infrastructure & Containerization Notes */}
          {remediation?.docker_note && (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-2xs flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-[var(--text-primary)] font-bold text-xs uppercase tracking-wider pb-2 border-b border-[var(--border-subtle)]">
                <Server size={15} className="text-[var(--text-primary)]" />
                <span>Infrastructure &amp; Container Environment</span>
              </div>
              <div className="text-xs sm:text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    p: ({ children, ...props }) => (
                      <p className="m-0 mb-2.5 text-[var(--text-primary)] leading-relaxed last:mb-0" {...props}>
                        {children}
                      </p>
                    ),
                    strong: ({ ...props }) => (
                      <strong className="font-bold text-[var(--text-primary)]" {...props} />
                    ),
                    code({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeString = String(children).replace(/\n$/, '');
                      const isMultiLine = codeString.includes('\n');
                      if (match || isMultiLine) {
                        return <CodeBlock code={codeString} language={match ? match[1] : 'dockerfile'} />;
                      }
                      return (
                        <code
                          className="px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)]"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    },
                  }}
                >
                  {remediation.docker_note}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
