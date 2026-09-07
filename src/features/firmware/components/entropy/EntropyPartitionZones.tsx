'use client';

import React from 'react';
import type { FirmwarePartition } from '../../types';
import { getPartitionColor } from './entropyUtils';

interface EntropyPartitionZonesProps {
  partitions: FirmwarePartition[];
  startOffset: number;
  endOffset: number;
  paddingLeft: number;
  plotWidth: number;
  paddingTop: number;
  plotHeight: number;
  hoveredPartition: FirmwarePartition | null;
  activePartitionFilter: FirmwarePartition | null;
}

export function EntropyPartitionZones({
  partitions,
  startOffset,
  endOffset,
  paddingLeft,
  plotWidth,
  paddingTop,
  plotHeight,
  hoveredPartition,
  activePartitionFilter,
}: EntropyPartitionZonesProps) {
  return (
    <>
      {partitions.map((part, pIdx) => {
        const pStart = part.offset;
        const pEnd = part.offset + (part.size || 0);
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
    </>
  );
}
