'use client';
// src/features/dashboard/components/ScoreHistoryChart.tsx
// The one score-trend chart: used full-size by the posture trend card and
// compact by the hero. It always renders a graph from REAL points only
// (recorded snapshots + a live "today" point):
//   0 points → axes + grid with a neutral dashed placeholder line
//   1 point  → the real dot, with a neutral dashed placeholder line for continuity
//   2+       → the real trend, proportional in time; gaps > 2 days are dashed
// Placeholder visuals are decorative: no dots, no tooltip, aria-hidden, and
// never part of the range, delta or trend. Full (0–100) ⇄ Zoom (data range)
// has a tweened axis; the hover crosshair/tooltip snap to real points.

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { cn } from '@/lib/cn';
import { stagger, useTween } from './dashboard-motion';
import { SERIES_GAP_MS, fmtScore, smoothPath } from './dashboard-types';
import type { SeriesPoint } from './dashboard-types';

type Mode = 'full' | 'zoom';
type Pt = [number, number];

const LABEL_GAP = 48; // min px between two date labels
const PAD = {
  card:    { L: 32, R: 12, T: 12, B: 26 },
  compact: { L: 8,  R: 8,  T: 8,  B: 18 },
};
const TONE = {
  card: { line: 'var(--accent-primary)', grid: 'var(--border-subtle)', text: 'var(--text-muted)', dot: 'var(--bg-card)', cross: 'var(--border-strong)', fade: 0.16 },
  hero: { line: 'var(--db-hero-accent)', grid: 'rgba(255,255,255,0.12)', text: 'rgba(255,255,255,0.62)', dot: 'var(--db-hero)', cross: 'rgba(255,255,255,0.35)', fade: 0.28 },
};

const fmtDay = (ms: number) => new Date(ms).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Zoom window: data range ±1, widened to at least 4 points, kept within 0–100. */
function zoomRange(values: number[]): [number, number] {
  let lo = Math.max(0, Math.floor(Math.min(...values)) - 1);
  let hi = Math.min(100, Math.ceil(Math.max(...values)) + 1);
  while (hi - lo < 4) {
    if (hi < 100) hi += 1;
    if (hi - lo < 4 && lo > 0) lo -= 1;
  }
  return [lo, hi];
}

/** Indices to date-label: `priority` first (when they fit), then the rest evenly spread — never closer than LABEL_GAP px. */
function labelIndices(xs: number[], priority: number[]): number[] {
  const out: number[] = [];
  priority.forEach((i) => {
    if (!out.includes(i) && out.every((j) => Math.abs(xs[j] - xs[i]) >= LABEL_GAP)) out.push(i);
  });
  for (;;) {
    let best = -1;
    let bestD = LABEL_GAP - 1;
    xs.forEach((xi, i) => {
      if (out.includes(i)) return;
      const d = Math.min(...out.map((j) => Math.abs(xs[j] - xi)));
      if (d > bestD) { best = i; bestD = d; }
    });
    if (best < 0) return out;
    out.push(best);
  }
}

export function ScoreHistoryChart({ points, compact = false }: { points: SeriesPoint[]; compact?: boolean }) {
  const n = points.length;
  const values = points.map((p) => p.score);
  const [pick, setPick] = useState<Mode>('full');
  const mode: Mode = compact ? 'zoom' : n > 1 ? pick : 'full';
  const [tl, th] = mode === 'zoom' && n > 0 ? zoomRange(values) : [0, 100];
  const [lo, tweenLo] = useTween(tl);
  const [hi, tweenHi] = useTween(th);
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    tweenLo(tl);
    tweenHi(th);
  }, [tl, th, tweenLo, tweenHi]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w: W, h: H } = size;
  const { L, R, T, B } = compact ? PAD.compact : PAD.card;
  const tone = compact ? TONE.hero : TONE.card;

  const t0 = points[0]?.t ?? 0;
  const span = (points[n - 1]?.t ?? 0) - t0 || 1;
  const x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + ((points[i].t - t0) / span) * (W - L - R));
  const y = (s: number) => T + ((hi - s) / (hi - lo)) * (H - T - B);
  const pts: Pt[] = points.map((p, i) => [x(i), y(p.score)]);

  // Solid runs (smooth) and dashed gap segments (straight — no implied shape).
  const pieces: { pts: Pt[]; dashed: boolean }[] = [];
  const gapEnds: number[] = [];
  for (let i = 1; i < n; i++) {
    const last = pieces[pieces.length - 1];
    if (points[i].t - points[i - 1].t > SERIES_GAP_MS) {
      pieces.push({ pts: [pts[i - 1], pts[i]], dashed: true });
      gapEnds.push(i - 1, i);
    } else if (last && !last.dashed) {
      last.pts.push(pts[i]);
    } else {
      pieces.push({ pts: [pts[i - 1], pts[i]], dashed: false });
    }
  }

  const ticks = th - tl > 50
    ? [0, 25, 50, 75, 100]
    : Array.from({ length: 5 }, (_, k) => Math.round(tl + (k * (th - tl)) / 4));
  const gridTicks = compact ? ticks.filter((_, k) => k % 2 === 0) : ticks;
  const labels = n > 0 ? labelIndices(pts.map((p) => p[0]), [0, n - 1, ...gapEnds]) : [];

  const range = n > 1 ? `${fmtDay(t0)} – ${fmtDay(points[n - 1].t)}` : null;
  const note = n === 0 ? 'No historical data yet' : n === 1 ? `Only one recorded score · ${fmtDay(t0)}` : null;
  const current = n > 0 ? points[n - 1] : null;
  const hasLive = points.some((p) => p.live);
  const base = n === 0 ? y(50) : y(values[0]);

  const summary = note
    ? `${note}. ${n === 1 ? `Score ${fmtScore(values[0])} out of 100. ` : ''}The dashed grey line is a placeholder, not recorded data.`
    : `Security score trend, ${range}: ${fmtScore(values[0])} to ${fmtScore(values[n - 1])} out of 100 over ${n} points${gapEnds.length ? '; dashed segments span more than 2 days without recorded scores' : ''}.`;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (n === 0) return;
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    let k = 0;
    pts.forEach((p, i) => { if (Math.abs(p[0] - px) < Math.abs(pts[k][0] - px)) k = i; });
    setHover(k);
  };

  const dotR = compact ? 3 : 3.5;
  const showDot = (i: number) => n <= 12 || i === n - 1 || points[i].live || hover === i;
  const noteAtTop = n === 1 && y(values[0]) > T + (H - T - B) / 2;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <span className="flex items-center gap-2.5">
            <small className="text-xs text-[var(--text-muted)]">Score Trajectory</small>
            {n > 1 && (
              <span className="db-seg-ctl" style={{ ['--k' as string]: mode === 'zoom' ? 1 : 0 }} role="group" aria-label="Chart range">
                {(['full', 'zoom'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setPick(m)}
                    className={cn(
                      'relative z-10 h-6 cursor-pointer rounded-md px-2.5 text-[11.5px] font-medium capitalize transition-colors',
                      mode === m ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
                    )}
                  >
                    {m}
                  </button>
                ))}
              </span>
            )}
          </span>
          {current && (
            <span className="flex items-baseline gap-2 text-[11.5px] text-[var(--text-muted)]">
              <b className="font-mono text-[13px] text-[var(--text-primary)]">{fmtScore(current.score)}/100</b>
              {range ?? `Recorded ${fmtDay(current.t)}`}
            </span>
          )}
        </div>
      )}

      <div
        ref={boxRef}
        className={cn('db-chart', compact ? 'h-[72px] shrink-0' : 'min-h-[150px] flex-1')}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {W > 0 && H > 0 && (
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full" role="img" aria-label={summary}>
            <defs>
              <linearGradient id={compact ? 'db-spark-area' : 'db-trend-area'} gradientUnits="userSpaceOnUse" x1="0" y1={T} x2="0" y2={H - B}>
                <stop offset="0" stopColor={tone.line} stopOpacity={tone.fade} />
                <stop offset="1" stopColor={tone.line} stopOpacity="0" />
              </linearGradient>
            </defs>

            {gridTicks.map((g) => (
              <g key={`${mode}-${g}`}>
                <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke={tone.grid} />
                {!compact && <text x={L - 8} y={y(g) + 3} textAnchor="end" fontSize="9.5" fill={tone.text} className="font-mono">{g}</text>}
              </g>
            ))}
            {labels.map((i) => (
              <text key={i} x={clamp(pts[i][0], 18, W - 18)} y={H - 6} textAnchor="middle" fontSize="9.5" fill={tone.text}>{fmtDay(points[i].t)}</text>
            ))}

            {n < 2 && (
              <path aria-hidden="true" className="db-ph" d={`M${L},${base} H${W - R}`} fill="none" stroke={tone.text} strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="5 6" strokeLinecap="round" />
            )}

            {pieces.map((p, k) => {
              const line = p.dashed ? `M${p.pts[0][0]},${p.pts[0][1]} L${p.pts[1][0]},${p.pts[1][1]}` : smoothPath(p.pts);
              const edge = `L${p.pts[p.pts.length - 1][0]},${H - B} L${p.pts[0][0]},${H - B}Z`;
              return (
                <g key={k}>
                  <path className="db-fade-late" d={`${line} ${edge}`} fill={`url(#${compact ? 'db-spark-area' : 'db-trend-area'})`} />
                  <path
                    className={p.dashed ? 'db-fade-late' : 'db-draw'}
                    pathLength={p.dashed ? undefined : 1}
                    d={line}
                    fill="none"
                    stroke={tone.line}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={p.dashed ? '5 5' : undefined}
                  />
                </g>
              );
            })}

            {hover != null && n > 1 && <line x1={pts[hover][0]} x2={pts[hover][0]} y1={T} y2={H - B} stroke={tone.cross} strokeDasharray="3 3" />}
            {pts.map((p, i) => showDot(i) && (
              <circle
                key={i}
                className={cn('db-dot', n <= 12 && 'db-fade-late', hover === i && 'is-hv')}
                cx={p[0]}
                cy={p[1]}
                r={dotR}
                fill={points[i].live ? tone.dot : tone.line}
                stroke={points[i].live ? tone.line : tone.dot}
                strokeWidth="2"
              />
            ))}
          </svg>
        )}

        {note && !compact && W > 0 && (
          <div
            className="pointer-events-none absolute inset-x-0 flex justify-center"
            style={noteAtTop ? { top: T + 8 } : { bottom: B + 10 }}
          >
            <span className="db-in rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-[11.5px] text-[var(--text-muted)]" style={stagger(4)}>
              {note}
            </span>
          </div>
        )}

        {hover != null && W > 0 && (
          <div className="db-tip" style={{ ['--x' as string]: `${clamp(pts[hover][0], 44, W - 44)}px`, ['--y' as string]: `${pts[hover][1]}px` }}>
            <span className="opacity-60">{fmtDay(points[hover].t)}{points[hover].live && ' · Live'}</span>
            <b className="block text-[13px]">{fmtScore(values[hover])}</b>
          </div>
        )}
      </div>

      {compact ? (
        <small className="db-hero-muted text-[11.5px] leading-snug">{n === 1 ? `One recorded score · ${fmtDay(t0)}` : note ?? `${range} · ${n} points`}</small>
      ) : (
        (hasLive || gapEnds.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-[var(--text-muted)]" aria-hidden="true">
            <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-[var(--accent-primary)]" />Recorded</span>
            {hasLive && <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full border-2 border-[var(--accent-primary)]" />Live · today</span>}
            {gapEnds.length > 0 && <span className="inline-flex items-center gap-1.5"><i className="w-4 border-t-2 border-dashed border-[var(--accent-primary)]" />Over 2 days between scores</span>}
          </div>
        )
      )}
    </div>
  );
}
