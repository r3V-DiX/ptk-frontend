// src/app/dashboard/scans/bulk/[id]/bulk-failure.ts
// Dependency-free helpers that turn what the backend reported (a child scan's `error` and its per-tool error text) into
// display entries. The message text is never rewritten: a leading machine code ("SCAN_SSRF_BLOCKED: ...") is only
// split off so it can be shown as a badge, and everything else is passed through exactly as received.

import type { ChildPhase } from './bulk-scan-progress';

export interface FailureEntry {
    /** The tool that reported it, or null for the scan's own error. */
    source: string | null;
    /** A leading UPPER_SNAKE code, when the backend prefixed one. */
    code: string | null;
    /** The message exactly as reported (without the code prefix). */
    text: string;
    /** The message exactly as reported, prefix included, for copying. */
    raw: string;
}

export interface FailureLike {
    error?: string | null;
}

const CODE_PREFIX = /^([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)\s*:\s*([\s\S]+)$/;

export function splitErrorCode(message: string): { code: string | null; text: string } {
    const trimmed = message.trim();
    const match = CODE_PREFIX.exec(trimmed);
    return match ? { code: match[1], text: match[2].trim() } : { code: null, text: trimmed };
}

function entry(source: string | null, message: string): FailureEntry | null {
    const raw = message.trim();
    if (!raw) return null;
    const { code, text } = splitErrorCode(raw);
    return { source, code, text, raw };
}

/**
 * Why a target did not complete cleanly: the scan's own error when it failed or was cancelled, then each tool's error.
 * Empty when the backend reported nothing.
 */
export function describeFailure(
    scan: FailureLike,
    phase: ChildPhase,
    toolErrors: Readonly<Record<string, string>> | undefined,
    toolName: (id: string) => string,
): FailureEntry[] {
    const entries: FailureEntry[] = [];
    if ((phase === 'failed' || phase === 'cancelled') && typeof scan.error === 'string') {
        const own = entry(null, scan.error);
        if (own) entries.push(own);
    }
    for (const [id, message] of Object.entries(toolErrors ?? {})) {
        const tool = typeof message === 'string' ? entry(toolName(id), message) : null;
        if (tool) entries.push(tool);
    }
    return entries;
}

/** Heading for a target's failure details. */
export function failureTitle(phase: ChildPhase): string {
    if (phase === 'failed') return 'Scan failed';
    if (phase === 'cancelled') return 'Scan cancelled';
    return 'Tool errors';
}

/** Plain text for the clipboard: every entry as reported. */
export function failureCopyText(groups: readonly { heading?: string | null; entries: readonly FailureEntry[] }[]): string {
    return groups
        .map((group) => {
            const lines = group.entries.map((item) => (item.source ? `${item.source}: ${item.raw}` : item.raw));
            return group.heading ? [group.heading, ...lines].join('\n') : lines.join('\n');
        })
        .join('\n\n');
}
