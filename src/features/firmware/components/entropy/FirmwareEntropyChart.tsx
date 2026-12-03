'use client';

import React, { useState } from 'react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import {
  Activity,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Search,
  ChevronRight,
} from 'lucide-react';
import type { FirmwareEntropyData, FirmwareEntropyPoint, FirmwarePartition } from '../../types';
import { formatHexAddress, formatHumanBytes } from './entropyUtils';
import { EntropySvgPlot } from './EntropySvgPlot';
import { EntropyPartitionList } from './EntropyPartitionList';
import { EntropyLegendSummary } from './EntropyLegendSummary';

export interface FirmwareEntropyChartProps {
  entropyData: FirmwareEntropyData | null;
  loading?: boolean;
}

export function FirmwareEntropyChart({ entropyData, loading }: FirmwareEntropyChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<FirmwareEntropyPoint | null>(null);
  const [hoveredPartition, setHoveredPartition] = useState<FirmwarePartition | null>(null);
  const [activePartitionFilter, setActivePartitionFilter] = useState<FirmwarePartition | null>(null);

  // Zoom state: [startIndex, endIndex]
  const [zoomRange, setZoomRange] = useState<[number, number] | null>(null);

  if (loading) {
    return (
      <SkeletonContainer label="Loading block entropy curve" className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Skeleton width={180} height={16} />
            <Skeleton width={240} height={11} />
          </div>
          <div className="flex gap-2">
            <Skeleton width={32} height={32} radius={8} />
            <Skeleton width={32} height={32} radius={8} />
          </div>
        </div>
        <Skeleton width="100%" height={220} radius={12} />
      </SkeletonContainer>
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

  const visibleStartIndex = zoomRange ? zoomRange[0] : 0;
  const visibleEndIndex = zoomRange ? zoomRange[1] : allPoints.length - 1;
  const visiblePoints = allPoints.slice(visibleStartIndex, visibleEndIndex + 1);

  const startOffset = visiblePoints[0]?.offset || 0;
  const endOffset = visiblePoints[visiblePoints.length - 1]?.offset || allPoints[allPoints.length - 1]?.offset || 0;
  const isZoomed = zoomRange !== null && (zoomRange[0] > 0 || zoomRange[1] < allPoints.length - 1);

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

    let startIdx = 0;
    let endIdx = allPoints.length - 1;

    for (let i = 0; i < allPoints.length; i++) {
      if (allPoints[i].offset <= pStart) startIdx = i;
      if (allPoints[i].offset >= pEnd) {
        endIdx = i;
        break;
      }
    }

    const margin = Math.max(1, Math.floor((endIdx - startIdx) * 0.08));
    const safeStart = Math.max(0, startIdx - margin);
    const safeEnd = Math.min(allPoints.length - 1, endIdx + margin);

    setZoomRange([safeStart, safeEnd]);
  };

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

      {/* SVG Canvas */}
      <EntropySvgPlot
        visiblePoints={visiblePoints}
        allPoints={allPoints}
        partitions={partitions}
        visibleStartIndex={visibleStartIndex}
        visibleEndIndex={visibleEndIndex}
        startOffset={startOffset}
        endOffset={endOffset}
        hoveredPoint={hoveredPoint}
        setHoveredPoint={setHoveredPoint}
        hoveredPartition={hoveredPartition}
        activePartitionFilter={activePartitionFilter}
        onZoomSelection={(start, end) => setZoomRange([start, end])}
      />

      {/* Detected Partitions Breakdown */}
      <EntropyPartitionList
        partitions={partitions}
        hoveredPartition={hoveredPartition}
        setHoveredPartition={setHoveredPartition}
        activePartitionFilter={activePartitionFilter}
        onFocusPartition={handleFocusPartition}
      />

      {/* Legend & Summary Metrics */}
      <EntropyLegendSummary allPoints={allPoints} />
    </div>
  );
}

export default FirmwareEntropyChart;
