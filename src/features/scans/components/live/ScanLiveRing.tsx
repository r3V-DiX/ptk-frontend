'use client';
// src/features/scans/components/live/ScanLiveRing.tsx
// Progress ring of the running view. Arc and percent follow the real progress value only.

import { useId } from 'react';
import { useAfterMount } from '@/hooks/use-after-mount';
import { useTweenedNumber } from '@/hooks/use-tweened-number';

const SIZE = 176;
const CENTER = SIZE / 2;
const RADIUS = 76;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface Props {
    /** Real progress, 0-100. */
    percent: number;
    caption: string;
}

export default function ScanLiveRing({ percent, caption }: Props) {
    const gradientId = useId().replace(/:/g, '');
    const armed = useAfterMount();
    const shown = Math.round(useTweenedNumber(percent));
    const arc = armed ? (percent / 100) * CIRCUMFERENCE : 0;

    return (
        <div
            className="relative mx-auto size-28 shrink-0 sm:mx-0 sm:size-[7.5rem]"
            role="progressbar"
            aria-label="Scan progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
        >
            <i className="sr-halo" aria-hidden />
            <i className="sr-halo sr-halo-2" aria-hidden />
            <i className="sr-dots" aria-hidden />
            <i className="sr-sweep" aria-hidden />
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full overflow-visible" aria-hidden>
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" style={{ stopColor: 'var(--c)' }} />
                        <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--c) 55%, white)' }} />
                    </linearGradient>
                </defs>
                <circle
                    cx={CENTER} cy={CENTER} r={RADIUS} fill="none" strokeWidth="8"
                    style={{ stroke: 'color-mix(in srgb, var(--text-primary) 8%, transparent)' }}
                    transform={`rotate(-90 ${CENTER} ${CENTER})`}
                />
                <circle
                    className="sr-ring-arc-live"
                    cx={CENTER} cy={CENTER} r={RADIUS} fill="none" strokeWidth="8" strokeLinecap="round"
                    stroke={`url(#${gradientId})`}
                    transform={`rotate(-90 ${CENTER} ${CENTER})`}
                    strokeDasharray={`${arc} ${CIRCUMFERENCE + 2}`}
                />
                <g className="sr-ring-orb" style={{ transform: `rotate(${armed ? percent * 3.6 : 0}deg)` }}>
                    <circle cx={CENTER} cy="12" r="5.5" />
                </g>
            </svg>
            <div className="sr-ring-text pointer-events-none absolute inset-0 grid place-content-center text-center leading-none">
                <b className="font-mono text-[30px] font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                    {shown}
                    <sup className="relative top-1.5 ml-px align-top text-sm font-semibold text-[var(--text-faint)]">%</sup>
                </b>
                <small className="mt-1.5 text-xs font-medium text-[var(--text-muted)]">{caption}</small>
            </div>
            <div className="sr-ring-check" aria-hidden>
                <svg viewBox="0 0 24 24"><path d="M5 12l5 5L19 7" /></svg>
            </div>
        </div>
    );
}
