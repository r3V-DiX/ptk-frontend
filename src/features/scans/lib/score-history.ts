// src/features/scans/lib/score-history.ts
// Pure maths for the score-history chart: turning completed scans into points, the Y range,
// the guide lines, a non-overshooting curve and non-overlapping axis labels. No React, no I/O.
// Kept free of runtime imports so it can be unit-tested directly.

/** Most points drawn: the latest scans, ending with the one being viewed. */
export const MAX_HISTORY_POINTS = 12;

const COUNT_KEYS = ['critical', 'high', 'medium', 'low', 'info'] as const;
type CountKey = (typeof COUNT_KEYS)[number];
type Counts = Record<CountKey, number>;

export interface HistoryScanInput {
    id: string;
    status: string;
    completed_at?: string | null;
    findings_count?: number | null;
    findings_by_severity?: Partial<Record<CountKey, unknown>> | null;
}

export interface HistoryEntry {
    id: string;
    /** Completion time, epoch ms. */
    time: number;
    score: number;
    /** Findings that cost score points (critical to low). */
    issues: number;
}

/** Issue count shown beside a score: findings that carry score weight. */
export function countIssues(counts: Counts): number {
    return counts.critical + counts.high + counts.medium + counts.low;
}

function readCounts(scan: HistoryScanInput): Counts | null {
    const raw = scan.findings_by_severity;
    const counts: Counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
    const hasKeys = raw != null && Object.keys(raw).length > 0;
    if (!hasKeys) return scan.findings_count === 0 ? counts : null;
    for (const key of COUNT_KEYS) {
        const value = raw[key] ?? 0;
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
        counts[key] = value;
    }
    return counts;
}

/** One chart point for a past scan, or null when it cannot be scored honestly (never zeroed). */
export function toHistoryEntry(scan: HistoryScanInput, scoreOf: (counts: Counts) => number): HistoryEntry | null {
    if (scan.status !== 'completed' || !scan.completed_at) return null;
    const time = Date.parse(scan.completed_at);
    if (Number.isNaN(time)) return null;
    const counts = readCounts(scan);
    if (!counts) return null;
    return { id: scan.id, time, score: scoreOf(counts), issues: countIssues(counts) };
}

/** Past scans oldest to newest, capped to the latest `limit`, ending with `current`. */
export function selectHistory(
    past: readonly HistoryEntry[],
    current: HistoryEntry,
    limit = MAX_HISTORY_POINTS,
): HistoryEntry[] {
    const seen = new Set<string>([current.id]);
    const earlier = past
        .filter(entry => {
            if (seen.has(entry.id) || entry.time > current.time) return false;
            seen.add(entry.id);
            return true;
        })
        .sort((a, b) => a.time - b.time || (a.id < b.id ? -1 : 1));
    return [...earlier.slice(-(limit - 1)), current];
}

/** Score change against the previous scan, or null for a first scan. */
export function scoreDelta(points: readonly HistoryEntry[]): number | null {
    if (points.length < 2) return null;
    return points[points.length - 1].score - points[points.length - 2].score;
}

export interface ScoreRange {
    lo: number;
    hi: number;
}

/** Y range padded to tens around the data. Never collapses, so a flat history still draws. */
export function scoreRange(scores: readonly number[]): ScoreRange {
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    return {
        lo: Math.max(0, Math.floor((min - 6) / 10) * 10),
        hi: Math.min(100, Math.ceil((max + 4) / 10) * 10),
    };
}

const GUIDE_SCORES = [50, 70, 90] as const;

/** Guide lines drawn only where they sit inside the range. */
export function guideScores({ lo, hi }: ScoreRange): number[] {
    return GUIDE_SCORES.filter(value => value > lo && value < hi);
}

interface Point {
    x: number;
    y: number;
}

const fmt = (value: number): string => String(Math.round(value * 100) / 100);

/** Smooth monotone cubic path: bends through every point and never overshoots the data. */
export function monotonePath(points: readonly Point[]): string {
    const n = points.length;
    if (n === 0) return '';
    const start = `M${fmt(points[0].x)} ${fmt(points[0].y)}`;
    if (n === 1) return start;
    if (n === 2) return `${start} L${fmt(points[1].x)} ${fmt(points[1].y)}`;

    const slope: number[] = [];
    for (let i = 0; i < n - 1; i++) {
        const dx = points[i + 1].x - points[i].x;
        slope.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx);
    }
    const tangent: number[] = [slope[0]];
    for (let i = 1; i < n - 1; i++) {
        const a = slope[i - 1];
        const b = slope[i];
        tangent.push(a * b <= 0 ? 0 : (2 * a * b) / (a + b));
    }
    tangent.push(slope[n - 2]);

    let path = start;
    for (let i = 0; i < n - 1; i++) {
        const { x: x0, y: y0 } = points[i];
        const { x: x1, y: y1 } = points[i + 1];
        const third = (x1 - x0) / 3;
        path += ` C${fmt(x0 + third)} ${fmt(y0 + tangent[i] * third)} ${fmt(x1 - third)} ${fmt(y1 - tangent[i + 1] * third)} ${fmt(x1)} ${fmt(y1)}`;
    }
    return path;
}

/** Indexes of axis labels to draw: first and last always, the rest only where they fit. */
export function pickLabelIndexes(xs: readonly number[], minGap: number): number[] {
    const n = xs.length;
    if (n <= 2) return xs.map((_, i) => i);
    const picked = [0];
    for (let i = 1; i < n - 1; i++) {
        if (xs[i] - xs[picked[picked.length - 1]] >= minGap && xs[n - 1] - xs[i] >= minGap) picked.push(i);
    }
    picked.push(n - 1);
    return picked;
}

/** Drops a label that repeats the one kept to its right, so scans from the same day show one date. */
export function dropRepeatedLabels(indexes: readonly number[], textOf: (index: number) => string): number[] {
    const kept: number[] = [];
    for (let i = indexes.length - 1; i >= 0; i--) {
        if (kept.length === 0 || textOf(indexes[i]) !== textOf(kept[0])) kept.unshift(indexes[i]);
    }
    return kept;
}

export interface ChartBox {
    width: number;
    height: number;
    left: number;
    right: number;
    top: number;
    bottom: number;
}

export interface ChartLayout {
    xs: number[];
    ys: number[];
    baseline: number;
    range: ScoreRange;
    guides: { score: number; y: number }[];
    line: string;
    area: string;
}

/** Positions every point inside the box. Points are spread evenly, so same-day scans never collide. */
export function layoutChart(points: readonly HistoryEntry[], box: ChartBox): ChartLayout {
    const range = scoreRange(points.map(point => point.score));
    const plotHeight = box.height - box.top - box.bottom;
    const plotWidth = box.width - box.left - box.right;
    const baseline = box.top + plotHeight;
    const yOf = (score: number) => box.top + (1 - (score - range.lo) / (range.hi - range.lo)) * plotHeight;
    const xs = points.map((_, i) => (points.length === 1 ? box.width / 2 : box.left + (i * plotWidth) / (points.length - 1)));
    const ys = points.map(point => yOf(point.score));
    const line = monotonePath(xs.map((x, i) => ({ x, y: ys[i] })));
    const area = points.length > 1 ? `${line} L${fmt(xs[xs.length - 1])} ${fmt(baseline)} L${fmt(xs[0])} ${fmt(baseline)}Z` : '';
    const guides = guideScores(range).map(score => ({ score, y: yOf(score) }));
    return { xs, ys, baseline, range, guides, line, area };
}

const SHORT_DATE = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const DATE_TIME = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
});

export const formatShortDate = (time: number): string => SHORT_DATE.format(time);
/** Date and time, so scans finished on the same day stay distinguishable. */
export const formatDateTime = (time: number): string => DATE_TIME.format(time);
