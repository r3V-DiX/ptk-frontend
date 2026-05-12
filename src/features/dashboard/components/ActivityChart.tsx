'use client';
// src/features/dashboard/components/ActivityChart.tsx

import { useEffect, useRef, useState } from 'react';

export interface ActivityChartProps {
    data: { date: string; scans: number; vulnerabilities: number }[];
}

export function ActivityChart({ data }: ActivityChartProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(800);

    useEffect(() => {
        if (!containerRef.current) return;
        const ro = new ResizeObserver(entries => { setWidth(entries[0].contentRect.width); });
        ro.observe(containerRef.current);
        setWidth(containerRef.current.clientWidth);
        return () => ro.disconnect();
    }, []);

    if (!data || data.length === 0) return null;

    const P = { top: 20, right: 24, bottom: 40, left: 40 };
    const H = 160, W = width;
    const innerW = W - P.left - P.right, innerH = H - P.top - P.bottom;
    const overallMax = Math.max(...data.map(d => Math.max(d.scans, d.vulnerabilities)), 1);
    const xPos = (i: number) => P.left + (i / (data.length - 1)) * innerW;
    const yPos = (v: number) => P.top + innerH - (v / overallMax) * innerH;
    const scanPts = data.map((d, i) => `${xPos(i)},${yPos(d.scans)}`);
    const vulnPts = data.map((d, i) => `${xPos(i)},${yPos(d.vulnerabilities)}`);

    return (
        <div ref={containerRef} style={{ width: '100%' }}>
            <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
                <defs>
                    <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#00ff88" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="#00ff88" stopOpacity="0.01" />
                    </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((f, i) => {
                    const y = yPos(f * overallMax);
                    return (
                        <g key={i}>
                            <line x1={P.left} y1={y} x2={W - P.right} y2={y}
                                stroke="var(--border-default)" strokeWidth="0.8"
                                strokeDasharray={i === 0 ? 'none' : '3 4'}
                                strokeOpacity={i === 0 ? 0.8 : 0.4} />
                            <text x={P.left - 8} y={y + 4} textAnchor="end" fontSize="9"
                                fill="var(--text-faint)"
                                style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                                {Math.round(f * overallMax)}
                            </text>
                        </g>
                    );
                })}

                <path d={`M ${vulnPts.join(' L ')} L ${xPos(data.length - 1)},${P.top + innerH} L ${xPos(0)},${P.top + innerH} Z`}
                    fill="rgba(255,68,68,0.06)" />
                <path d={`M ${scanPts.join(' L ')} L ${xPos(data.length - 1)},${P.top + innerH} L ${xPos(0)},${P.top + innerH} Z`}
                    fill="url(#sg)" />
                <path d={`M ${vulnPts.join(' L ')}`} fill="none" stroke="#ff4444"
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
                <path d={`M ${scanPts.join(' L ')}`} fill="none" stroke="#00ff88"
                    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

                {data.map((d, i) => d.scans > 0 ? (
                    <g key={i}>
                        <circle cx={xPos(i)} cy={yPos(d.scans)} r="3.5"
                            fill="var(--bg-card)" stroke="#00ff88" strokeWidth="1.5" />
                        <circle cx={xPos(i)} cy={yPos(d.scans)} r="1.5" fill="#00ff88" />
                    </g>
                ) : null)}

                {data.map((d, i) => (
                    <text key={i} x={xPos(i)} y={H - 6} textAnchor="middle" fontSize="10"
                        fill="var(--text-secondary)"
                        style={{ fontFamily: 'JetBrains Mono, monospace' }}>
                        {new Date(d.date).toLocaleDateString('en', { weekday: 'short' })}
                    </text>
                ))}

                <line x1={P.left} y1={P.top + innerH} x2={W - P.right} y2={P.top + innerH}
                    stroke="var(--border-default)" strokeWidth="1" />
            </svg>
        </div>
    );
}