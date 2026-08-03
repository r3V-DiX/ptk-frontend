// src/lib/utils/execution-coverage.ts
// Canonical execution coverage derivation for scan results.
// Used by scan detail, scan list, target scan history, scheduled scan history.

export type ExecutionCoverage = 'complete' | 'partial' | 'no_success' | 'unknown';

export interface ExecutionSummary {
    total:      number;
    successful: number;
    failed:     number;
    timedOut:   number;
    coverage:   ExecutionCoverage;
}

const TERMINAL_SCAN_STATUSES = new Set(['completed', 'failed', 'cancelled', 'timeout']);

/**
 * Derive execution coverage from tool_statuses.
 * Only meaningful once the scan is in a terminal state.
 * Returns 'unknown' for active scans or when tool_statuses is absent.
 */
export function deriveExecutionSummary(
    scanStatus: string,
    toolStatuses: Record<string, string> | null | undefined,
    tools: string[],
): ExecutionSummary {
    const isTerminal = TERMINAL_SCAN_STATUSES.has(scanStatus?.toLowerCase?.() ?? scanStatus);

    if (!isTerminal || !toolStatuses || Object.keys(toolStatuses).length === 0) {
        return { total: tools.length, successful: 0, failed: 0, timedOut: 0, coverage: 'unknown' };
    }

    const statuses   = Object.values(toolStatuses);
    const successful = statuses.filter(s => s === 'done').length;
    const failed     = statuses.filter(s => s === 'failed').length;
    const timedOut   = statuses.filter(s => s === 'timed_out').length;
    const total      = tools.length > 0 ? tools.length : statuses.length;

    let coverage: ExecutionCoverage;
    if (successful === 0 && (failed + timedOut) > 0) {
        coverage = 'no_success';
    } else if (successful > 0 && (failed + timedOut) > 0) {
        coverage = 'partial';
    } else if (successful > 0 && failed === 0 && timedOut === 0) {
        coverage = 'complete';
    } else {
        coverage = 'unknown';
    }

    return { total, successful, failed, timedOut, coverage };
}

/** Compact label for scan list rows. Returns null for complete/unknown (no badge needed). */
export function coverageCompactLabel(summary: ExecutionSummary): string | null {
    if (summary.coverage === 'complete' || summary.coverage === 'unknown') return null;
    if (summary.coverage === 'no_success') return 'No coverage';
    return `Partial · ${summary.successful}/${summary.total}`;
}

/** Warning prose for zero-findings empty states. */
export function coverageZeroFindingsText(summary: ExecutionSummary): { primary: string; secondary: string | null } {
    if (summary.coverage === 'no_success') {
        return {
            primary:   'No scan module completed successfully.',
            secondary: 'This result should not be interpreted as a clean security assessment.',
        };
    }
    if (summary.coverage === 'partial') {
        const parts: string[] = [];
        if (summary.failed > 0)  parts.push(`${summary.failed} failed`);
        if (summary.timedOut > 0) parts.push(`${summary.timedOut} timed out`);
        return {
            primary:   'No findings detected from completed modules.',
            secondary: `Some scan modules did not finish (${parts.join(', ')}), so coverage is incomplete.`,
        };
    }
    return { primary: 'No findings detected.', secondary: null };
}
