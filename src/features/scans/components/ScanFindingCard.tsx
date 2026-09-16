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

// Extract quick remediation advice
function getRemediationSnippet(finding: Finding): { type: 'Fix' | 'Note'; text: string } {
    const sev = (finding.effective_severity || finding.severity || 'info').toLowerCase();
    
    if (finding.ai_remediation) {
        if (typeof finding.ai_remediation === 'string' && (finding.ai_remediation as string).trim()) {
            return { type: 'Fix', text: (finding.ai_remediation as string).trim().split('\n')[0] };
        }
        if (Array.isArray(finding.ai_remediation.steps) && finding.ai_remediation.steps.length > 0 && typeof finding.ai_remediation.steps[0] === 'string') {
            return { type: 'Fix', text: finding.ai_remediation.steps[0].trim() };
        }
        if (typeof finding.ai_remediation.what_it_means === 'string' && finding.ai_remediation.what_it_means.trim()) {
            return { type: 'Fix', text: finding.ai_remediation.what_it_means.trim() };
        }
        if (typeof finding.ai_remediation.text === 'string' && finding.ai_remediation.text.trim()) {
            return { type: 'Fix', text: finding.ai_remediation.text.trim().split('\n')[0] };
        }
    }
    if (finding.description && typeof finding.description === 'string' && finding.description.trim()) {
        const isInfoOrFixed = sev === 'info' || finding.status === 'fixed';
        return { type: isInfoOrFixed ? 'Note' : 'Fix', text: finding.description.trim() };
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
            className="group relative bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--accent-border)] rounded-xl shadow-xs transition-all duration-150 cursor-pointer overflow-hidden"
        >
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4.5 p-3.5 sm:p-4.5">
                {/* Severity vertical accent strip */}
                <div
                    className="w-1 self-stretch rounded-full shrink-0 min-h-[44px]"
                    style={{ backgroundColor: colors.bar }}
                />

                {/* Main finding info */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary-hover)] transition-colors m-0 leading-snug">
                            {finding.title}
                        </h4>
                    </div>

                    {/* Metadata line: OWASP, Module, CWE, CVE, AI Fix */}
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                        {owaspTag ? (
                            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                                {owaspTag}
                            </span>
                        ) : (
                            <span className="font-mono text-[11px] px-1 text-[var(--text-faint)]">–</span>
                        )}

                        <span className="text-[var(--text-secondary)]">{toolName}</span>

                        {cweTag && (
                            <>
                                <span className="text-[var(--border-strong)]">·</span>
                                <span className="font-mono text-[11px] text-[var(--text-muted)]">{cweTag}</span>
                            </>
                        )}

                        {cveList.length > 0 && (
                            <>
                                <span className="text-[var(--border-strong)]">·</span>
                                <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                    {cveList[0]}
                                    {cveList.length > 1 && ` +${cveList.length - 1}`}
                                </span>
                            </>
                        )}

                        {hasAiFix && (
                            <>
                                <span className="text-[var(--border-strong)]">·</span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                                    <span>✦</span>
                                    <span>AI Fix</span>
                                </span>
                            </>
                        )}
                    </div>

                    {/* Quick Fix / Action Advice */}
                    {remediation.text && (
                        <div className="text-xs text-[var(--text-secondary)] pt-1.5 mt-0.5 border-t border-dashed border-[var(--border-subtle)] flex items-baseline gap-1.5 line-clamp-2">
                            <span className="font-bold text-[var(--text-primary)] shrink-0">
                                {remediation.type}:
                            </span>
                            <span className="text-[var(--text-secondary)] line-clamp-1">
                                {remediation.text}
                            </span>
                        </div>
                    )}
                </div>

                {/* Right side metrics & status */}
                <div className="flex items-center gap-4 sm:gap-5 shrink-0 self-center">
                    {/* CVSS Score */}
                    {cvssScore != null ? (
                        <div className="flex flex-col items-center justify-center min-w-[36px]">
                            <span className="font-mono text-sm font-bold" style={{ color: colors.text }}>
                                {cvssScore.toFixed(1)}
                            </span>
                            <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                CVSS
                            </span>
                        </div>
                    ) : (
                        <div className="min-w-[36px] text-center font-mono text-xs text-[var(--text-muted)]">
                            –
                        </div>
                    )}

                    {/* Status Pill */}
                    <div
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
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
                        size={16}
                        className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                </div>
            </div>
        </div>
    );
}
