'use client';
// src/features/dashboard/components/ScoreHistoryChart.tsx

import { useEffect, useRef, useState } from 'react';

export interface ScoreHistoryChartProps {
    data: { score: number; recorded_at: string }[];
}

export function ScoreHistoryChart({ data }: ScoreHistoryChartProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);

    useEffect(() => {
        if (!containerRef.current) return;
        setWidth(containerRef.current.clientWidth);
        const ro = new ResizeObserver(entries => { setWidth(entries[0].contentRect.width); });
        ro.observe(containerRef.current);
        return () => ro.disconnect();
    }, []);

    // Don't render SVG until we know the real width
    if (width === 0) return <div ref={containerRef} style={{ width: '100%', height: 160 }} />;

    if (!data || data.length < 2) return null;

    // Tighten left padding on narrow widths so Y-axis labels don't crowd the chart
    const leftPad = width < 300 ? 28 : 40;
    const P = { top: 20, right: 16, bottom: 36, left: leftPad };
    const H = 160, W = width;
    const innerW = W - P.left - P.right, innerH = H - P.top - P.bottom;

    const xPos = (i: number) => P.left + (i / (data.length - 1)) * innerW;
    const yPos = (v: number) => P.top + innerH - (v / 100) * innerH;
    const pts = data.map((d, i) => `${xPos(i)},${yPos(d.score)}`);

    // Score dot color via CSS vars — no hex
    const dotColor = (score: number) =>
        score >= 80 ? 'var(--status-success)' :
        score >= 60 ? 'var(--status-warning)' :
        'var(--status-error)';

    // Show fewer x-axis labels on narrow screens
    const maxLabels = width < 320 ? 4 : 7;

    return (
        <div ref={containerRef} style={{ width: '100%', overflowX: 'hidden' }}>
            <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
                <defs>
                    <linearGradient id="score-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
                    </linearGradient>
                </defs>

                {[0, 25, 50, 75, 100].map((v, i) => {
                    const y = yPos(v);
                    return (
                        <g key={i}>
                            <line x1={P.left} y1={y} x2={W - P.right} y2={y}
                                stroke="var(--border-default)" strokeWidth="0.8"
                                strokeDasharray={v === 0 ? 'none' : '3 4'}
                                strokeOpacity={v === 0 ? 0.8 : 0.4} />
                            <text x={P.left - 6} y={y + 4} textAnchor="end" fontSize="9"
                                fill="var(--text-muted)"
                                style={{ fontFamily: 'var(--font-mono)' }}>
                                {v}
                            </text>
                        </g>
                    );
                })}

                <path
                    d={`M ${pts.join(' L ')} L ${xPos(data.length - 1)},${P.top + innerH} L ${xPos(0)},${P.top + innerH} Z`}
                    fill="url(#score-grad)" />
                <path d={`M ${pts.join(' L ')}`} fill="none" stroke="var(--accent-primary)"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

                {data.map((d, i) => {
                    const c = dotColor(d.score);
                    const formattedScore = Number.isInteger(d.score) ? d.score.toString() : (Math.round(d.score * 10) / 10).toFixed(1);
                    const formattedDate = new Date(d.recorded_at).toLocaleDateString('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                    return (
                        <g key={i} className="cursor-pointer">
                            <title>{`Score: ${formattedScore}/100 (${formattedDate})`}</title>
                            <circle cx={xPos(i)} cy={yPos(d.score)} r="3.5"
                                fill="var(--bg-card)" stroke={c} strokeWidth="1.5" />
                            <circle cx={xPos(i)} cy={yPos(d.score)} r="1.5" fill={c} />
                        </g>
                    );
                })}

                {data
                    .filter((_, i) => i % Math.ceil(data.length / maxLabels) === 0)
                    .map((d) => {
                        const origIdx = data.indexOf(d);
                        return (
                            <text key={origIdx} x={xPos(origIdx)} y={H - 4}
                                textAnchor="middle" fontSize="9" fill="var(--text-muted)"
                                style={{ fontFamily: 'var(--font-mono)' }}>
                                {new Date(d.recorded_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                            </text>
                        );
                    })}

                <line x1={P.left} y1={P.top + innerH} x2={W - P.right} y2={P.top + innerH}
                    stroke="var(--border-default)" strokeWidth="1" />
            </svg>
        </div>
    );
}