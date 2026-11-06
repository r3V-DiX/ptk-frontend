// src/features/targets/components/target-info.ts
// Pure logic for the Target info popup (no React / no path aliases, so it can be unit-tested with `node --test`).

export interface InfoScan {
    status: string;
    started_at?: string | null;
    created_at?: string | null;
    duration_seconds?: number | null;
    findings_count?: number | null;
}

export interface InfoTarget {
    is_group: boolean;
    created_at: string;
    updated_at?: string | null;
    last_scanned_at: string | null;
    created_by_name?: string | null;
    is_verified?: boolean;
    verified_at?: string | null;
    verification_method?: string | null;
    score?: number | null;
}

export type InfoRow =
    | { kind: 'added'; name: string | null; at: string }
    | { kind: 'scan'; at: string; status: string | null; durationSeconds: number | null; findings: number | null }
    | { kind: 'updated'; at: string }
    | { kind: 'ownership'; verified: boolean; method: string | null; at: string | null }
    | { kind: 'score'; score: number };

const NAME_MAX = 80;
const UPDATED_MIN_GAP_MS = 60_000;

const METHOD_LABEL: Record<string, string> = {
    DNS_TXT: 'DNS TXT',
    HTTP_WELL_KNOWN: 'HTTP File',
};

export function toTime(iso: string | null | undefined): number | null {
    if (!iso) return null;
    const t = new Date(iso).getTime();
    return Number.isNaN(t) ? null : t;
}

/** Trimmed creator name clamped to 80 characters, or `null` when absent or blank. */
export function creatorName(raw: string | null | undefined): string | null {
    if (typeof raw !== 'string') return null;
    const name = raw.trim();
    return name ? name.slice(0, NAME_MAX) : null;
}

/** Up to two initials from the first and last word. */
export function initials(name: string): string {
    const words = name.split(/\s+/).filter(Boolean);
    const pick = words.length > 1 ? [words[0], words[words.length - 1]] : words.slice(0, 1);
    return pick.map(w => Array.from(w)[0] ?? '').join('').toUpperCase();
}

/** Known code → label; an unknown code is formatted ("SOME_CODE" → "Some code"), never shown raw. */
export function methodLabel(code: string | null | undefined): string | null {
    const c = (code ?? '').trim();
    if (!c) return null;
    if (METHOD_LABEL[c]) return METHOD_LABEL[c];
    const s = c.replace(/_/g, ' ').toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Newest scan by started_at, falling back to created_at. Scans with no valid time are ignored. */
export function newestScan(scans: readonly InfoScan[]): { scan: InfoScan; at: string } | null {
    let best: { scan: InfoScan; at: string; t: number } | null = null;
    for (const scan of scans) {
        const at = toTime(scan.started_at) !== null ? scan.started_at : scan.created_at;
        const t = toTime(at);
        if (at && t !== null && (!best || t > best.t)) best = { scan, at, t };
    }
    return best ? { scan: best.scan, at: best.at } : null;
}

/** "Last updated" only adds information when it is more than a minute after creation. */
export function updatedDiffers(created: string | null | undefined, updated: string | null | undefined): boolean {
    const c = toTime(created);
    const u = toTime(updated);
    return c !== null && u !== null && Math.abs(u - c) > UPDATED_MIN_GAP_MS;
}

function clampScore(score: number): number {
    return Math.min(100, Math.max(0, Math.round(score)));
}

/** Rows in display order. A row without valid data is left out. */
export function buildRows(target: InfoTarget, scans: readonly InfoScan[]): InfoRow[] {
    const rows: InfoRow[] = [];

    if (toTime(target.created_at) !== null) {
        rows.push({ kind: 'added', name: creatorName(target.created_by_name), at: target.created_at });
    }

    const newest = newestScan(scans);
    if (newest) {
        const { scan, at } = newest;
        rows.push({
            kind: 'scan', at,
            status: scan.status?.trim() ? scan.status : null,
            durationSeconds: typeof scan.duration_seconds === 'number' && scan.duration_seconds >= 0 ? scan.duration_seconds : null,
            findings: typeof scan.findings_count === 'number' ? scan.findings_count : null,
        });
    } else if (target.last_scanned_at && toTime(target.last_scanned_at) !== null) {
        rows.push({ kind: 'scan', at: target.last_scanned_at, status: null, durationSeconds: null, findings: null });
    }

    if (target.updated_at && updatedDiffers(target.created_at, target.updated_at)) {
        rows.push({ kind: 'updated', at: target.updated_at });
    }

    if (typeof target.is_verified === 'boolean') {
        const verified = target.is_verified;
        rows.push({
            kind: 'ownership', verified,
            method: verified ? methodLabel(target.verification_method) : null,
            at: verified && toTime(target.verified_at) !== null ? target.verified_at ?? null : null,
        });
    }

    if (typeof target.score === 'number' && Number.isFinite(target.score)) {
        rows.push({ kind: 'score', score: clampScore(target.score) });
    }
    return rows;
}

/** "1m 5s" / "45s". */
export function formatDuration(seconds: number): string {
    const s = Math.round(seconds);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    return s % 60 ? `${m}m ${s % 60}s` : `${m}m`;
}
