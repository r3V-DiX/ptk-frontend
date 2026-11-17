// src/features/targets/components/overview/overview-helpers.ts
// Pure logic for the Overview tab (no React runtime, no path aliases) so it can be unit-tested with `node --test`.
// Every number that reaches an SVG attribute or style value goes through `safeCount` / `clampPct` first.

import type { CSSProperties } from 'react';

/** Style object that also accepts CSS custom properties (e.g. `--i` for staggered motion). */
export type CssVars = CSSProperties & Record<`--${string}`, string | number>;

// ─── Numbers ─────────────────────────────────────────────────────────────────

/** A finite, non-negative number; anything else becomes 0. */
export function safeCount(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function clampPct(value: number): number {
    return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}

// ─── Severity ────────────────────────────────────────────────────────────────

export const SEVERITY_KEYS = ['critical', 'high', 'medium', 'low', 'info'] as const;
export type SeverityKey = (typeof SEVERITY_KEYS)[number];
export type SeverityCounts = Partial<Record<SeverityKey, number>>;

/** Plain-language meaning of each severity. */
export const SEVERITY_MEANING: Record<SeverityKey, string> = {
    critical: 'Fix right away. Attackers can use these easily.',
    high: 'Serious problems. Fix these soon.',
    medium: 'Worth fixing. Plan a time for them.',
    low: 'Small risk. Fix when you can.',
    info: 'For your awareness. No action needed.',
};

/** Keeps known severities only (keys are lowercased) with validated counts. */
export function readSeverityCounts(raw: Record<string, unknown> | null | undefined): SeverityCounts {
    const out: SeverityCounts = {};
    if (!raw) return out;
    for (const [key, value] of Object.entries(raw)) {
        const k = key.toLowerCase() as SeverityKey;
        if (SEVERITY_KEYS.includes(k)) out[k] = (out[k] ?? 0) + safeCount(value);
    }
    return out;
}

export function severityTotal(counts: SeverityCounts): number {
    return SEVERITY_KEYS.reduce((n, k) => n + safeCount(counts[k]), 0);
}

/** Whole-number share of `count` in `total`, 0 when the total is 0. */
export function severityPercent(count: number, total: number): number {
    const t = safeCount(total);
    return t > 0 ? Math.round(clampPct((safeCount(count) / t) * 100)) : 0;
}

/** Severities that have at least one finding, in display order. */
export function presentSeverities(counts: SeverityCounts): SeverityKey[] {
    return SEVERITY_KEYS.filter(k => safeCount(counts[k]) > 0);
}

export type InsightKind = 'urgent' | 'medium' | 'minor' | 'none';

export interface IdleInsight {
    kind: InsightKind;
    /** high + critical count for `urgent`, medium count for `medium`, otherwise 0. */
    count: number;
    /** Share of the TOTAL open findings. */
    percent: number;
    /** Severity the action button should open (critical first, then high). */
    fixFirst: SeverityKey | null;
}

/** The most useful single fact about the open findings, from `open_by_severity` only. */
export function buildIdleInsight(counts: SeverityCounts): IdleInsight {
    const total = severityTotal(counts);
    const urgent = safeCount(counts.critical) + safeCount(counts.high);
    const medium = safeCount(counts.medium);
    if (urgent > 0) {
        return { kind: 'urgent', count: urgent, percent: severityPercent(urgent, total), fixFirst: safeCount(counts.critical) > 0 ? 'critical' : 'high' };
    }
    if (medium > 0) return { kind: 'medium', count: medium, percent: severityPercent(medium, total), fixFirst: 'medium' };
    if (total > 0) return { kind: 'minor', count: 0, percent: 0, fixFirst: null };
    return { kind: 'none', count: 0, percent: 0, fixFirst: null };
}

// ─── Donut geometry ──────────────────────────────────────────────────────────

export interface DonutSlice {
    key: SeverityKey;
    count: number;
    percent: number;
    /** Arc length and start offset along the circumference (SVG user units). */
    length: number;
    start: number;
    /** Pop-out offset along the slice's own mid-angle. */
    dx: number;
    dy: number;
}

/**
 * Slices for a donut of radius `radius`. Gaps are only left between slices when there is more than one.
 * The pop-out direction comes from each slice's mid-angle, measured from the start of the circle.
 */
export function buildDonutSlices(counts: SeverityCounts, radius: number, gap = 5, pop = 11): DonutSlice[] {
    const total = severityTotal(counts);
    const keys = presentSeverities(counts);
    if (total <= 0 || radius <= 0) return [];
    const circumference = 2 * Math.PI * radius;
    const g = keys.length > 1 ? gap : 0;
    let offset = 0;
    return keys.map(key => {
        const count = safeCount(counts[key]);
        const share = (count / total) * circumference;
        const length = Math.max(0, share - g);
        const start = offset + g / 2;
        const mid = (start + length / 2) / radius;
        offset += share;
        return {
            key,
            count,
            percent: severityPercent(count, total),
            length,
            start,
            dx: Math.cos(mid) * pop,
            dy: Math.sin(mid) * pop,
        };
    });
}

/** Dash length of a progress ring for a 0–100 value. */
export function ringLength(value: number, radius: number): number {
    return (clampPct(value) / 100) * 2 * Math.PI * radius;
}

// ─── Scans ───────────────────────────────────────────────────────────────────

/** The fields of a /scans item the Overview reads. */
export interface ScanSource {
    id: string;
    status: string;
    tools?: string[] | null;
    findings_count?: number | null;
    findings_by_severity?: Record<string, number> | null;
    duration_seconds?: number | null;
    started_at?: string | null;
    completed_at?: string | null;
    created_at?: string | null;
}

export interface ScanRun {
    id: string;
    /** "#N" when every scan is loaded, otherwise the start time ("11:31", or "Oct 29" when scans span several days). */
    label: string;
    /** Lowercase status. */
    status: string;
    /** ISO time the scan started (falls back to created_at). */
    at: string | null;
    durationSeconds: number | null;
    findings: number;
    /** `null` means the API sent no breakdown (empty object); it is never invented. */
    severity: SeverityCounts | null;
    tools: string[];
}

function timeOf(iso: string | null | undefined): number | null {
    if (!iso) return null;
    const t = Date.parse(iso);
    return Number.isFinite(t) ? t : null;
}

function durationOf(scan: ScanSource): number | null {
    if (typeof scan.duration_seconds === 'number' && Number.isFinite(scan.duration_seconds) && scan.duration_seconds >= 0) {
        return scan.duration_seconds;
    }
    const start = timeOf(scan.started_at);
    const end = timeOf(scan.completed_at);
    return start !== null && end !== null && end >= start ? Math.round((end - start) / 1000) : null;
}

/** Labels for scans in run order. Position numbers are only trustworthy when all of the target's scans are loaded. */
function scanLabels(times: readonly (string | null)[], totalScans: number | undefined): string[] {
    if (totalScans === times.length) return times.map((_, i) => `#${i + 1}`);
    const dates = times.map(t => (timeOf(t) === null ? null : new Date(timeOf(t) as number)));
    const days = new Set(dates.map(d => (d ? d.toDateString() : '')));
    return dates.map(d => {
        if (!d) return '?';
        return days.size > 1
            ? d.toLocaleDateString('en', { month: 'short', day: 'numeric' })
            : d.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: false });
    });
}

/** Normalised scans in run order (oldest first). The API lists newest first, so scans without a usable time are reversed to match. */
export function toScanRuns(scans: readonly ScanSource[], normalizeStatus: (s: string) => string, totalScans?: number): ScanRun[] {
    const sorted = scans
        .map((scan, index) => {
            const at = scan.started_at ?? scan.created_at ?? null;
            return { scan, index, time: timeOf(at), at, breakdown: readSeverityCounts(scan.findings_by_severity) };
        })
        .sort((a, b) => (a.time ?? -Infinity) - (b.time ?? -Infinity) || b.index - a.index);
    const labels = scanLabels(sorted.map(r => r.at), totalScans);
    return sorted.map(({ scan, at, breakdown }, i) => ({
        id: scan.id,
        label: labels[i],
        status: normalizeStatus(scan.status),
        at: timeOf(at) === null ? null : at,
        durationSeconds: durationOf(scan),
        findings: safeCount(scan.findings_count),
        severity: severityTotal(breakdown) > 0 ? breakdown : null,
        tools: (scan.tools ?? []).filter((t): t is string => typeof t === 'string' && t.length > 0),
    }));
}

export function countOutcomes(runs: readonly ScanRun[]): { completed: number; failed: number } {
    let completed = 0;
    let failed = 0;
    for (const r of runs) {
        if (r.status === 'completed') completed += 1;
        else if (r.status === 'failed' || r.status === 'cancelled' || r.status === 'timeout') failed += 1;
    }
    return { completed, failed };
}

// ─── Chart points ────────────────────────────────────────────────────────────

export interface ChartPoint {
    /** Axis label shown under the point. */
    label: string;
    /** `null` draws a failure marker instead of a point. */
    value: number | null;
    run: ScanRun | null;
    /** ISO date for score-history points. */
    at: string | null;
}

/**
 * One entry per finished scan: completed scans plot `findings`, failed / cancelled / timed-out scans become
 * failure markers (`value: null`). Scans that are still queued or running are left out.
 */
export function buildFindingsPoints(runs: readonly ScanRun[]): ChartPoint[] {
    const points: ChartPoint[] = [];
    for (const run of runs) {
        if (run.status === 'completed') points.push({ label: run.label, value: run.findings, run, at: run.at });
        else if (run.status === 'failed' || run.status === 'cancelled' || run.status === 'timeout') {
            points.push({ label: run.label, value: null, run, at: run.at });
        }
    }
    return points;
}

export function countPlotted(points: readonly ChartPoint[]): number {
    return points.filter(p => p.value !== null).length;
}

export interface ScoreSample { score: number; recorded_at: string }

/** Score history for this target, oldest first. Samples with an invalid score or date are dropped. */
export function buildScorePoints(history: readonly ScoreSample[] | null | undefined): ChartPoint[] {
    return (history ?? [])
        .filter(h => Number.isFinite(h.score) && h.score >= 0 && timeOf(h.recorded_at) !== null)
        .sort((a, b) => (timeOf(a.recorded_at) ?? 0) - (timeOf(b.recorded_at) ?? 0))
        .map(h => ({ label: h.recorded_at, value: Math.min(100, h.score), run: null, at: h.recorded_at }));
}

/** The Score view needs at least two saved points for this target. */
export function hasScoreHistory(points: readonly ChartPoint[]): boolean {
    return countPlotted(points) >= 2;
}

// ─── Chart scale ─────────────────────────────────────────────────────────────

export interface ChartDomain {
    min: number;
    max: number;
    ticks: number[];
}

function niceStep(raw: number): number {
    if (raw <= 1) return 1;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / pow;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/** Findings axis: starts at 0, rounds up to a clean step and always leaves headroom above the highest value. */
export function findingsDomain(values: readonly number[]): ChartDomain {
    const highest = Math.max(1, ...values.map(safeCount));
    const step = niceStep(highest / 4);
    const max = (Math.floor(highest / step) + 1) * step;
    const ticks: number[] = [];
    for (let v = 0; v <= max; v += step) ticks.push(v);
    return { min: 0, max, ticks };
}

/** Score axis: the data range padded by 8 and clamped to 0–100, ticks every 5 or 10. */
export function scoreDomain(values: readonly number[]): ChartDomain {
    const clean = values.filter(Number.isFinite);
    const min = Math.max(0, Math.floor((Math.min(...clean) - 8) / 5) * 5);
    const max = Math.min(100, Math.ceil((Math.max(...clean) + 8) / 5) * 5);
    const step = max - min > 40 ? 10 : 5;
    const ticks: number[] = [];
    for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(v);
    return { min, max, ticks };
}

/** Maps `value` to a pixel offset inside `[0, size]` (0 = domain min). */
export function scaleValue(value: number, domain: ChartDomain, size: number): number {
    const span = domain.max - domain.min;
    return span > 0 ? ((value - domain.min) / span) * size : 0;
}

// ─── Security setup ──────────────────────────────────────────────────────────

export type SetupStepId = 'added' | 'scan' | 'ownership' | 'login' | 'fix';

export interface SetupInput {
    /** `undefined` while the scans are loading or failed to load: the step is hidden rather than guessed. */
    hasCompletedScan: boolean | undefined;
    isVerified: boolean;
    /** `undefined` while unknown or when the request failed: the step is hidden rather than guessed. */
    credentialsTotal: number | undefined;
    /** Open critical + high findings; `undefined` when the summary has no stats. */
    criticalHighOpen: number | undefined;
}

export interface SetupStep {
    id: SetupStepId;
    done: boolean;
}

/** The checklist is only shown once all of its data has loaded, so a partial list never reads as "3 of 3 done". */
export function isSetupReady(input: SetupInput): boolean {
    return input.hasCompletedScan !== undefined && input.credentialsTotal !== undefined && input.criticalHighOpen !== undefined;
}

/** A standalone target with scans loaded and none run yet gets the "Run a first scan" prompt. */
export function showFirstScanPrompt(input: { isGroup: boolean; scansReady: boolean; scanCount: number; totalScans: number }): boolean {
    return !input.isGroup && input.scansReady && input.scanCount === 0 && input.totalScans === 0;
}

export function deriveSetupSteps(input: SetupInput): SetupStep[] {
    const steps: SetupStep[] = [{ id: 'added', done: true }];
    if (input.hasCompletedScan !== undefined) steps.push({ id: 'scan', done: input.hasCompletedScan });
    steps.push({ id: 'ownership', done: input.isVerified });
    if (input.credentialsTotal !== undefined) steps.push({ id: 'login', done: input.credentialsTotal > 0 });
    if (input.criticalHighOpen !== undefined) steps.push({ id: 'fix', done: input.criticalHighOpen === 0 });
    return steps;
}

// ─── Formatting and paths ────────────────────────────────────────────────────

export function formatDuration(seconds: number | null): string {
    if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return '';
    const s = Math.round(seconds);
    if (s < 60) return `${s}s`;
    const rest = s % 60;
    return rest ? `${Math.floor(s / 60)}m ${rest}s` : `${Math.floor(s / 60)}m`;
}

/** "Oct 22" style date, or an empty string for a missing / invalid time. */
export function formatShortDate(iso: string | null): string {
    const t = timeOf(iso);
    return t === null ? '' : new Date(t).toLocaleDateString('en', { month: 'short', day: 'numeric' });
}

/** "Oct 22, 10:02" style date and time, or an empty string for a missing / invalid time. */
export function formatDateTime(iso: string | null): string {
    const t = timeOf(iso);
    return t === null ? '' : new Date(t).toLocaleString('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Smooth cubic path through `pts` (at least one point). */
export function smoothPath(pts: readonly (readonly [number, number])[]): string {
    if (pts.length === 0) return '';
    let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
    for (let i = 1; i < pts.length; i += 1) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        const mx = (ax + bx) / 2;
        d += ` C${mx.toFixed(2)} ${ay.toFixed(2)} ${mx.toFixed(2)} ${by.toFixed(2)} ${bx.toFixed(2)} ${by.toFixed(2)}`;
    }
    return d;
}
