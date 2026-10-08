'use client';
// src/features/scans/components/ScanFindingCard.tsx

import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';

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

// Format OWASP category code (e.g., "A03:2021-Injection" -> "A03")
function formatOwaspTag(owasp?: string | null): string | null {
    if (!owasp || typeof owasp !== 'string') return null;
    const match = owasp.match(/A0?\d+/i);
    return match ? match[0].toUpperCase() : owasp.trim().substring(0, 5);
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
    const sevKey = (finding.effective_severity || finding.severity || 'info').toLowerCase();
    const colors = SEV_COLORS[sevKey] || SEV_COLORS.info;
    const owaspTag = formatOwaspTag(finding.owasp_category);
    const cweTag = formatCweTag(finding.cwe_id);
    const cveList = Array.isArray(finding.cve_ids) ? finding.cve_ids.filter(Boolean) : [];
    const hasAiFix = hasValidAiFix(finding);
    const remediation = getRemediationSnippet(finding);

    const toolName = getToolDisplayName(finding.tool);

    const isVerifiedOrFixed = finding.status === 'fixed' || (sevKey === 'info' && (!finding.status || finding.status === 'open'));
    
    const cvssScore = typeof finding.cvss_score === 'number' && !isNaN(finding.cvss_score) && finding.cvss_score > 0
        ? finding.cvss_score
        : null;

    return (
        <div
            onClick={() => onSelectFinding(finding)}
            className="group relative bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]/50 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/40 rounded-xl px-5 py-4 shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer overflow-hidden"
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
        </div>
    );
}
