'use client';
// src/features/reports/components/ReportsTrendChart.tsx
// Authoritative Pentoolkit V2 Reports Trend SVG Chart

import React, { useEffect, useRef, useState } from 'react';

interface ReportsTrendChartProps {
  points: { date: string; count: number }[];
}

export function ReportsTrendChart({ points }: ReportsTrendChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    setWidth(containerRef.current.clientWidth);
    const ro = new ResizeObserver((entries) => {
      if (entries[0]) setWidth(entries[0].contentRect.width);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  if (width === 0) {
    return <div ref={containerRef} className="w-full h-36" />;
  }

  const P = { top: 12, right: 12, bottom: 24, left: 28 };
  const H = 140;
  const W = width;
  const innerW = Math.max(10, W - P.left - P.right);
  const innerH = Math.max(10, H - P.top - P.bottom);

  const data = points && points.length > 0 ? points : [];
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const yMax = maxCount <= 4 ? 4 : Math.ceil(maxCount / 4) * 4;

  const xPos = (i: number) =>
    data.length <= 1 ? P.left + innerW / 2 : P.left + (i / (data.length - 1)) * innerW;
  const yPos = (v: number) => P.top + innerH - (v / yMax) * innerH;

  const pts = data.map((d, i) => `${xPos(i)},${yPos(d.count)}`);
  const maxLabels = width < 380 ? 4 : width < 600 ? 5 : 7;
  const step = Math.max(1, Math.ceil(data.length / maxLabels));

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <svg width={W} height={H} className="block overflow-visible">
        <defs>
          <linearGradient id="reports-trend-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Y Grid Lines */}
        {[0, Math.round(yMax / 2), yMax].map((v, i) => {
          const y = yPos(v);
          return (
            <g key={i}>
              <line
                x1={P.left}
                y1={y}
                x2={W - P.right}
                y2={y}
                stroke="var(--border-subtle)"
                strokeWidth="0.8"
                strokeDasharray={v === 0 ? 'none' : '3 4'}
              />
              <text
                x={P.left - 6}
                y={y + 3.5}
                textAnchor="end"
                fontSize="9.5"
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
              >
                {v}
              </text>
            </g>
          );
        })}

        {/* Area fill and Line */}
        {data.length > 1 && (
          <>
            <path
              d={`M ${pts.join(' L ')} L ${xPos(data.length - 1)},${P.top + innerH} L ${xPos(0)},${P.top + innerH} Z`}
              fill="url(#reports-trend-grad)"
            />
            <path
              d={`M ${pts.join(' L ')}`}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Data points */}
        {data.map((d, i) => {
          const cx = xPos(i);
          const cy = yPos(d.count);
          const dateLabel = new Date(d.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          return (
            <g key={i} className="group cursor-pointer">
              <title>{`${dateLabel}: ${d.count} report${d.count === 1 ? '' : 's'}`}</title>
              <circle
                cx={cx}
                cy={cy}
                r="3"
                fill="var(--bg-card)"
                stroke="var(--accent-primary)"
                strokeWidth="1.5"
              />
              <circle cx={cx} cy={cy} r="1.2" fill="var(--accent-primary)" />
            </g>
          );
        })}

        {/* X Axis Labels */}
        {data
          .filter((_, i) => i % step === 0 || i === data.length - 1)
          .map((d, idx) => {
            const origIdx = data.indexOf(d);
            const dateLabel = new Date(d.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            });
            return (
              <text
                key={idx}
                x={xPos(origIdx)}
                y={H - 4}
                textAnchor={origIdx === 0 ? 'start' : origIdx === data.length - 1 ? 'end' : 'middle'}
                fontSize="9.5"
                fill="var(--text-muted)"
                fontFamily="var(--font-sans)"
              >
                {dateLabel}
              </text>
            );
          })}
      </svg>
    </div>
  );
}
