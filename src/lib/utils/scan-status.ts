// src/lib/utils/scan-status.ts
// Scan statuses arrive in UPPERCASE from the API. Normalise once here and look everything up by the result.
// Pure (no imports) so it can be unit-tested with `node --test`.

export function normalizeStatus(status: string | null | undefined): string {
    return (status ?? '').trim().toLowerCase();
}

const STATUS_LABEL: Record<string, string> = {
    completed: 'Completed',
    failed: 'Failed',
    cancelled: 'Cancelled',
    timeout: 'Timed out',
};

export function statusLabel(status: string | null | undefined): string {
    const s = normalizeStatus(status);
    if (!s) return 'Unknown';
    return STATUS_LABEL[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');
}

export function isCompletedStatus(status: string | null | undefined): boolean {
    return normalizeStatus(status) === 'completed';
}

/** Scans that ended without results: failed, cancelled or timed out. */
export function isUnsuccessfulStatus(status: string | null | undefined): boolean {
    const s = normalizeStatus(status);
    return s === 'failed' || s === 'cancelled' || s === 'timeout';
}
