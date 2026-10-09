'use client';

import React, { useState, useMemo } from 'react';
import {
  Terminal,
  Code,
  Copy,
  Check,
  ShieldWarning,
  Info,
  TextAlignLeft,
  ArrowSquareOut,
  Sparkle,
  CheckCircle,
} from '@phosphor-icons/react';
import type { Finding } from '@/features/findings/services/findings.service';

interface Props {
  finding: Finding;
  curlCmd?: string | null;
}

/**
 * Intelligent helper to extract key takeaways from scanner evidence
 * to present findings in simple, human-understandable terms.
 */
function analyzeEvidence(finding: Finding) {
  const evidence = (finding.evidence || '').trim();
  const title = (finding.title || '').trim();

  // Extract target URL if present in evidence
  const urlMatch = evidence.match(/https?:\/\/[^\s"'`<>]+/i);
  const targetUrl = urlMatch ? urlMatch[0] : finding.target || finding.scan_info?.target || '';

  // Extract specific missing header or parameter
  let missingHeader: string | null = null;
  const headerMatch = evidence.match(/Missing (?:header|directive|cookie flag):\s*([A-Za-z0-9\-_]+)/i);
  if (headerMatch) {
    missingHeader = headerMatch[1];
  } else if (/Content-Security-Policy/i.test(title)) {
    missingHeader = 'Content-Security-Policy';
  } else if (/Strict-Transport-Security|HSTS/i.test(title)) {
    missingHeader = 'Strict-Transport-Security';
  } else if (/X-Frame-Options/i.test(title)) {
    missingHeader = 'X-Frame-Options';
  } else if (/X-Content-Type-Options/i.test(title)) {
    missingHeader = 'X-Content-Type-Options';
  }

  // Derive plain-English explanation
  let plainExplanation = '';
  if (missingHeader === 'Content-Security-Policy') {
    plainExplanation =
      'HTTP response headers omit the Content-Security-Policy directive. Without this policy, modern web browsers cannot restrict unauthorized external scripts, inline evaluation, or malicious style injection, increasing exposure to Cross-Site Scripting (XSS).';
  } else if (missingHeader === 'Strict-Transport-Security') {
    plainExplanation =
      'The server does not enforce HTTPS connections via HSTS. Browsers may inadvertently attempt unencrypted HTTP connections, leaving traffic vulnerable to man-in-the-middle (MitM) interception.';
  } else if (missingHeader === 'X-Frame-Options') {
    plainExplanation =
      'The response lacks framing protections, allowing malicious third-party websites to embed this application inside hidden <iframe> elements to execute clickjacking attacks.';
  } else if (missingHeader === 'X-Content-Type-Options') {
    plainExplanation =
      'The "nosniff" directive is missing, allowing older browsers to perform MIME-type sniffing and execute non-executable files (like images or text) as scripts.';
  } else if (evidence) {
    // Clean up first sentence of evidence for general findings
    const firstSentence = evidence.split(/\.\s+/)[0];
    plainExplanation = firstSentence.length > 20 && firstSentence.length < 240
      ? `${firstSentence}.`
      : 'The security scanner identified missing security enforcement or anomalous HTTP response attributes during automated probe execution.';
  } else {
    plainExplanation = 'The security scanner recorded proof-of-concept output during target validation.';
  }

  return {
    targetUrl,
    missingHeader,
    plainExplanation,
  };
}

export function FindingEvidenceTab({ finding, curlCmd }: Props) {
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedEvidence, setCopiedEvidence] = useState(false);
  const [curlFormat, setCurlFormat] = useState<'multiline' | 'single'>('multiline');
  const [wrapEvidence, setWrapEvidence] = useState(true);

  const analysis = useMemo(() => analyzeEvidence(finding), [finding]);

  // Generate single-line vs multi-line cURL command
  const formattedCurl = useMemo(() => {
    if (!curlCmd) return null;
    if (curlFormat === 'single') {
      return curlCmd.replace(/\\\s*\n\s*/g, ' ').trim();
    }
    return curlCmd;
  }, [curlCmd, curlFormat]);

  const handleCopyCurl = async () => {
    if (!formattedCurl) return;
    try {
      await navigator.clipboard.writeText(formattedCurl);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleCopyEvidence = async () => {
    if (!finding.evidence) return;
    try {
      await navigator.clipboard.writeText(finding.evidence);
      setCopiedEvidence(true);
      setTimeout(() => setCopiedEvidence(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex flex-col gap-4 text-[var(--text-primary)]">
      {/* ── 1. Detection Insight Summary Banner ── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs flex flex-col sm:flex-row items-start gap-4">
        <div className="size-10 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary-text)] shrink-0">
          <ShieldWarning size={22} weight="duotone" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[11px] font-bold tracking-wider uppercase text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] px-2.5 py-0.5 rounded-full border border-[var(--accent-border)]">
              Detection Summary
            </span>
            {analysis.missingHeader && (
              <span className="text-xs font-mono font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] px-2.5 py-0.5 rounded-full border border-[var(--border-default)]">
                Header: {analysis.missingHeader}
              </span>
            )}
            {analysis.targetUrl && (
              <span className="text-xs font-mono text-[var(--text-muted)] truncate max-w-[280px]">
                Target: {analysis.targetUrl}
              </span>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed m-0 mt-1.5 font-normal">
            {analysis.plainExplanation}
          </p>
        </div>
      </div>

      {/* ── 2. Terminal Reproduction Box (cURL) ── */}
      {formattedCurl && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-2xs">
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex-wrap">
            <div className="flex items-center gap-2.5">
              {/* macOS-style indicator dots */}
              <div className="flex items-center gap-1.5 mr-1 select-none">
                <span className="size-2 rounded-full bg-[var(--border-strong)] inline-block opacity-60" />
                <span className="size-2 rounded-full bg-[var(--border-strong)] inline-block opacity-60" />
                <span className="size-2 rounded-full bg-[var(--border-strong)] inline-block opacity-60" />
              </div>
              <Code size={16} weight="bold" className="text-[var(--accent-primary)]" />
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Terminal Reproduction
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]">
                cURL
              </span>
            </div>

            {/* Actions: Multi/Single toggle & Copy */}
            <div className="flex items-center gap-2">
              <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] text-[11px]">
                <button
                  type="button"
                  onClick={() => setCurlFormat('multiline')}
                  className={`px-2 py-0.5 rounded font-medium transition-all cursor-pointer ${
                    curlFormat === 'multiline'
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Multi-line
                </button>
                <button
                  type="button"
                  onClick={() => setCurlFormat('single')}
                  className={`px-2 py-0.5 rounded font-medium transition-all cursor-pointer ${
                    curlFormat === 'single'
                      ? 'bg-[var(--accent-primary)] text-white shadow-xs font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Single-line
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyCurl}
                title="Copy reproduction command to clipboard"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-subtle)] hover:bg-[var(--accent-primary)] text-[var(--accent-primary-text)] hover:text-white border border-[var(--accent-border)] transition-all cursor-pointer shadow-2xs"
              >
                {copiedCurl ? (
                  <>
                    <Check size={13} weight="bold" className="text-emerald-400" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Command</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Terminal Command Body */}
          <div className="p-4 bg-[#0a0f1d] text-slate-200 overflow-x-auto relative group">
            {curlFormat === 'single' ? (
              <div className="flex items-start gap-2.5 text-xs leading-relaxed font-mono select-all">
                <span className="text-slate-500 select-none font-bold">$</span>
                <span className="text-slate-200 break-all select-all">
                  {formattedCurl.split(/(\s+)/).map((part, idx) => {
                    if (part === 'curl') return <span key={idx} className="text-sky-400 font-bold">{part}</span>;
                    if (part.startsWith('-')) return <span key={idx} className="text-teal-300 font-medium">{part}</span>;
                    if (part.startsWith('"http') || part.startsWith('http')) return <span key={idx} className="text-emerald-400 font-semibold">{part}</span>;
                    if (part.startsWith('"User-Agent:') || part.startsWith('"Origin:') || part.startsWith('"Host:')) return <span key={idx} className="text-violet-300">{part}</span>;
                    return <span key={idx}>{part}</span>;
                  })}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1 text-xs leading-relaxed font-mono select-all">
                {formattedCurl.split('\n').map((line, idx) => {
                  const trimmed = line.trim();
                  const hasSlash = trimmed.endsWith('\\');
                  const content = hasSlash ? trimmed.slice(0, -1).trim() : trimmed;

                  return (
                    <div key={idx} className="flex items-start gap-3">
                      <span className="text-slate-600 select-none w-5 text-right font-mono text-[11px] shrink-0">
                        {idx === 0 ? '$' : idx + 1}
                      </span>
                      <div className="flex-1">
                        {idx === 0 && content.startsWith('curl') ? (
                          <span className="text-sky-400 font-bold">{content}</span>
                        ) : content.startsWith('-H') ? (
                          <span className="text-violet-300">{content}</span>
                        ) : content.startsWith('-X') ? (
                          <span className="text-purple-300 font-semibold">{content}</span>
                        ) : content.startsWith('-') ? (
                          <span className="text-teal-300 font-medium">{content}</span>
                        ) : content.startsWith('"http') || content.startsWith('http') ? (
                          <span className="text-emerald-400 font-semibold">{content}</span>
                        ) : (
                          <span className="text-slate-200">{content}</span>
                        )}
                        {hasSlash && <span className="text-slate-600 ml-1.5 select-none">\</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Helper caption */}
          <div className="px-4 py-2 bg-[var(--bg-card)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <Info size={13} className="text-[var(--accent-primary)]" />
              <span>Paste this command into your terminal to reproduce the scanner probe and verify HTTP headers.</span>
            </span>
          </div>
        </div>
      )}

      {/* ── 3. Raw Scanner Evidence & Trace ── */}
      {finding.evidence ? (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-2xs">
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex-wrap">
            <div className="flex items-center gap-2">
              <Terminal size={16} weight="bold" className="text-[var(--text-secondary)]" />
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Observed Scanner Evidence &amp; Trace
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWrapEvidence((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer shadow-2xs ${
                  wrapEvidence
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-default)]'
                }`}
                title={wrapEvidence ? 'Disable line wrapping' : 'Wrap long lines'}
              >
                <TextAlignLeft size={13} weight={wrapEvidence ? 'bold' : 'regular'} />
                <span>{wrapEvidence ? 'Wrapped' : 'No Wrap'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyEvidence}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
              >
                {copiedEvidence ? (
                  <>
                    <Check size={13} weight="bold" className="text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Full Evidence</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-4 bg-[var(--bg-elevated)] overflow-x-auto">
            <pre
              className={`font-mono text-xs leading-relaxed p-4 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] m-0 max-h-[380px] overflow-y-auto select-text shadow-2xs transition-all ${
                wrapEvidence ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
              }`}
              style={{
                scrollbarWidth: 'thin',
                scrollbarColor: 'var(--border-strong) transparent',
              }}
            >
              {finding.evidence}
            </pre>
          </div>
        </div>
      ) : (
        <div className="p-10 text-center rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] flex flex-col items-center gap-2">
          <Terminal size={32} className="text-[var(--text-muted)] opacity-50 mb-1" />
          <h4 className="text-sm font-semibold text-[var(--text-primary)] m-0">No Raw Evidence Recorded</h4>
          <p className="text-xs text-[var(--text-muted)] max-w-md m-0">
            The scanner did not preserve a raw HTTP response body or payload trace for this finding. Check the Overview tab for configuration recommendations.
          </p>
        </div>
      )}
    </div>
  );
}
