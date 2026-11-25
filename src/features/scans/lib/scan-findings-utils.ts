// src/features/scans/lib/scan-findings-utils.ts
// Pure text helpers for finding cards. Every returned string is rendered as React text
// (never as HTML), so scan-derived content is escaped by React.

import type { Finding } from '@/features/findings/services/findings.service';

/** Strip markdown/entity noise from a single line of scanner or AI text. */
export function stripMarkdown(raw: string): string {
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
        .replace(/^\d+[.)]\s*/, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/~~([^~]+)~~/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/_([^_]+)_/g, '$1')
        .replace(/[*_`~]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

/** Plain-language explanation shown under a finding title. */
export function getFindingSummary(finding: Finding): string {
    const remediation = finding.ai_remediation;
    if (remediation && typeof remediation.what_it_means === 'string' && remediation.what_it_means.trim()) {
        return stripMarkdown(remediation.what_it_means.trim().split('\n')[0]);
    }
    if (typeof finding.description === 'string' && finding.description.trim()) {
        return stripMarkdown(finding.description.trim().split('\n')[0]);
    }
    return '';
}

/** Ordered "How to fix" steps, from structured AI steps or the legacy flat text. */
export function getFixSteps(finding: Finding): string[] {
    const remediation = finding.ai_remediation;
    if (!remediation) return [];
    const raw: unknown = remediation;
    if (typeof raw === 'object' && raw !== null && '__error__' in raw) return [];
    const steps = Array.isArray(remediation.steps) ? remediation.steps : [];
    const source = steps.length > 0
        ? steps
        : typeof remediation.text === 'string'
            ? remediation.text.split('\n')
            : [];
    return source
        .filter((step): step is string => typeof step === 'string')
        .map(stripMarkdown)
        .filter(Boolean);
}

const OWASP_CODE = /\b(API\d{1,2}|A(?:0[1-9]|10))(?::(\d{4}))?\b/i;

/**
 * Display-only normaliser for `owasp_category`. Scanner output sometimes carries leaked
 * markup (e.g. `A07:2021</anwasp> <parameter name="cvss_score">7.5`). An OWASP code wins
 * when present; otherwise tag-like text is stripped. Returns null when nothing is left,
 * so callers can fall back to the tool name (punctuation-only values such as "-" count as empty). The result is rendered as plain text only.
 */
export function normaliseCategory(raw: string | null | undefined): string | null {
    if (typeof raw !== 'string') return null;
    const code = raw.match(OWASP_CODE);
    if (code) return code[2] ? `${code[1]}:${code[2]}`.toUpperCase() : code[1].toUpperCase();
    const text = raw
        .replace(/<[^>]*>?/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return /[a-z0-9]/i.test(text) ? text : null;
}

export function formatCweTag(cwe?: string | null): string | null {
    const trimmed = cwe?.trim();
    if (!trimmed) return null;
    return trimmed.toUpperCase().startsWith('CWE-') ? trimmed.toUpperCase() : `CWE-${trimmed}`;
}

/** Evidence exactly as the scanner reported it, only trimmed. What is shown and what is copied are both this string. */
export function plainEvidence(raw: unknown): string {
    return typeof raw === 'string' ? raw.trim() : '';
}

/** Normalise scanner evidence: drop markdown headings and collapse blank runs. */
export function cleanEvidence(raw: unknown): string {
    if (typeof raw !== 'string' || !raw.trim()) return '';
    return raw
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/\s+#{1,6}$/gm, '')
        .replace(/\n{3,}/g, '\n\n')
        .split('\n')
        .map(line => line.trimEnd())
        .join('\n')
        .trim();
}

export type EvidenceTone = 'command' | 'comment' | 'plain';

export interface EvidenceLine {
    text: string;
    tone: EvidenceTone;
    /** True when the line reports something missing, so it is highlighted. */
    missing: boolean;
}

const MISSING_PATTERN = /not found|not present|no .*record|missing|\(empty\)/i;

export function parseEvidence(evidence: string): EvidenceLine[] {
    return evidence.split('\n').map(text => {
        const trimmed = text.trim();
        const tone: EvidenceTone = trimmed.startsWith('$')
            ? 'command'
            : trimmed.startsWith('#') || trimmed.startsWith(';;')
                ? 'comment'
                : 'plain';
        return { text, tone, missing: MISSING_PATTERN.test(text) };
    });
}

/** Copy text to the clipboard. Resolves false when the browser refuses. */
export async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
}
