'use client';

import React, { useState } from 'react';
import { Activity, Info, TrendingUp, Layers } from 'lucide-react';
import type { FirmwareEntropyData, FirmwareEntropyPoint } from '../types';

interface FirmwareEntropyChartProps {
  entropyData: FirmwareEntropyData | null;
  loading?: boolean;
}

export function FirmwareEntropyChart({ entropyData, loading }: FirmwareEntropyChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<FirmwareEntropyPoint | null>(null);

  if (loading) {
    return (
      <div className="p-10 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col items-center justify-center gap-3">
        <div className="size-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <span className="text-xs font-mono text-[var(--text-muted)]">Calculating Shannon block entropy curve...</span>
      </div>
    );
  }

  if (!entropyData || !entropyData.data_points || entropyData.data_points.length === 0) {
    return (
      <div className="p-10 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs text-center text-xs font-mono text-[var(--text-muted)]">
        No block entropy data available for this firmware image.
      </div>
    );
  }

  const points = entropyData.data_points;
  const width = 800;
  const height = 220;
  const padding = 30;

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
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs p-6 sm:p-7 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
            <Activity size={18} strokeWidth={2.2} />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
              Shannon Block Entropy Distribution
            </h3>
            <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5 m-0">
              Visualizes encrypted partitions ($H \ge 0.88$), compressed blobs, and plaintext sections
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="px-3 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
            Mean $H$: <strong className="text-indigo-400 font-bold">{entropyData.average_entropy}</strong>
          </span>
          <span className="px-3 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
            Peak: <strong className="text-rose-400 font-bold">{entropyData.highest_entropy_block}</strong>
          </span>
        </div>
      </div>

      {/* SVG Chart Canvas */}
      <div className="relative w-full overflow-hidden bg-[var(--bg-elevated)]/60 rounded-xl border border-[var(--border-default)] p-4 shadow-inner">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 select-none">
          <defs>
            <linearGradient id="entropyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Threshold Lines */}
          <line
            x1={padding}
            y1={height - padding - 0.88 * (height - 2 * padding)}
            x2={width - padding}
            y2={height - padding - 0.88 * (height - 2 * padding)}
            stroke="#f43f5e"
            strokeDasharray="4 4"
            strokeWidth="1.2"
            opacity="0.6"
          />
          <text
            x={width - padding - 8}
            y={height - padding - 0.88 * (height - 2 * padding) - 6}
            textAnchor="end"
            fill="#f43f5e"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="bold"
          >
            0.88 Encrypted/Compressed
          </text>

          <line
            x1={padding}
            y1={height - padding - 0.5 * (height - 2 * padding)}
            x2={width - padding}
            y2={height - padding - 0.5 * (height - 2 * padding)}
            stroke="var(--border-default)"
            strokeDasharray="2 2"
            strokeWidth="1"
            opacity="0.5"
          />

          {/* Area Fill */}
          <path d={areaD} fill="url(#entropyGradient)" />

          {/* Line Path */}
          <path d={pathD} fill="none" stroke="#818cf8" strokeWidth="2.2" strokeLinecap="round" />

          {/* Interactive Hover Nodes */}
          {svgPoints.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={hoveredPoint?.offset === pt.point.offset ? 5 : 2.5}
              className="cursor-pointer transition-all fill-indigo-400 hover:fill-rose-400"
              onMouseEnter={() => setHoveredPoint(pt.point)}
            />
          ))}
        </svg>

        {/* Hover Tooltip Overlay */}
        {hoveredPoint && (
          <div className="absolute top-3 right-3 p-3 bg-[var(--bg-card)]/95 backdrop-blur-md border border-indigo-500/30 rounded-xl shadow-lg text-xs font-mono space-y-1">
            <div className="text-[var(--text-muted)] text-[10px]">OFFSET {hoveredPoint.offset}</div>
            <div className="text-[var(--text-primary)] font-bold">
              Entropy: <span className="text-indigo-400">{hoveredPoint.entropy.toFixed(3)}</span>
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] font-sans">{hoveredPoint.annotation || 'Raw Data Block'}</div>
          </div>
        )}
      </div>

      {/* Legend & Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono">
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <span className="size-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
          <span className="text-[var(--text-secondary)]">Detected Partitions:</span>
          <strong className="text-[var(--text-primary)] ml-auto">{(entropyData.detected_partitions || []).length} zones</strong>
        </div>
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <span className="size-2 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50" />
          <span className="text-[var(--text-secondary)]">ELF Code / Data:</span>
          <strong className="text-[var(--text-primary)] ml-auto">Balanced</strong>
        </div>
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
          <span className="text-[var(--text-secondary)]">Plaintext / Padding:</span>
          <strong className="text-[var(--text-primary)] ml-auto">Analyzed</strong>
        </div>
      </div>
    </div>
  );
}
