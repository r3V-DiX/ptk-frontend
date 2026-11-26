'use client';
// src/features/scans/components/score-hero/ScoreRing.tsx
// Score ring: gradient arc with a glowing end cap, tick marks, dashed inner ring, halo and count-up.

import { useId } from 'react';
import { useCountUp } from '@/hooks/use-count-up';

const SIZE = 168;
const CENTER = SIZE / 2;
const RADIUS = 60;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const TICK_RADIUS = 74;
const TICK_COUNT = 72;
const TICK_PERIOD = (2 * Math.PI * TICK_RADIUS) / TICK_COUNT;

interface Props {
    /** Null while no honest score exists. */
    score: number | null;
    color: string;
    animateIn: boolean;
}

export default function ScoreRing({ score, color, animateIn }: Props) {
    const gradientId = useId().replace(/:/g, '');
    const scoreShown = useCountUp(score ?? 0, 1300, 300);
    const scoreArc = score === null ? 0 : (score / 100) * CIRCUMFERENCE;

    const label =
        score === null
            ? 'Security score not available yet'
            : `Security score ${score} out of 100`;

    return (
        <div
            className="sh-ring relative mx-auto size-24 shrink-0 cursor-default sm:mx-0 sm:size-[112px]"
            role="img"
            aria-label={label}
        >
            <i className="sh-halo" aria-hidden />
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full overflow-visible" aria-hidden>
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor={color} />
                        <stop offset="1" stopColor={`color-mix(in srgb, ${color} 55%, white)`} />
                    </linearGradient>
                </defs>
                <circle
                    className="sh-ring-ticks"
                    cx={CENTER} cy={CENTER} r={TICK_RADIUS} fill="none" strokeWidth="5"
                    strokeDasharray={`1.2 ${TICK_PERIOD - 1.2}`}
                    style={{ stroke: 'color-mix(in srgb, var(--text-primary) 14%, transparent)' }}
                />
                <circle
                    className="sh-ring-dash"
                    cx={CENTER} cy={CENTER} r="52" fill="none" strokeWidth="1" strokeDasharray="2 5"
                    style={{ stroke: `color-mix(in srgb, ${color} 35%, transparent)` }}
                />
                <circle
                    cx={CENTER} cy={CENTER} r={RADIUS} fill="none" strokeWidth="9"
                    style={{ stroke: 'color-mix(in srgb, var(--text-primary) 8%, transparent)' }}
                />
                <circle
                    className="sh-ring-arc"
                    cx={CENTER} cy={CENTER} r={RADIUS} fill="none" strokeWidth="9" strokeLinecap="round"
                    transform={`rotate(-90 ${CENTER} ${CENTER})`}
                    stroke={`url(#${gradientId})`}
                    strokeDasharray={`${animateIn ? scoreArc : 0} ${CIRCUMFERENCE}`}
                />
                {score !== null && score > 0 && (
                    <g
                        className="sh-ring-cap"
                        style={{ transform: `rotate(${animateIn ? score * 3.6 : 0}deg)`, transformOrigin: `${CENTER}px ${CENTER}px` }}
                    >
                        <circle cx={CENTER} cy={CENTER - RADIUS} r="4.5" fill="white" strokeWidth="3" style={{ stroke: color }} />
                    </g>
                )}
            </svg>
            <div className="sh-ring-label pointer-events-none absolute inset-0 grid place-content-center text-center leading-none" aria-hidden>
                <b className="font-mono text-[24px] font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                    {score === null ? '–' : scoreShown}
                </b>
                <small className="mt-0.5 text-[9px] font-medium text-[var(--text-muted)]">out of 100</small>
            </div>
        </div>
    );
}
