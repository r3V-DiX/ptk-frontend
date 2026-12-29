'use client';
// src/features/targets/components/overview/LineChart.tsx
// Smooth area/line chart for the Overview: gradient fill, point markers with a halo, a guide line, failure
// markers and a tooltip. It sizes from its container and redraws on resize without replaying the intro.
// The SVG is decorative; each point has a real button (keyboard + screen reader) and a hidden data table.

import { useId, useState, type ReactNode } from 'react';
import { GRADE_COLOR, GRADE_FLOORS } from '@/lib/utils/score-grade';
import {
    scaleValue, smoothPath, type ChartDomain, type ChartPoint, type CssVars,
} from './overview-helpers';
import { useElementWidth } from './useElementWidth';

const BASE_MARGIN = { left: 36, right: 16, top: 16, bottom: 30 };

export type ChartVariant = 'area' | 'line' | 'bars' | '3d';

interface LineChartProps {
    /** Visual style. 'bars' and '3d' draw one column per scan (3d = extruded, with a floor slab). */
    variant?: ChartVariant;
    /** Curve the line between points (area/line only). */
    smooth?: boolean;
    points: readonly ChartPoint[];
    domain: ChartDomain;
    big: boolean;
    ariaLabel: string;
    /** Draw the A–F grade bands behind the line (score view). */
    bands?: boolean;
    active: number;
    onActive: (index: number) => void;
    onRest: () => void;
    tooltip: (point: ChartPoint) => ReactNode;
    pointLabel: (point: ChartPoint) => string;
    axisLabel: (point: ChartPoint) => string;
    /** Column headings and cells of the hidden data table. */
    tableCells: (point: ChartPoint) => string[];
    tableHead: string[];
}

export function LineChart({
    variant = 'area', smooth = true, points, domain, big, ariaLabel, bands = false, active, onActive, onRest, tooltip, pointLabel, axisLabel, tableCells, tableHead,
}: LineChartProps) {
    const [ref, width] = useElementWidth<HTMLDivElement>();
    const [hovering, setHovering] = useState(false);
    const uid = useId().replace(/:/g, '');
    const height = big ? 340 : 230;
    const columns = variant === 'bars' || variant === '3d';
    const mg = columns ? { ...BASE_MARGIN, left: 44, right: variant === '3d' ? 48 : 34 } : BASE_MARGIN;
    const innerW = Math.max(0, width - mg.left - mg.right);
    const innerH = height - mg.top - mg.bottom;
    const n = points.length;
    const xAt = (i: number) => mg.left + (n === 1 ? innerW / 2 : (i * innerW) / (n - 1));
    const yAt = (v: number) => mg.top + innerH - scaleValue(v, domain, innerH);
    const floorY = yAt(domain.min);

    const plotted = points.flatMap((p, i) => (p.value === null ? [] : [{ i, x: xAt(i), y: yAt(p.value) }]));
    const xy = plotted.map(p => [p.x, p.y] as const);
    const line = smooth ? smoothPath(xy) : xy.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
    const colStep = n > 1 ? innerW / (n - 1) : innerW;
    const bw = Math.max(6, Math.min(variant === '3d' ? 34 : 40, colStep * 0.6));
    const dx = variant === '3d' ? bw * 0.42 : 0;
    const dy = variant === '3d' ? bw * 0.26 : 0;
    const area = xy.length ? `${line} L${xy[xy.length - 1][0].toFixed(2)} ${floorY} L${xy[0][0].toFixed(2)} ${floorY} Z` : '';
    // Fit labels to the width (~68px per "Nov 25"-style label) so they never overlap.
    const maxLabels = Math.max(1, Math.floor(innerW / 68));
    const labelEvery = Math.max(1, Math.ceil(n / maxLabels));
    const stepPx = n > 1 ? innerW / (n - 1) : innerW;
    // Always label the last point; drop a regular label that would collide with it.
    const showLabel = (i: number) => i === n - 1 || (i % labelEvery === 0 && (n - 1 - i) * stepPx >= 68);

    const nearest = (clientX: number, left: number): number => {
        let best = 0;
        let bestD = Infinity;
        for (let i = 0; i < n; i += 1) {
            const d = Math.abs(xAt(i) - (clientX - left));
            if (d < bestD) { bestD = d; best = i; }
        }
        return best;
    };

    const act = points[active];
    const tipLeft = Math.min(Math.max(xAt(active), 120), Math.max(120, width - 120));

    return (
        <div ref={ref} className="relative w-full" onPointerLeave={() => { setHovering(false); onRest(); }}>
            {width > 0 && (
                <>
                    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block overflow-visible" role="img" aria-label={ariaLabel}>
                        <defs>
                            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0" stopColor="var(--accent-primary)" stopOpacity="0.28" />
                                <stop offset="1" stopColor="var(--accent-primary)" stopOpacity="0" />
                            </linearGradient>
                            <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0" stopColor="var(--accent-primary)" stopOpacity="0.85" />
                                <stop offset="1" stopColor="var(--accent-primary)" stopOpacity="0.3" />
                            </linearGradient>
                            <clipPath id={`${uid}-clip`}>
                                <rect className="ovw-reveal" x="0" y="-10" width={width} height={height + 20} />
                            </clipPath>
                        </defs>

                        {bands && GRADE_FLOORS.map((g, gi) => {
                            const top = Math.min(domain.max, gi === 0 ? 100 : GRADE_FLOORS[gi - 1].min);
                            const bottom = Math.max(domain.min, g.min);
                            if (top <= bottom) return null;
                            return (
                                <g key={g.grade}>
                                    <rect x={mg.left} y={yAt(top)} width={innerW} height={yAt(bottom) - yAt(top)} fill={GRADE_COLOR[g.grade]} fillOpacity="0.07" />
                                    <text x={mg.left + innerW - 6} y={yAt(top) + 14} textAnchor="end" className="font-mono" fontSize="10.5" fontWeight="700" fill={GRADE_COLOR[g.grade]}>{g.grade}</text>
                                </g>
                            );
                        })}

                        {domain.ticks.map(t => (
                            <g key={t}>
                                <line x1={mg.left} x2={mg.left + innerW} y1={yAt(t)} y2={yAt(t)} stroke="var(--border-default)" strokeDasharray="3 4" />
                                <text x={mg.left - 8} y={yAt(t) + 3.5} textAnchor="end" className="font-mono" fontSize="10.5" fill="var(--text-muted)">{t}</text>
                            </g>
                        ))}
                        {points.map((p, i) => showLabel(i) && (
                            <text key={i} x={xAt(i)} y={height - 9} textAnchor="middle" className="font-mono" fontSize="10.5" fill={p.value === null ? 'var(--sev-critical-text)' : 'var(--text-muted)'}>{axisLabel(p)}</text>
                        ))}

                        {variant === '3d' && innerW > 0 && (
                            <polygon points={`${mg.left},${floorY} ${mg.left + innerW},${floorY} ${mg.left + innerW + dx},${floorY - dy} ${mg.left + dx},${floorY - dy}`} fill="var(--accent-primary)" fillOpacity="0.07" stroke="var(--border-default)" />
                        )}

                        {columns && plotted.map((p, k) => {
                            const v = points[p.i].value ?? 0;
                            const top = Math.min(p.y, floorY - 2);
                            const x0 = p.x - bw / 2 - dx / 2;
                            const x1 = x0 + bw;
                            const on = p.i === active;
                            const style: CssVars = { '--i': k };
                            return (
                                <g key={p.i} className="ovw-col" style={style} opacity={hovering && !on ? 0.55 : 1} data-v={v}>
                                    {variant === '3d' ? (
                                        <>
                                            <polygon points={`${x1},${top} ${x1 + dx},${top - dy} ${x1 + dx},${floorY - dy} ${x1},${floorY}`} fill="var(--accent-primary)" />
                                            <polygon points={`${x1},${top} ${x1 + dx},${top - dy} ${x1 + dx},${floorY - dy} ${x1},${floorY}`} fill="#000" fillOpacity="0.28" />
                                            <rect x={x0} y={top} width={bw} height={floorY - top} fill="var(--accent-primary)" />
                                            <polygon points={`${x0},${top} ${x1},${top} ${x1 + dx},${top - dy} ${x0 + dx},${top - dy}`} fill="#fff" fillOpacity="0.38" />
                                            <polygon points={`${x0},${top} ${x1},${top} ${x1 + dx},${top - dy} ${x0 + dx},${top - dy}`} fill="var(--accent-primary)" fillOpacity="0.5" />
                                        </>
                                    ) : (
                                        <rect x={x0} y={top} width={bw} height={floorY - top} rx={Math.min(6, bw / 2)} fill={`url(#${uid}-bar)`} stroke="var(--accent-primary)" strokeWidth={on ? 2 : 1} />
                                    )}
                                </g>
                            );
                        })}

                        {!columns && line && (
                            <g clipPath={`url(#${uid}-clip)`}>
                                {variant === 'area' && <path className="ovw-area" d={area} fill={`url(#${uid}-fill)`} />}
                                <path d={line} fill="none" stroke="var(--accent-primary)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                            </g>
                        )}

                        {points.map((p, i) => {
                            if (p.value !== null) return null;
                            const x = xAt(i);
                            const style: CssVars = { '--i': i };
                            return (
                                <g key={i}>
                                    <circle cx={x} cy={floorY} r="13" fill="var(--status-error)" opacity={active === i ? 0.16 : 0} style={{ transition: 'opacity 200ms ease' }} />
                                    <path className="ovw-fx" style={style} d={`M${x - 5} ${floorY - 5}l10 10M${x + 5} ${floorY - 5}l-10 10`} stroke="var(--status-error)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                                </g>
                            );
                        })}

                        {!columns && <line className="ovw-guide" data-hot={hovering} x1="0" x2="0" y1={mg.top} y2={mg.top + innerH} stroke="var(--accent-primary)" strokeWidth="1.5" strokeDasharray="4 4" style={{ transform: `translateX(${xAt(active)}px)` }} />}

                        {!columns && plotted.map((p, k) => {
                            const style: CssVars = { '--i': k };
                            const on = p.i === active;
                            return (
                                <g key={p.i}>
                                    <circle className="ovw-halo" data-hot={on} cx={p.x} cy={p.y} r="13" fill="var(--accent-primary)" />
                                    <circle className="ovw-pt" style={style} cx={p.x} cy={p.y} r={on ? 7 : 4.5} fill={on ? 'var(--accent-primary)' : 'var(--bg-card)'} stroke="var(--accent-primary)" strokeWidth="2.2" />
                                </g>
                            );
                        })}
                    </svg>

                    <div
                        className="absolute"
                        style={{ left: mg.left, top: 0, width: innerW, height }}
                        onPointerMove={e => { setHovering(true); onActive(nearest(e.clientX, e.currentTarget.getBoundingClientRect().left - mg.left)); }}
                    >
                        {points.map((p, i) => (
                            <button
                                key={i}
                                type="button"
                                aria-label={pointLabel(p)}
                                className="ovw-hit absolute size-7 -translate-x-1/2 -translate-y-1/2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
                                style={{ left: xAt(i) - mg.left, top: p.value === null ? floorY : yAt(p.value) }}
                                onFocus={() => { setHovering(true); onActive(i); }}
                                onBlur={() => { setHovering(false); onRest(); }}
                            />
                        ))}
                    </div>

                    {hovering && act && (
                        <div
                            className="ovw-tooltip -translate-x-1/2 rounded-xl bg-[var(--text-primary)] px-3 py-[9px] text-[12.5px] leading-snug text-[var(--bg-card)] shadow-lg"
                            style={{ left: tipLeft, top: Math.max(4, (act.value === null ? floorY : yAt(act.value)) - 64) }}
                        >
                            {tooltip(act)}
                        </div>
                    )}

                    <table className="sr-only">
                        <caption>{ariaLabel}</caption>
                        <thead><tr>{tableHead.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
                        <tbody>{points.map((p, i) => <tr key={i}>{tableCells(p).map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
                    </table>
                </>
            )}
        </div>
    );
}
