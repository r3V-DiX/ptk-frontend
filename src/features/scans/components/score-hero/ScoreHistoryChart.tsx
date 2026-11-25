'use client';
// src/features/scans/components/score-hero/ScoreHistoryChart.tsx
// Plain-SVG line chart of this target's score over its completed scans. The drawing is one
// labelled image; hover, keyboard and touch go through real buttons laid over each point.

import { useEffect, useId, useMemo, useState } from 'react';
import { useAfterMount } from '@/hooks/use-after-mount';
import { useElementWidth } from '@/features/scans/hooks/use-element-width';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import {
    formatDateTime,
    dropRepeatedLabels,
    formatShortDate,
    layoutChart,
    pickLabelIndexes,
    type ChartBox,
    type HistoryEntry,
} from '@/features/scans/lib/score-history';
import { cssVars } from '../scan-report-style';

export const CHART_HEIGHT = 88;
const BOX: Omit<ChartBox, 'width' | 'height'> = { left: 26, right: 20, top: 22, bottom: 22 };
/** Minimum distance between two x-axis labels, in px. */
const LABEL_GAP = 62;
/** Pointer-target width for a lone point. */
const SOLO_HIT = 44;

interface Props {
    points: HistoryEntry[];
    /** Colour of the latest point (the current risk band). */
    color: string;
}

export default function ScoreHistoryChart({ points, color }: Props) {
    const gradientId = useId().replace(/:/g, '');
    const [measureRef, width] = useElementWidth<HTMLDivElement>();
    const go = useAfterMount();
    const [active, setActive] = useState<number | null>(null);

    const count = points.length;
    const layout = useMemo(
        () => (width > 0 ? layoutChart(points, { width, height: CHART_HEIGHT, ...BOX }) : null),
        [points, width],
    );

    useEffect(() => {
        if (active === null) return;
        const close = (event: PointerEvent) => {
            if (!(event.target instanceof Element) || !event.target.closest('[data-sh-chart]')) setActive(null);
        };
        document.addEventListener('pointerdown', close);
        return () => document.removeEventListener('pointerdown', close);
    }, [active]);

    const summary =
        count === 1
            ? `First scan of this site. Score ${points[0].score}.`
            : `Score history over ${count} scans: ${points.map(p => `${formatShortDate(p.time)} ${p.score}`).join(', ')}.`;

    const step = Math.min(0.38, 2.2 / count);
    const hitWidth = count === 1 ? SOLO_HIT : (width - BOX.left - BOX.right) / (count - 1);
    const labelIndexes =
        layout && count > 1
            ? new Set(dropRepeatedLabels(pickLabelIndexes(layout.xs, LABEL_GAP), i => formatShortDate(points[i].time)))
            : new Set<number>();

    // The tooltip rests on the latest point while hidden, and hugs the nearer edge so it never leaves the card.
    const shownIndex = active ?? count - 1;
    const shown = points[shownIndex];
    const tipX = layout ? layout.xs[shownIndex] : 0;
    const tipAlign = tipX < width * 0.28 ? 'start' : tipX > width * 0.72 ? 'end' : 'mid';
    const tipPlace =
        tipAlign === 'start' ? { left: Math.max(0, tipX - 14) }
        : tipAlign === 'end' ? { right: Math.max(0, width - tipX - 14) }
        : { left: tipX };

    return (
        <div
            ref={measureRef}
            data-sh-chart
            className={`relative w-full ${go ? 'sh-go' : ''}`}
            style={{ height: CHART_HEIGHT }}
        >
            {layout && (
                <>
                    <div role="img" aria-label={summary} className="absolute inset-0">
                        <svg width={width} height={CHART_HEIGHT} viewBox={`0 0 ${width} ${CHART_HEIGHT}`} className="block overflow-visible">
                            <defs>
                                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0" stopColor="var(--accent-primary)" stopOpacity="0.22" />
                                    <stop offset="1" stopColor="var(--accent-primary)" stopOpacity="0" />
                                </linearGradient>
                                <linearGradient id={`${gradientId}l`} gradientUnits="userSpaceOnUse" x1={BOX.left} x2={width - BOX.right} y1="0" y2="0">
                                    <stop offset="0" stopColor="var(--accent-primary)" stopOpacity="0.55" />
                                    <stop offset="1" stopColor={color} />
                                </linearGradient>
                            </defs>
                            {layout.guides.map(guide => (
                                <g key={guide.score}>
                                    <line
                                        x1={BOX.left} x2={width - BOX.right} y1={guide.y} y2={guide.y}
                                        stroke="var(--border-default)" strokeWidth="1" strokeDasharray="3 4"
                                    />
                                    <text x={BOX.left - 6} y={guide.y + 3} textAnchor="end" fontSize="9" fill="var(--text-muted)">
                                        {guide.score}
                                    </text>
                                </g>
                            ))}
                            {count > 1 && (
                                <>
                                    <path className="sh-area" d={layout.area} fill={`url(#${gradientId})`} />
                                    <path
                                        className="sh-line" d={layout.line} pathLength={1} fill="none"
                                        stroke={`url(#${gradientId}l)`} strokeWidth="3.5" strokeLinecap="round"
                                    />
                                </>
                            )}
                            {points.map((point, i) => {
                                const last = i === count - 1;
                                const tone = last ? color : 'var(--accent-primary)';
                                const x = layout.xs[i];
                                const y = layout.ys[i];
                                return (
                                    <g
                                        key={point.id}
                                        className="sh-node"
                                        data-active={active === i ? '' : undefined}
                                        style={cssVars({ '--i': i, '--step': `${step}s` })}
                                    >
                                        <circle className="sh-node-ring" cx={x} cy={y} r="9" fill={tone} />
                                        <circle
                                            cx={x} cy={y} r={last ? 5.5 : 4} strokeWidth="2.5"
                                            fill={last ? tone : 'var(--bg-card)'} stroke={tone}
                                        />
                                        {last && (
                                            <text
                                                x={x} y={y - 13} fontSize="12" fontWeight="700" fill={tone}
                                                stroke="var(--bg-card)" strokeWidth="4" strokeLinejoin="round" paintOrder="stroke"
                                                textAnchor={count === 1 ? 'middle' : 'end'}
                                            >
                                                {point.score}
                                            </text>
                                        )}
                                        {count > 1 && labelIndexes.has(i) && (
                                            <text
                                                x={x} y={CHART_HEIGHT - 6} fontSize="10.5" fontWeight="500" fill="var(--text-muted)"
                                                textAnchor={i === 0 ? 'start' : last ? 'end' : 'middle'}
                                            >
                                                {formatShortDate(point.time)}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                            {count === 1 && (
                                <text x={width / 2} y={CHART_HEIGHT - 6} fontSize="12" fill="var(--text-muted)" textAnchor="middle">
                                    First scan of this site
                                </text>
                            )}
                        </svg>
                    </div>

                    <ul className="absolute inset-0 m-0 list-none p-0">
                        {points.map((point, i) => {
                            const hitLeft = Math.max(0, layout.xs[i] - hitWidth / 2);
                            const hitRight = Math.min(width, layout.xs[i] + hitWidth / 2);
                            return (
                                <li key={point.id}>
                                    <button
                                        type="button"
                                        aria-label={`${formatDateTime(point.time)}: score ${point.score}, ${pluralise(point.issues, 'issue')}`}
                                        className="absolute top-0 h-full cursor-default rounded-md bg-transparent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                                        style={{ left: hitLeft, width: hitRight - hitLeft }}
                                        onPointerEnter={event => event.pointerType === 'mouse' && setActive(i)}
                                        onPointerLeave={event => event.pointerType === 'mouse' && setActive(current => (current === i ? null : current))}
                                        onFocus={() => setActive(i)}
                                        onBlur={() => setActive(current => (current === i ? null : current))}
                                        onClick={() => setActive(i)}
                                        onKeyDown={event => event.key === 'Escape' && setActive(null)}
                                    />
                                </li>
                            );
                        })}
                    </ul>

                    <div
                        aria-hidden
                        data-on={active === null ? undefined : ''}
                        data-align={tipAlign}
                        style={tipPlace}
                        className="sh-tip w-max rounded-lg bg-[var(--text-primary)] px-2.5 py-1.5 text-[11.5px] font-medium leading-tight text-[var(--bg-card)]"
                    >
                        <b className="tabular-nums">{shown.score}</b> · {formatDateTime(shown.time)} · {pluralise(shown.issues, 'issue')}
                    </div>
                </>
            )}
        </div>
    );
}
