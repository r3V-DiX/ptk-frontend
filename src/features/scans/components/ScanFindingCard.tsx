'use client';
// src/features/scans/components/ScanFindingCard.tsx

import React, { useState, useMemo } from 'react';
import { ChevronRight, Terminal, Copy, Check, AlignLeft, ChevronDown, ChevronUp } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';
import { getEffectiveCvss } from '@/lib/utils/severity';

interface Props {
    finding: Finding;
    onSelectFinding: (finding: Finding) => void;
}

// Severity color tokens mapping
const SEV_COLORS: Record<string, { bar: string; text: string; bg: string; dot: string }> = {
    critical: {
        bar: 'var(--sev-critical, #dc2626)',
        text: 'var(--sev-critical, #dc2626)',
        bg: 'var(--sev-critical-bg, rgba(220, 38, 38, 0.12))',
        dot: '#dc2626',
    },
    high: {
        bar: 'var(--sev-high, #ea580c)',
        text: 'var(--sev-high, #ea580c)',
        bg: 'var(--sev-high-bg, rgba(234, 88, 12, 0.12))',
        dot: '#ea580c',
    },
    medium: {
        bar: 'var(--sev-medium, #d97706)',
        text: 'var(--sev-medium, #d97706)',
        bg: 'var(--sev-medium-bg, rgba(217, 119, 6, 0.12))',
        dot: '#d97706',
    },
    low: {
        bar: 'var(--sev-low, #2563eb)',
        text: 'var(--sev-low, #2563eb)',
        bg: 'var(--sev-low-bg, rgba(37, 99, 235, 0.12))',
        dot: '#2563eb',
    },
    info: {
        bar: 'var(--sev-info, #6b7280)',
        text: 'var(--sev-info, #6b7280)',
        bg: 'var(--sev-info-bg, rgba(107, 114, 128, 0.10))',
        dot: '#6b7280',
    },
};

// Format OWASP category code (e.g., "A03:2021-Injection" -> "A03:2021", "API1:2023" -> "API1:2023")
function formatOwaspTag(owasp?: string | null): string | null {
    if (!owasp || typeof owasp !== 'string') return null;
    const trimmed = owasp.trim();
    if (!trimmed) return null;
    // OWASP API Security standard (e.g. "API1:2023", "API8:2023", "API1")
    const apiMatch = trimmed.match(/^API\d{1,2}(?::\d{4})?/i);
    if (apiMatch) return apiMatch[0].toUpperCase();
    // OWASP Web Top 10 standard (e.g. "A03:2021-Injection" -> "A03:2021", "A01" -> "A01")
    const webMatch = trimmed.match(/^A\d{1,2}(?::\d{4})?/i);
    if (webMatch) return webMatch[0].toUpperCase();
    return trimmed.split(/[-–:]/)[0].trim().toUpperCase();
}

// Clean raw markdown, bold symbols, backticks, bullet prefixes, HTML entities, and special characters for plain preview text
function stripMarkdownPreview(raw: string): string {
    if (!raw) return '';
    return raw
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/^[•\s]+/, '')
        .replace(/^[-*](?!\*)\s*/, '')
        .replace(/^\d+[\.\)]\s*/, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')   // bold **text** -> text
        .replace(/__([^_]+)__/g, '$1')       // bold __text__ -> text
        .replace(/`([^`]+)`/g, '$1')         // inline code `code` -> code
        .replace(/~~([^~]+)~~/g, '$1')       // ~~strike~~ -> strike
        .replace(/\*([^*]+)\*/g, '$1')       // italic *text* -> text
        .replace(/_([^_]+)_/g, '$1')         // italic _text_ -> text
        .replace(/[*_`~]+/g, '')             // remove leftover orphan markdown symbols
        .replace(/^[•\s]+/, '')              // residual bullets
        .replace(/^[-*](?!\*)\s*/, '')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Normalizes raw scanner evidence for clean, professional display:
 * - Strips Markdown heading markers (e.g., "### DMARC Evidence" -> "DMARC Evidence")
 * - Normalizes excessive consecutive blank lines to at most one empty line
 * - Trims trailing whitespace per line
 * - Preserves technical details, URLs, HTTP headers, DNS records, and payload traces
 */
function cleanEvidenceText(raw: unknown): string {
    if (typeof raw !== 'string' || !raw.trim()) return '';
    return raw
        // Remove markdown heading prefixes (e.g., "# ", "## ", "### ", "#### ")
        .replace(/^#{1,6}\s+/gm, '')
        // Remove trailing heading hashes (e.g., " ###")
        .replace(/\s+#{1,6}$/gm, '')
        // Normalize 3+ newlines to max 2 newlines (one empty line)
        .replace(/\n{3,}/g, '\n\n')
        .split('\n')
        .map(line => line.trimEnd())
        .join('\n')
        .trim();
}

/**
 * Generates a clean, compact single-line preview string from normalized evidence,
 * separating multiple logical lines with middle dots (" · ") so it truncates cleanly.
 */
function getSingleLinePreview(cleanText: string): string {
    if (!cleanText) return '';
    const lines = cleanText
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean);
    if (lines.length === 0) return '';
    if (lines.length === 1) return lines[0];
    return lines.slice(0, 3).join(' · ');
}

// Extract quick remediation advice
function getRemediationSnippet(finding: Finding): { type: 'Fix' | 'Note'; text: string } {
    const sev = (finding.effective_severity || finding.severity || 'info').toLowerCase();
    
    if (finding.ai_remediation) {
        if (typeof finding.ai_remediation === 'string' && (finding.ai_remediation as string).trim()) {
            return { type: 'Fix', text: stripMarkdownPreview((finding.ai_remediation as string).trim().split('\n')[0]) };
        }
        if (Array.isArray(finding.ai_remediation.steps) && finding.ai_remediation.steps.length > 0 && typeof finding.ai_remediation.steps[0] === 'string') {
            return { type: 'Fix', text: stripMarkdownPreview(finding.ai_remediation.steps[0]) };
        }
        if (typeof finding.ai_remediation.what_it_means === 'string' && finding.ai_remediation.what_it_means.trim()) {
            return { type: 'Fix', text: stripMarkdownPreview(finding.ai_remediation.what_it_means) };
        }
        if (typeof finding.ai_remediation.text === 'string' && finding.ai_remediation.text.trim()) {
            return { type: 'Fix', text: stripMarkdownPreview(finding.ai_remediation.text.trim().split('\n')[0]) };
        }
    }
    if (finding.description && typeof finding.description === 'string' && finding.description.trim()) {
        const isInfoOrFixed = sev === 'info' || finding.status === 'fixed';
        return { type: isInfoOrFixed ? 'Note' : 'Fix', text: stripMarkdownPreview(finding.description.trim().split('\n')[0]) };
    }
    return {
        type: sev === 'info' ? 'Note' : 'Fix',
        text: `Review and verify ${getToolDisplayName(finding.tool)} telemetry details.`,
    };
}

// Format CWE tag (e.g. "79" -> "CWE-79", "CWE-89" -> "CWE-89")
function formatCweTag(cwe?: string | null): string | null {
    if (!cwe || typeof cwe !== 'string') return null;
    const trimmed = cwe.trim();
    if (!trimmed) return null;
    return trimmed.toUpperCase().startsWith('CWE-') ? trimmed.toUpperCase() : `CWE-${trimmed}`;
}

// Check if AI remediation is available
function hasValidAiFix(finding: Finding): boolean {
    const raw = finding.ai_remediation as Record<string, unknown> | null;
    if (raw && !raw.__error__) {
        if (typeof raw.text === 'string' && raw.text.trim()) return true;
        if (Array.isArray(raw.steps) && raw.steps.length > 0) return true;
        if (typeof raw.what_it_means === 'string' && raw.what_it_means.trim()) return true;
    }
    return false;
}

export default function ScanFindingCard({ finding, onSelectFinding }: Props) {
    const [copiedEvidence, setCopiedEvidence] = useState(false);
    const [wrapEvidence, setWrapEvidence] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);

    const sevKey = (finding.effective_severity || finding.severity || 'info').toLowerCase();
    const colors = SEV_COLORS[sevKey] || SEV_COLORS.info;
    const owaspTag = formatOwaspTag(finding.owasp_category);
    const cweTag = formatCweTag(finding.cwe_id);
    const cveList = Array.isArray(finding.cve_ids) ? finding.cve_ids.filter(Boolean) : [];
    const hasAiFix = hasValidAiFix(finding);
    const remediation = getRemediationSnippet(finding);

    const toolName = getToolDisplayName(finding.tool);

    const isVerifiedOrFixed = finding.status === 'fixed' || (sevKey === 'info' && (!finding.status || finding.status === 'open'));
    
    // Server-authoritative score if provided, with deterministic fallback to FIRST.org severity baseline
    const cvssScore = getEffectiveCvss(finding.cvss_score, finding.effective_severity || finding.severity);

    const rawEvidence = typeof finding.evidence === 'string' ? finding.evidence.trim() : '';
    const hasEvidence = Boolean(rawEvidence);
    const cleanEvidence = useMemo(() => cleanEvidenceText(rawEvidence), [rawEvidence]);
    const cleanLines = useMemo(() => (cleanEvidence ? cleanEvidence.split('\n') : []), [cleanEvidence]);
    const singleLinePreview = useMemo(() => getSingleLinePreview(cleanEvidence), [cleanEvidence]);
    const hasMore = hasEvidence && (cleanLines.length > 1 || cleanEvidence.length > 100);

    const handleCopyEvidence = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!rawEvidence) return;
        try {
            if (navigator?.clipboard?.writeText) {
                await navigator.clipboard.writeText(rawEvidence);
                setCopiedEvidence(true);
                setTimeout(() => setCopiedEvidence(false), 2000);
                return;
            }
            const textArea = document.createElement('textarea');
            textArea.value = rawEvidence;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            setCopiedEvidence(true);
            setTimeout(() => setCopiedEvidence(false), 2000);
        } catch {
            /* Safely ignore clipboard failure */
        }
    };

    return (
        <div
            onClick={() => onSelectFinding(finding)}
            className="group relative bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/40 rounded-xl px-5 py-4 shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer overflow-hidden flex flex-col gap-3"
            style={{
                borderLeftWidth: '3.5px',
                borderLeftColor: colors.bar,
            }}
        >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 lg:gap-6">
                {/* Left Section: Severity Pill, Title, Badges, and Explanation */}
                <div className="flex-1 min-w-0 flex flex-col gap-2">
                    {/* Top Line: Severity Badge + Finding Title */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                        <span
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider shrink-0"
                            style={{
                                backgroundColor: colors.bg,
                                color: colors.text,
                            }}
                        >
                            <span
                                className="size-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: colors.dot }}
                            />
                            {sevKey}
                        </span>

                        <h4 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0 leading-snug truncate">
                            {finding.title}
                        </h4>
                    </div>

                    {/* Middle Line: Clean Categorization Chips */}
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] font-medium text-[11px]">
                            {toolName}
                        </span>

                        {owaspTag && (
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                                {owaspTag}
                            </span>
                        )}

                        {cweTag && (
                            <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                                {cweTag}
                            </span>
                        )}

                        {cveList.length > 0 && (
                            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                {cveList[0]}
                                {cveList.length > 1 && ` +${cveList.length - 1}`}
                            </span>
                        )}

                        {hasAiFix && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                                <span>✦</span>
                                <span>AI Fix</span>
                            </span>
                        )}
                    </div>

                    {/* Bottom Line: Direct Issue Summary */}
                    {remediation.text && (
                        <p className="text-xs text-[var(--text-primary)] font-semibold m-0 line-clamp-1 leading-normal pt-1 text-left">
                            <span className="font-bold text-[var(--text-primary)] mr-1.5">
                                {remediation.type === 'Fix' ? 'Issue:' : `${remediation.type}:`}
                            </span>
                            {remediation.text}
                        </p>
                    )}
                </div>

                {/* Right Section: Fixed-grid Metrics (CVSS, Status, Chevron) */}
                <div className="flex items-center justify-between lg:justify-end gap-5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border-subtle)]">
                    {/* CVSS Metric */}
                    <div className="flex flex-col items-center justify-center min-w-[40px] text-center">
                        <span className="font-mono text-sm font-extrabold leading-none" style={{ color: colors.text }}>
                            {cvssScore != null ? cvssScore.toFixed(1) : '–'}
                        </span>
                        <span className="text-[10px] font-bold tracking-wider uppercase text-[var(--text-muted)] mt-1">
                            CVSS
                        </span>
                    </div>

                    {/* Status Badge */}
                    <div
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border border-current/15"
                        style={{
                            backgroundColor: isVerifiedOrFixed ? 'var(--status-success-bg, rgba(34, 197, 94, 0.12))' : colors.bg,
                            color: isVerifiedOrFixed ? 'var(--status-success, #16a34a)' : colors.text,
                        }}
                    >
                        <span
                            className="size-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: isVerifiedOrFixed ? 'var(--status-success, #16a34a)' : colors.dot }}
                        />
                        <span className="capitalize">
                            {isVerifiedOrFixed ? 'Verified' : (finding.status || 'open').replace('_', ' ')}
                        </span>
                    </div>

                    {/* Chevron Arrow */}
                    <ChevronRight
                        size={18}
                        className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                </div>
            </div>

            {/* ── Observed Scanner Evidence & Trace ── */}
            {hasEvidence ? (
                !isExpanded ? (
                    /* ── Compact Single-Line Evidence Row (Default) ── */
                    <div
                        className="rounded-lg border border-[var(--border-subtle)]/70 bg-[var(--bg-elevated)]/30 hover:bg-[var(--bg-elevated)]/50 px-3 py-1.5 flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (hasMore) setIsExpanded(true);
                        }}
                        title={hasMore ? 'Click to show full evidence' : undefined}
                    >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                            <Terminal size={12} className="text-[var(--text-muted)] shrink-0" />
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
                                Observed Evidence:
                            </span>
                            <span className="font-mono text-[11px] text-[var(--text-primary)] truncate min-w-0 select-text">
                                {singleLinePreview}
                            </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            {hasMore && (
                                <button
                                    type="button"
                                    onClick={() => setIsExpanded(true)}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--accent-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer shadow-2xs"
                                >
                                    <ChevronDown size={11} />
                                    <span>Show more</span>
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={handleCopyEvidence}
                                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer shadow-2xs"
                                title="Copy original scanner evidence to clipboard"
                            >
                                {copiedEvidence ? (
                                    <>
                                        <Check size={11} className="text-emerald-500" />
                                        <span className="text-emerald-500 font-semibold">Copied!</span>
                                    </>
                                ) : (
                                    <>
                                        <Copy size={11} />
                                        <span>Copy Evidence</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                ) : (
                    /* ── Expanded Full Evidence Panel ── */
                    <div
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden shadow-2xs"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[var(--bg-elevated)]/60 border-b border-[var(--border-subtle)]">
                            <div className="flex items-center gap-1.5 min-w-0">
                                <Terminal size={12} className="text-[var(--text-muted)] shrink-0" />
                                <span className="text-[11px] font-semibold text-[var(--text-secondary)] truncate">
                                    Observed Scanner Evidence &amp; Trace
                                </span>
                                {cleanLines.length > 1 && (
                                    <span className="text-[10px] font-mono text-[var(--text-muted)] hidden sm:inline">
                                        ({cleanLines.length} lines)
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsExpanded(false)}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--accent-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer shadow-2xs"
                                >
                                    <ChevronUp size={11} />
                                    <span>Show less</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setWrapEvidence((prev) => !prev)}
                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded border transition-all cursor-pointer shadow-2xs ${
                                        wrapEvidence
                                            ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
                                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                                    }`}
                                    title={wrapEvidence ? 'Disable line wrapping' : 'Wrap long lines'}
                                >
                                    <AlignLeft size={11} />
                                    <span className="hidden sm:inline">{wrapEvidence ? 'Wrap' : 'No wrap'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleCopyEvidence}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] transition-all cursor-pointer shadow-2xs"
                                    title="Copy original scanner evidence to clipboard"
                                >
                                    {copiedEvidence ? (
                                        <>
                                            <Check size={11} className="text-emerald-500" />
                                            <span className="text-emerald-500 font-semibold">Copied!</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy size={11} />
                                            <span>Copy Evidence</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="p-2.5 bg-[var(--bg-card)]">
                            <pre
                                className={`font-mono text-[11px] leading-relaxed text-[var(--text-primary)] m-0 max-h-[300px] overflow-y-auto select-text ${
                                    wrapEvidence ? 'whitespace-pre-wrap break-words' : 'whitespace-pre overflow-x-auto'
                                }`}
                                style={{
                                    scrollbarWidth: 'thin',
                                    scrollbarColor: 'var(--border-strong) transparent',
                                }}
                            >
                                {cleanEvidence}
                            </pre>
                        </div>
                    </div>
                )
            ) : (
                /* ── Unobtrusive Empty State ── */
                <div
                    className="rounded-lg border border-[var(--border-subtle)]/60 bg-[var(--bg-elevated)]/15 px-3 py-1 flex items-center gap-2 text-[11px] text-[var(--text-muted)]"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Terminal size={12} className="text-[var(--text-muted)] opacity-50 shrink-0" />
                    <span className="font-medium text-[var(--text-muted)]">
                        Observed Evidence: <span className="opacity-70">None recorded</span>
                    </span>
                </div>
            )}
        </div>
    );
}
