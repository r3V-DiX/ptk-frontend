'use client';
// src/features/targets/components/overview/HeroScore.tsx
// Hero zone 1: score ring with grade badge, A–F scale with a marker, and the points to the next grade.

import { GRADE_COLOR, GRADE_FLOORS, gradeFor, isHealthyGrade, pointsToNextGrade } from '@/lib/utils/score-grade';
import { CountValue } from './CountValue';
import { clampPct, ringLength, type CssVars } from './overview-helpers';

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Bands worst to best, each as [grade, from, to] on the 0–100 scale. */
const BANDS = [...GRADE_FLOORS].reverse().map((g, i, all) => ({
    grade: g.grade,
    from: g.min,
    to: i === all.length - 1 ? 100 : all[i + 1].min,
}));

export function HeroScore({ score, isGroup }: { score: number | null; isGroup: boolean }) {
    const label = isGroup ? 'Aggregate risk' : 'Security score';
    if (score === null) {
        return (
            <div className="p-[18px_24px_20px]">
                <div className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]">{label}</div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--text-muted)]">Not assessed yet. Run a scan to get a score.</p>
            </div>
        );
    }

    const value = Math.round(clampPct(score));
    const grade = gradeFor(value);
    const color = GRADE_COLOR[grade];
    const healthy = isHealthyGrade(grade);
    const next = pointsToNextGrade(value);
    const arcStyle: CssVars = { '--c': CIRCUMFERENCE.toFixed(2), strokeDasharray: `${ringLength(value, RADIUS).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}` };

    return (
        <div className="p-[18px_24px_20px]">
            <div className="mb-2.5 text-[11.5px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]">{label}</div>
            <div className="relative mx-auto size-[128px]" role="img" aria-label={`${label} ${value} out of 100, grade ${grade}`}>
                <svg viewBox="0 0 172 172" className="size-full -rotate-90" aria-hidden="true">
                    <circle cx="86" cy="86" r={RADIUS} fill="none" stroke="var(--border-default)" strokeWidth="13" />
                    <circle className="ovw-arc" cx="86" cy="86" r={RADIUS} fill="none" stroke={color} strokeWidth="13" strokeLinecap="round" style={arcStyle} />
                </svg>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                    <b className="font-mono text-[34px] font-semibold leading-none tracking-[-0.045em] text-[var(--text-primary)]"><CountValue value={value} durationMs={600} /></b>
                    <small className="mt-1 text-[10px] font-semibold tracking-[0.08em] text-[var(--text-muted)]">OF 100</small>
                </div>
                <span
                    aria-hidden="true"
                    className="ovw-badge absolute bottom-0 right-0 grid size-[30px] place-items-center rounded-full border-[3px] border-[var(--bg-card)] text-[14px] font-bold text-white"
                    style={{ backgroundColor: color }}
                >
                    {grade}
                </span>
            </div>

            <div className="my-2.5 flex justify-center">
                <span
                    className="inline-flex items-center gap-[7px] rounded-full border px-2.5 py-[3px] text-[12px] font-semibold"
                    style={{
                        color: healthy ? 'var(--status-success)' : 'var(--sev-critical-text)',
                        backgroundColor: healthy ? 'var(--status-success-bg)' : 'var(--sev-critical-bg)',
                        borderColor: 'color-mix(in srgb, currentColor 30%, transparent)',
                    }}
                >
                    <i aria-hidden="true" className="size-[7px] rounded-full bg-current" />
                    {healthy ? 'Healthy' : 'At risk'} · Grade {grade}
                </span>
            </div>

            <div className="relative mb-1.5 mt-[18px] flex h-2.5 rounded-full" aria-hidden="true">
                {BANDS.map((b, i) => {
                    const style: CssVars = { '--i': i, width: `${b.to - b.from}%`, backgroundColor: GRADE_COLOR[b.grade], opacity: 0.85 };
                    return (
                        <i
                            key={b.grade}
                            className="ovw-band block h-full first:rounded-l-full last:rounded-r-full"
                            style={style}
                            title={`Grade ${b.grade}: score ${b.from}–${b.to === 100 ? 100 : b.to - 1}`}
                        />
                    );
                })}
                <span className="ovw-marker absolute -top-4 w-0" style={{ left: `${value}%` }}>
                    <span className="absolute -left-1.5 top-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-[var(--text-primary)]" />
                </span>
            </div>
            <div className="flex justify-between font-mono text-[10.5px] text-[var(--text-muted)]" aria-hidden="true">
                {BANDS.map(b => <span key={b.grade}>{b.grade}</span>)}
            </div>
            <p className="m-0 mt-2 text-center text-[12.5px] text-[var(--text-muted)]">
                {next
                    ? <><b className="text-[var(--text-primary)]">{next.points} more point{next.points === 1 ? '' : 's'}</b> to reach grade {next.grade}.</>
                    : 'Top grade reached.'}
            </p>
        </div>
    );
}
