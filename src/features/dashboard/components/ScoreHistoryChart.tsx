'use client';
// src/features/dashboard/components/ScoreHistoryChart.tsx

import { useEffect, useRef, useState } from 'react';

export interface ScoreHistoryChartProps {
    data: { score: number; recorded_at: string }[];
}

export function ScoreHistoryChart({ data }: ScoreHistoryChartProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(800);

    useEffect(() => {
        if (!containerRef.current) return;
        const ro = new ResizeObserver(entries => { setWidth(entries[0].contentRect.width); });
        ro.observe(containerRef.current);
        setWidth(containerRef.current.clientWidth);
        return () => ro.disconnect();
    }, []);

    if (!data || data.length < 2) return null;

    const P = { top: 20, right: 24, bottom: 40, left: 40 };
    const H = 160, W = width;
    const innerW = W - P.left - P.right, innerH = H - P.top - P.bottom;

    const xPos = (i: number) => P.left + (i / (data.length - 1)) * innerW;
    const yPos = (v: number) => P.top + innerH - (v / 100) * innerH;
    const pts = data.map((d, i) => `${xPos(i)},${yPos(d.score)}`);

    return (
        <div ref={containerRef} style={{ width: '100%' }}>
            <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
                <defs>
                    <linearGradient id="score-grad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00ff88" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#00ff88" stopOpacity="0.01" />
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
                            <text x={P.left - 8} y={y + 4} textAnchor="end" fontSize="9"
                                fill="var(--text-faint)"
                                style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                                {v}
                            </text>
                        </g>
                    );
                })}

                <path
                    d={`M ${pts.join(' L ')} L ${xPos(data.length - 1)},${P.top + innerH} L ${xPos(0)},${P.top + innerH} Z`}
                    fill="url(#score-grad)" />
                <path d={`M ${pts.join(' L ')}`} fill="none" stroke="#00ff88"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

                {data.map((d, i) => {
                    const c = d.score >= 80 ? '#00ff88' : d.score >= 60 ? '#ffaa00' : '#ff4444';
                    return (
                        <g key={i}>
                            <circle cx={xPos(i)} cy={yPos(d.score)} r="3.5"
                                fill="var(--bg-card)" stroke={c} strokeWidth="1.5" />
                            <circle cx={xPos(i)} cy={yPos(d.score)} r="1.5" fill={c} />
                        </g>
                    );
                })}

                {data
                    .filter((_, i) => i % Math.ceil(data.length / 7) === 0)
                    .map((d) => {
                        const origIdx = data.indexOf(d);
                        return (
                            <text key={origIdx} x={xPos(origIdx)} y={H - 6}
                                textAnchor="middle" fontSize="10" fill="var(--text-secondary)"
                                style={{ fontFamily: 'JetBrains Mono, monospace' }}>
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