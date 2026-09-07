'use client';

import React, { useRef, useMemo, useState } from 'react';
import type { FirmwareEntropyPoint, FirmwarePartition } from '../../types';
import { formatHexAddress, formatHumanBytes } from './entropyUtils';
import { EntropyPointTooltip } from './EntropyPointTooltip';
import { EntropyPartitionZones } from './EntropyPartitionZones';
import { EntropyGridAxes } from './EntropyGridAxes';

interface EntropySvgPlotProps {
  visiblePoints: FirmwareEntropyPoint[];
  allPoints: FirmwareEntropyPoint[];
  partitions: FirmwarePartition[];
  visibleStartIndex: number;
  visibleEndIndex: number;
  startOffset: number;
  endOffset: number;
  hoveredPoint: FirmwareEntropyPoint | null;
  setHoveredPoint: (p: FirmwareEntropyPoint | null) => void;
  hoveredPartition: FirmwarePartition | null;
  activePartitionFilter: FirmwarePartition | null;
  onZoomSelection: (startIdx: number, endIdx: number) => void;
}

export function EntropySvgPlot({
  visiblePoints,
  allPoints,
  partitions,
  visibleStartIndex,
  visibleEndIndex,
  startOffset,
  endOffset,
  hoveredPoint,
  setHoveredPoint,
  hoveredPartition,
  activePartitionFilter,
  onZoomSelection,
}: EntropySvgPlotProps) {
  const [isSelecting, setIsSelecting] = useState(false);
  const [dragStartPx, setDragStartPx] = useState<number | null>(null);
  const [dragCurrentPx, setDragCurrentPx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const svgWidth = 860;
  const svgHeight = 240;
  const paddingLeft = 50;
  const paddingRight = 30;
  const paddingTop = 25;
  const paddingBottom = 40;
  const plotWidth = svgWidth - paddingLeft - paddingRight;
  const plotHeight = svgHeight - paddingTop - paddingBottom;

  const getX = (idx: number) => {
    if (visiblePoints.length <= 1) return paddingLeft + plotWidth / 2;
    return paddingLeft + (idx / (visiblePoints.length - 1)) * plotWidth;
  };

  const getY = (entropyVal: number) => {
    return paddingTop + (1 - Math.max(0, Math.min(1, entropyVal))) * plotHeight;
  };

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

  const matchedPartition = useMemo(() => {
    if (!hoveredPoint) return null;
    const off = hoveredPoint.offset;
    return (
      partitions.find((p) => {
        const pEnd = p.offset + (p.size || 0);
        return off >= p.offset && (p.size ? off <= pEnd : true);
      }) || null
    );
  }, [hoveredPoint, partitions]);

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
        const newEnd = Math.min(
          allPoints.length - 1,
          visibleStartIndex + Math.ceil(endRatio * rangeLen)
        );

        if (newEnd - newStart >= 5) {
          onZoomSelection(newStart, newEnd);
        }
      }
    }
    setIsSelecting(false);
    setDragStartPx(null);
    setDragCurrentPx(null);
  };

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

          <pattern id="brushPattern" width="6" height="6" patternUnits="userSpaceOnUse">
            <path
              d="M-1,1 l2,-2 M0,6 l6,-6 M5,7 l2,-2"
              stroke="#6366f1"
              strokeWidth="1"
              opacity="0.4"
            />
          </pattern>
        </defs>

        {/* Partition Zone Background Shading */}
        <EntropyPartitionZones
          partitions={partitions}
          startOffset={startOffset}
          endOffset={endOffset}
          paddingLeft={paddingLeft}
          plotWidth={plotWidth}
          paddingTop={paddingTop}
          plotHeight={plotHeight}
          hoveredPartition={hoveredPartition}
          activePartitionFilter={activePartitionFilter}
        />

        {/* Grid Lines & X-Axis Ticks */}
        <EntropyGridAxes
          paddingLeft={paddingLeft}
          paddingTop={paddingTop}
          plotWidth={plotWidth}
          plotHeight={plotHeight}
          getY={getY}
          xTicks={xTicks}
        />

        <path d={areaD} fill="url(#entropyCurveGradient)" />
        <path d={pathD} fill="none" stroke="#818cf8" strokeWidth="2.2" strokeLinecap="round" />

        {hoveredPoint && visiblePoints.findIndex((p) => p.offset === hoveredPoint.offset) >= 0 && (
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
      </svg>

      {/* Extracted Tooltip Card */}
      <EntropyPointTooltip
        hoveredPoint={hoveredPoint}
        matchedPartition={matchedPartition}
      />
    </div>
  );
}

export default EntropySvgPlot;
