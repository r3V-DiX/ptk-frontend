'use client';

import React, { useState } from 'react';
import { ChartLine, Info } from '@phosphor-icons/react';
import type { FirmwareEntropyData, FirmwareEntropyPoint } from '../types';

interface FirmwareEntropyChartProps {
  entropyData: FirmwareEntropyData | null;
  loading?: boolean;
}

export function FirmwareEntropyChart({ entropyData, loading }: FirmwareEntropyChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<FirmwareEntropyPoint | null>(null);

  if (loading) {
    return (
      <div className="p-8 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex flex-col items-center justify-center gap-2">
        <div className="w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
        <span className="text-xs text-[var(--text-secondary)]">Calculating Shannon entropy curve...</span>
      </div>
    );
  }

  if (!entropyData || !entropyData.data_points || entropyData.data_points.length === 0) {
    return (
      <div className="p-8 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-tertiary)]">
        No block entropy data available for this firmware image.
      </div>
    );
  }

  const points = entropyData.data_points;
  const width = 800;
  const height = 220;
  const padding = 30;

  const maxOffset = points[points.length - 1]?.offset || 1;

  // Build SVG path
  const svgPoints = points.map((p, idx) => {
    const x = padding + (idx / (points.length - 1)) * (width - 2 * padding);
    const y = height - padding - p.entropy * (height - 2 * padding);
    return { x, y, point: p };
  });

  const pathD = svgPoints.reduce((acc, curr, idx) => {
    return `${acc} ${idx === 0 ? 'M' : 'L'} ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }, '');

  const areaD = `${pathD} L ${(width - padding).toFixed(1)} ${(height - padding).toFixed(1)} L ${padding} ${(height - padding).toFixed(1)} Z`;

  return (
    <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <ChartLine size={18} className="text-purple-400" weight="duotone" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Shannon Block Entropy Map</h3>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Identifies encrypted partitions, compressed filesystems (SquashFS), and uncompressed text/code.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div>
            <span className="text-[var(--text-tertiary)]">Avg Entropy: </span>
            <span className="text-purple-400 font-semibold">{entropyData.average_entropy}</span>
          </div>
          <div>
            <span className="text-[var(--text-tertiary)]">Peak Block: </span>
            <span className="text-rose-400 font-semibold">{entropyData.highest_entropy_block}</span>
          </div>
        </div>
      </div>

      {/* SVG Chart Canvas */}
      <div className="relative w-full overflow-hidden bg-[var(--surface-base)] rounded-lg border border-[var(--border-subtle)] p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 select-none">
          {/* Defs for gradients */}
          <defs>
            <linearGradient id="entropyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Threshold Lines */}
          {/* High Entropy Threshold (0.88 - Encrypted/Compressed) */}
          <line
            x1={padding}
            y1={height - padding - 0.88 * (height - 2 * padding)}
            x2={width - padding}
            y2={height - padding - 0.88 * (height - 2 * padding)}
            stroke="#ef4444"
            strokeDasharray="4 4"
            strokeWidth="1"
            opacity="0.5"
          />
          <text
            x={width - padding - 4}
            y={height - padding - 0.88 * (height - 2 * padding) - 4}
            fill="#ef4444"
            fontSize="9"
            textAnchor="end"
            fontFamily="monospace"
          >
            0.88 (Encrypted / Compressed)
          </text>

          {/* Low Entropy Threshold (0.4) */}
          <line
            x1={padding}
            y1={height - padding - 0.4 * (height - 2 * padding)}
            x2={width - padding}
            y2={height - padding - 0.4 * (height - 2 * padding)}
            stroke="#3b82f6"
            strokeDasharray="4 4"
            strokeWidth="1"
            opacity="0.3"
          />
          <text
            x={width - padding - 4}
            y={height - padding - 0.4 * (height - 2 * padding) - 4}
            fill="#3b82f6"
            fontSize="9"
            textAnchor="end"
            fontFamily="monospace"
          >
            0.40 (Code / Text)
          </text>

          {/* Area Fill */}
          <path d={areaD} fill="url(#entropyGradient)" />

          {/* Line Path */}
          <path d={pathD} fill="none" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

          {/* Interactive Hover Points */}
          {svgPoints.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r={hoveredPoint === pt.point ? 5 : 2}
              className="cursor-pointer transition-all fill-purple-400 hover:fill-white"
              onMouseEnter={() => setHoveredPoint(pt.point)}
              onMouseLeave={() => setHoveredPoint(null)}
            />
          ))}
        </svg>

        {/* Tooltip Overlay */}
        {hoveredPoint && (
          <div className="absolute top-4 left-4 bg-[var(--surface-base)] border border-purple-500/30 rounded-lg px-3 py-1.5 shadow-lg text-xs pointer-events-none animate-in fade-in duration-100">
            <div className="text-purple-300 font-medium">{hoveredPoint.annotation}</div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Offset: <span className="font-mono text-[var(--text-primary)]">0x{hoveredPoint.offset.toString(16).toUpperCase()}</span> ({hoveredPoint.offset} B) • Entropy: <span className="font-mono text-purple-400 font-bold">{hoveredPoint.entropy}</span>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)] pt-1">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span>&gt; 0.88 Encrypted / Compressed Blocks</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
          <span>0.40 - 0.88 Machine Code & Executables</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
          <span>&lt; 0.40 Plaintext & Sparse Padding</span>
        </div>
      </div>
    </div>
  );
}
