'use client';

import React, { useState, useRef, useMemo } from 'react';
import {
  Activity,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Layers,
  HardDrive,
  Cpu,
  Archive,
  FileCode,
  Shield,
  Search,
  Sparkles,
  ChevronRight,
  Info,
} from 'lucide-react';
import type { FirmwareEntropyData, FirmwareEntropyPoint, FirmwarePartition } from '../types';

interface FirmwareEntropyChartProps {
  entropyData: FirmwareEntropyData | null;
  loading?: boolean;
}

// ─── UTILITY FORMATTERS ───────────────────────────────────────────────────────

export function formatHexAddress(offset: number): string {
  return '0x' + Math.max(0, offset).toString(16).toUpperCase().padStart(8, '0');
}

export function formatHumanBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${bytes} B`;
}

export function getPartitionColor(type?: string): {
  bg: string;
  border: string;
  text: string;
  badge: string;
  svgFill: string;
} {
  switch (type) {
    case 'filesystem':
      return {
        bg: 'bg-cyan-500/10',
        border: 'border-cyan-500/30',
        text: 'text-cyan-400',
        badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        svgFill: 'rgba(6, 182, 212, 0.12)',
      };
    case 'kernel':
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        text: 'text-amber-400',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        svgFill: 'rgba(245, 158, 11, 0.12)',
      };
    case 'bootloader':
      return {
        bg: 'bg-violet-500/10',
        border: 'border-violet-500/30',
        text: 'text-violet-400',
        badge: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
        svgFill: 'rgba(139, 92, 246, 0.12)',
      };
    case 'compressed':
      return {
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/30',
        text: 'text-rose-400',
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        svgFill: 'rgba(244, 63, 94, 0.12)',
      };
    case 'archive':
      return {
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/30',
        text: 'text-indigo-400',
        badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        svgFill: 'rgba(99, 102, 241, 0.12)',
      };
    case 'device_tree':
      return {
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/30',
        text: 'text-emerald-400',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        svgFill: 'rgba(16, 185, 129, 0.12)',
      };
    default:
      return {
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/30',
        text: 'text-blue-400',
        badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        svgFill: 'rgba(59, 130, 246, 0.10)',
      };
  }
}

export function getPartitionIcon(type?: string) {
  switch (type) {
    case 'filesystem':
      return HardDrive;
    case 'kernel':
      return Cpu;
    case 'bootloader':
      return Sparkles;
    case 'compressed':
    case 'archive':
      return Archive;
    case 'device_tree':
    case 'executable':
      return FileCode;
    case 'security':
      return Shield;
    default:
      return Layers;
  }
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export function FirmwareEntropyChart({ entropyData, loading }: FirmwareEntropyChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<FirmwareEntropyPoint | null>(null);
  const [hoveredPartition, setHoveredPartition] = useState<FirmwarePartition | null>(null);
  const [activePartitionFilter, setActivePartitionFilter] = useState<FirmwarePartition | null>(null);

  // Zoom state: [startIndex, endIndex]
  const [zoomRange, setZoomRange] = useState<[number, number] | null>(null);

  // Drag selection state for brush zooming
  const [isSelecting, setIsSelecting] = useState(false);
  const [dragStartPx, setDragStartPx] = useState<number | null>(null);
  const [dragCurrentPx, setDragCurrentPx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  if (loading) {
    return (
      <div className="p-10 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col items-center justify-center gap-3">
        <div className="size-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <span className="text-xs font-mono text-[var(--text-muted)]">Calculating Shannon block entropy curve and scanning partition table...</span>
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

  const allPoints = entropyData.data_points;
  const partitions: FirmwarePartition[] = entropyData.detected_partitions || [];

  // Effective visible range
  const visibleStartIndex = zoomRange ? zoomRange[0] : 0;
  const visibleEndIndex = zoomRange ? zoomRange[1] : allPoints.length - 1;
  const visiblePoints = allPoints.slice(visibleStartIndex, visibleEndIndex + 1);

  const startOffset = visiblePoints[0]?.offset || 0;
  const endOffset = visiblePoints[visiblePoints.length - 1]?.offset || allPoints[allPoints.length - 1]?.offset || 0;
  const isZoomed = zoomRange !== null && (zoomRange[0] > 0 || zoomRange[1] < allPoints.length - 1);

  // SVG Dimension parameters
  const svgWidth = 860;
  const svgHeight = 240;
  const paddingLeft = 50;
  const paddingRight = 30;
  const paddingTop = 25;
  const paddingBottom = 40;
  const plotWidth = svgWidth - paddingLeft - paddingRight;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  // Coordinate mapping
  const getX = (idx: number) => {
    if (visiblePoints.length <= 1) return paddingLeft + plotWidth / 2;
    return paddingLeft + (idx / (visiblePoints.length - 1)) * plotWidth;
  };

  const getY = (entropyVal: number) => {
    return paddingTop + (1 - Math.max(0, Math.min(1, entropyVal))) * plotHeight;
  };

  // Build SVG path
  const svgPoints = visiblePoints.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.entropy),
    point: p,
    globalIndex: visibleStartIndex + idx,
  }));

  const pathD = svgPoints.reduce((acc, curr, idx) => {
    return `${acc} ${idx === 0 ? 'M' : 'L'} ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }, '');

  const areaD = `${pathD} L ${(paddingLeft + plotWidth).toFixed(1)} ${(paddingTop + plotHeight).toFixed(1)} L ${paddingLeft.toFixed(1)} ${(paddingTop + plotHeight).toFixed(1)} Z`;

  // Correlate hovered offset with detected partition
  const matchedPartition = useMemo(() => {
    if (!hoveredPoint) return null;
    const off = hoveredPoint.offset;
    return partitions.find((p) => {
      const pEnd = p.offset + (p.size || 0);
      return off >= p.offset && (p.size ? off <= pEnd : true);
    }) || null;
  }, [hoveredPoint, partitions]);

  // Zoom handlers
  const handleZoomIn = () => {
    const currentLen = visibleEndIndex - visibleStartIndex;
    if (currentLen <= 10) return;
    const delta = Math.floor(currentLen * 0.25);
    const newStart = Math.min(visibleStartIndex + delta, visibleEndIndex - 10);
    const newEnd = Math.max(visibleEndIndex - delta, newStart + 10);
    setZoomRange([newStart, newEnd]);
  };

  const handleZoomOut = () => {
    const currentLen = visibleEndIndex - visibleStartIndex;
    const delta = Math.floor(currentLen * 0.35) || 5;
    const newStart = Math.max(0, visibleStartIndex - delta);
    const newEnd = Math.min(allPoints.length - 1, visibleEndIndex + delta);
    if (newStart === 0 && newEnd === allPoints.length - 1) {
      setZoomRange(null);
    } else {
      setZoomRange([newStart, newEnd]);
    }
  };

  const handleResetZoom = () => {
    setZoomRange(null);
    setActivePartitionFilter(null);
  };

  const handleFocusPartition = (partition: FirmwarePartition) => {
    setActivePartitionFilter(partition);
    const pStart = partition.offset;
    const pEnd = partition.offset + (partition.size || 0);

    // Find closest matching point indices
    let startIdx = 0;
    let endIdx = allPoints.length - 1;

    for (let i = 0; i < allPoints.length; i++) {
      if (allPoints[i].offset <= pStart) startIdx = i;
      if (allPoints[i].offset >= pEnd) {
        endIdx = i;
        break;
      }
    }

    // Give a 5% margin around the partition if possible
    const margin = Math.max(1, Math.floor((endIdx - startIdx) * 0.08));
    const safeStart = Math.max(0, startIdx - margin);
    const safeEnd = Math.min(allPoints.length - 1, endIdx + margin);

    setZoomRange([safeStart, safeEnd]);
  };

  // Mouse drag brush handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const scaleX = svgWidth / rect.width;
    const svgX = clientX * scaleX;

    if (svgX >= paddingLeft && svgX <= paddingLeft + plotWidth) {
      setIsSelecting(true);
      setDragStartPx(svgX);
      setDragCurrentPx(svgX);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const scaleX = svgWidth / rect.width;
    const svgX = clientX * scaleX;

    if (isSelecting && dragStartPx !== null) {
      setDragCurrentPx(Math.max(paddingLeft, Math.min(paddingLeft + plotWidth, svgX)));
    }
  };

  const handleMouseUp = () => {
    if (isSelecting && dragStartPx !== null && dragCurrentPx !== null) {
      const minX = Math.min(dragStartPx, dragCurrentPx);
      const maxX = Math.max(dragStartPx, dragCurrentPx);
      const distance = maxX - minX;

      if (distance > 15) {
        const startRatio = (minX - paddingLeft) / plotWidth;
        const endRatio = (maxX - paddingLeft) / plotWidth;

        const rangeLen = visibleEndIndex - visibleStartIndex;
        const newStart = Math.max(0, visibleStartIndex + Math.floor(startRatio * rangeLen));
        const newEnd = Math.min(allPoints.length - 1, visibleStartIndex + Math.ceil(endRatio * rangeLen));

        if (newEnd - newStart >= 5) {
          setZoomRange([newStart, newEnd]);
        }
      }
    }
    setIsSelecting(false);
    setDragStartPx(null);
    setDragCurrentPx(null);
  };

  // Generate 5 dynamic X-axis labels
  const xTicks = useMemo(() => {
    const ticks = [];
    const count = 5;
    for (let i = 0; i < count; i++) {
      const ratio = i / (count - 1);
      const x = paddingLeft + ratio * plotWidth;
      const pointIdx = Math.min(
        visiblePoints.length - 1,
        Math.floor(ratio * (visiblePoints.length - 1))
      );
      const point = visiblePoints[pointIdx];
      const offset = point ? point.offset : startOffset + ratio * (endOffset - startOffset);
      ticks.push({
        x,
        offset,
        hex: formatHexAddress(offset),
        human: formatHumanBytes(offset),
      });
    }
    return ticks;
  }, [visiblePoints, startOffset, endOffset, paddingLeft, plotWidth]);

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs p-6 sm:p-7 space-y-6">
      {/* Header & Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
            <Activity size={20} strokeWidth={2.2} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                Shannon Block Entropy & Partition Map
              </h3>
              {isZoomed && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                  Zoom Active ({visiblePoints.length} / {allPoints.length} blocks)
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5 m-0">
              Correlates byte entropy curve ($H \ge 0.88$) with carved partition zones & memory layout
            </p>
          </div>
        </div>

        {/* Global Stats & Zoom Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
            <span>Mean $H$:</span>
            <strong className="text-indigo-400 font-bold">{entropyData.average_entropy}</strong>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)]">
            <span>Peak:</span>
            <strong className="text-rose-400 font-bold">{entropyData.highest_entropy_block}</strong>
          </div>

          {/* Zoom Buttons */}
          <div className="flex items-center gap-1 pl-2 border-l border-[var(--border-default)]">
            <button
              onClick={handleZoomIn}
              title="Zoom In (+)"
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500/40 text-[var(--text-secondary)] hover:text-indigo-400 transition-colors cursor-pointer"
            >
              <ZoomIn size={15} />
            </button>
            <button
              onClick={handleZoomOut}
              disabled={!isZoomed}
              title="Zoom Out (-)"
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500/40 text-[var(--text-secondary)] hover:text-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ZoomOut size={15} />
            </button>
            <button
              onClick={handleResetZoom}
              disabled={!isZoomed}
              title="Reset Zoom to 100%"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-indigo-500/40 text-[var(--text-secondary)] hover:text-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer text-[11px] font-bold"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Range Viewfinder Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-default)] text-xs font-mono">
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <Search size={14} className="text-indigo-400" />
          <span>Active Window:</span>
          <span className="font-bold text-[var(--text-primary)]">
            {formatHexAddress(startOffset)} <span className="text-[var(--text-muted)] font-normal">({formatHumanBytes(startOffset)})</span>
          </span>
          <ChevronRight size={13} className="text-[var(--text-muted)]" />
          <span className="font-bold text-[var(--text-primary)]">
            {formatHexAddress(endOffset)} <span className="text-[var(--text-muted)] font-normal">({formatHumanBytes(endOffset)})</span>
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)]">
          <span className="hidden sm:inline">💡 Drag across chart canvas to zoom into sub-regions</span>
          <span className="font-bold text-[var(--text-secondary)]">
            Span: {formatHumanBytes(Math.max(0, endOffset - startOffset))}
          </span>
        </div>
      </div>

      {/* SVG Chart Canvas */}
      <div className="relative w-full overflow-hidden bg-[var(--bg-elevated)]/70 rounded-xl border border-[var(--border-default)] p-3 sm:p-4 shadow-inner">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-56 select-none cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            handleMouseUp();
            setHoveredPoint(null);
          }}
        >
          <defs>
            <linearGradient id="entropyCurveGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#818cf8" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </linearGradient>

            {/* Pattern for selection brush */}
            <pattern id="brushPattern" width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M-1,1 l2,-2 M0,6 l6,-6 M5,7 l2,-2" stroke="#6366f1" strokeWidth="1" opacity="0.4" />
            </pattern>
          </defs>

          {/* Partition Zone Background Shading */}
          {partitions.map((part, pIdx) => {
            const pStart = part.offset;
            const pEnd = part.offset + (part.size || 0);

            // Check if partition overlaps visible window
            if (pEnd < startOffset || pStart > endOffset) return null;

            const visiblePartStart = Math.max(pStart, startOffset);
            const visiblePartEnd = Math.min(pEnd, endOffset);

            const totalSpan = Math.max(1, endOffset - startOffset);
            const x1 = paddingLeft + ((visiblePartStart - startOffset) / totalSpan) * plotWidth;
            const x2 = paddingLeft + ((visiblePartEnd - startOffset) / totalSpan) * plotWidth;
            const zoneWidth = Math.max(2, x2 - x1);

            const colors = getPartitionColor(part.type);
            const isHovered = hoveredPartition?.offset === part.offset;
            const isSelected = activePartitionFilter?.offset === part.offset;

            return (
              <g key={`zone-${pIdx}`}>
                <rect
                  x={x1}
                  y={paddingTop}
                  width={zoneWidth}
                  height={plotHeight}
                  fill={colors.svgFill}
                  stroke={isSelected ? '#6366f1' : isHovered ? colors.svgFill : 'none'}
                  strokeWidth={isSelected ? 1.5 : 1}
                  opacity={isHovered || isSelected ? 0.9 : 0.6}
                  className="transition-opacity"
                />
                {zoneWidth > 40 && (
                  <text
                    x={x1 + 6}
                    y={paddingTop + 14}
                    fill={colors.text.replace('text-', '')}
                    fontSize="9"
                    fontFamily="monospace"
                    fontWeight="bold"
                    opacity="0.8"
                  >
                    {part.name.length > 18 ? part.name.slice(0, 16) + '…' : part.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* Grid Lines & Y-Axis Scale */}
          {/* Y=1.00 Top Grid */}
          <line
            x1={paddingLeft}
            y1={paddingTop}
            x2={paddingLeft + plotWidth}
            y2={paddingTop}
            stroke="var(--border-default)"
            strokeDasharray="2 2"
            strokeWidth="0.8"
            opacity="0.3"
          />
          <text
            x={paddingLeft - 8}
            y={paddingTop + 3}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize="9"
            fontFamily="monospace"
          >
            1.00
          </text>

          {/* Y=0.88 Threshold Line (Encrypted / Compressed) */}
          <line
            x1={paddingLeft}
            y1={getY(0.88)}
            x2={paddingLeft + plotWidth}
            y2={getY(0.88)}
            stroke="#f43f5e"
            strokeDasharray="4 4"
            strokeWidth="1.2"
            opacity="0.75"
          />
          <text
            x={paddingLeft - 8}
            y={getY(0.88) + 3}
            textAnchor="end"
            fill="#f43f5e"
            fontSize="9"
            fontFamily="monospace"
            fontWeight="bold"
          >
            0.88
          </text>
          <text
            x={paddingLeft + plotWidth - 8}
            y={getY(0.88) - 6}
            textAnchor="end"
            fill="#f43f5e"
            fontSize="9.5"
            fontFamily="monospace"
            fontWeight="bold"
          >
            0.88 Encrypted / Compressed
          </text>

          {/* Y=0.50 Midpoint Line (ELF Code & Text) */}
          <line
            x1={paddingLeft}
            y1={getY(0.50)}
            x2={paddingLeft + plotWidth}
            y2={getY(0.50)}
            stroke="var(--border-default)"
            strokeDasharray="2 2"
            strokeWidth="1"
            opacity="0.4"
          />
          <text
            x={paddingLeft - 8}
            y={getY(0.50) + 3}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize="9"
            fontFamily="monospace"
          >
            0.50
          </text>

          {/* Y=0.00 Base Grid Line */}
          <line
            x1={paddingLeft}
            y1={paddingTop + plotHeight}
            x2={paddingLeft + plotWidth}
            y2={paddingTop + plotHeight}
            stroke="var(--border-default)"
            strokeWidth="1"
            opacity="0.6"
          />
          <text
            x={paddingLeft - 8}
            y={paddingTop + plotHeight + 3}
            textAnchor="end"
            fill="var(--text-muted)"
            fontSize="9"
            fontFamily="monospace"
          >
            0.00
          </text>

          {/* Area Fill */}
          <path d={areaD} fill="url(#entropyCurveGradient)" />

          {/* Line Path */}
          <path d={pathD} fill="none" stroke="#818cf8" strokeWidth="2.2" strokeLinecap="round" />

          {/* Hover Crosshair */}
          {hoveredPoint && (
            <g>
              <line
                x1={getX(visiblePoints.findIndex((p) => p.offset === hoveredPoint.offset))}
                y1={paddingTop}
                x2={getX(visiblePoints.findIndex((p) => p.offset === hoveredPoint.offset))}
                y2={paddingTop + plotHeight}
                stroke="#a5b4fc"
                strokeDasharray="3 3"
                strokeWidth="1.2"
                opacity="0.9"
              />
              <circle
                cx={getX(visiblePoints.findIndex((p) => p.offset === hoveredPoint.offset))}
                cy={getY(hoveredPoint.entropy)}
                r="6"
                fill="#f43f5e"
                stroke="#ffffff"
                strokeWidth="2"
                className="animate-pulse"
              />
            </g>
          )}

          {/* Interactive Data Point Nodes */}
          {visiblePoints.length <= 120 &&
            svgPoints.map((pt, idx) => (
              <circle
                key={idx}
                cx={pt.x}
                cy={pt.y}
                r={hoveredPoint?.offset === pt.point.offset ? 5.5 : 2.5}
                className="cursor-pointer transition-all fill-indigo-400 hover:fill-rose-400"
                onMouseEnter={() => setHoveredPoint(pt.point)}
              />
            ))}

          {/* Brush Selection Box */}
          {isSelecting && dragStartPx !== null && dragCurrentPx !== null && (
            <g>
              <rect
                x={Math.min(dragStartPx, dragCurrentPx)}
                y={paddingTop}
                width={Math.abs(dragCurrentPx - dragStartPx)}
                height={plotHeight}
                fill="url(#brushPattern)"
                stroke="#6366f1"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            </g>
          )}

          {/* X-Axis Ticks & Hex / MB Labels */}
          {xTicks.map((tick, tIdx) => (
            <g key={`tick-${tIdx}`}>
              <line
                x1={tick.x}
                y1={paddingTop + plotHeight}
                x2={tick.x}
                y2={paddingTop + plotHeight + 5}
                stroke="var(--border-default)"
                strokeWidth="1"
              />
              <text
                x={tick.x}
                y={paddingTop + plotHeight + 17}
                textAnchor={tIdx === 0 ? 'start' : tIdx === xTicks.length - 1 ? 'end' : 'middle'}
                fill="var(--text-primary)"
                fontSize="9"
                fontFamily="monospace"
                fontWeight="bold"
              >
                {tick.hex}
              </text>
              <text
                x={tick.x}
                y={paddingTop + plotHeight + 28}
                textAnchor={tIdx === 0 ? 'start' : tIdx === xTicks.length - 1 ? 'end' : 'middle'}
                fill="var(--text-muted)"
                fontSize="8.5"
                fontFamily="monospace"
              >
                {tick.human}
              </text>
            </g>
          ))}
        </svg>

        {/* Rich Hover Tooltip Card */}
        {hoveredPoint && (
          <div className="absolute top-4 right-4 p-3.5 bg-[var(--bg-card)]/95 backdrop-blur-md border border-indigo-500/40 rounded-xl shadow-xl text-xs font-mono space-y-2 pointer-events-none z-10 min-w-56">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-default)] pb-1.5">
              <span className="text-[10px] text-[var(--text-muted)] font-bold">MEMORY ADDRESS</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300">
                {formatHumanBytes(hoveredPoint.offset)}
              </span>
            </div>

            <div>
              <div className="text-sm font-bold text-indigo-400 font-mono">
                {formatHexAddress(hoveredPoint.offset)}
              </div>
              <div className="text-[10px] text-[var(--text-muted)] font-mono">
                DEC: {hoveredPoint.offset.toLocaleString()} bytes
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[var(--text-secondary)]">Shannon Entropy:</span>
              <span
                className={`font-bold font-mono px-1.5 py-0.5 rounded text-[11px] ${
                  hoveredPoint.entropy >= 0.88
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : hoveredPoint.entropy >= 0.5
                    ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                $H = {hoveredPoint.entropy.toFixed(3)}$
              </span>
            </div>

            {matchedPartition && (
              <div className="pt-1.5 border-t border-[var(--border-default)] text-[11px] space-y-0.5">
                <div className="text-[var(--text-muted)] text-[10px]">CORRELATED PARTITION</div>
                <div className="font-bold text-[var(--text-primary)] font-sans">{matchedPartition.name}</div>
                <div className="text-[10px] text-[var(--text-secondary)]">
                  Range: {matchedPartition.hex_offset} – {formatHexAddress(matchedPartition.offset + (matchedPartition.size || 0))}
                </div>
              </div>
            )}

            {!matchedPartition && (
              <div className="text-[11px] text-[var(--text-secondary)] font-sans pt-1">
                {hoveredPoint.annotation || 'Binary Payload Section'}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─── DETECTED PARTITIONS BREAKDOWN ─────────────────────────────────── */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-indigo-400" />
            <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0">
              Detected Partitions & Filesystem Zones ({partitions.length})
            </h4>
          </div>
          <span className="text-xs font-mono text-[var(--text-muted)]">
            Click any zone to focus on the entropy chart
          </span>
        </div>

        {partitions.length === 0 ? (
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-mono text-[var(--text-muted)] flex items-center gap-2">
            <Info size={14} className="text-indigo-400 shrink-0" />
            <span>Single continuous binary payload detected. No multi-partition headers discovered.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {partitions.map((part, pIdx) => {
              const colors = getPartitionColor(part.type);
              const IconComp = getPartitionIcon(part.type);
              const isSelected = activePartitionFilter?.offset === part.offset;

              return (
                <div
                  key={pIdx}
                  onMouseEnter={() => setHoveredPartition(part)}
                  onMouseLeave={() => setHoveredPartition(null)}
                  onClick={() => handleFocusPartition(part)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-indigo-500/10 border-indigo-500 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/40'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-default)] hover:border-indigo-500/40 hover:bg-[var(--bg-card)]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${colors.badge}`}>
                        {part.type || 'Partition'}
                      </span>
                      <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                        {part.size_human || formatHumanBytes(part.size || 0)}
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${colors.bg} ${colors.text}`}>
                        <IconComp size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--text-primary)] truncate font-sans">
                          {part.name}
                        </div>
                        <div className="text-[11px] font-mono text-indigo-400 mt-0.5">
                          {part.hex_offset} <span className="text-[var(--text-muted)]">({part.offset.toLocaleString()} B)</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed font-sans m-0">
                      {part.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)] text-[11px] font-mono">
                    <span className="text-[var(--text-muted)] text-[10px]">
                      Zone #{pIdx + 1}
                    </span>
                    <span className="text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1">
                      Focus on Chart <ChevronRight size={12} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend & Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono">
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <span className="size-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50 shrink-0" />
          <span className="text-[var(--text-secondary)]">Encrypted/Packed ($H \ge 0.88$):</span>
          <strong className="text-[var(--text-primary)] ml-auto">
            {allPoints.filter((p) => p.entropy >= 0.88).length} blocks
          </strong>
        </div>
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <span className="size-2.5 rounded-full bg-indigo-500 shadow-sm shadow-indigo-500/50 shrink-0" />
          <span className="text-[var(--text-secondary)]">Code & Text ($0.5 \le H &lt; 0.88$):</span>
          <strong className="text-[var(--text-primary)] ml-auto">
            {allPoints.filter((p) => p.entropy >= 0.5 && p.entropy < 0.88).length} blocks
          </strong>
        </div>
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
          <span className="size-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 shrink-0" />
          <span className="text-[var(--text-secondary)]">Zero-Padding ($H &lt; 0.5$):</span>
          <strong className="text-[var(--text-primary)] ml-auto">
            {allPoints.filter((p) => p.entropy < 0.5).length} blocks
          </strong>
        </div>
      </div>
    </div>
  );
}

