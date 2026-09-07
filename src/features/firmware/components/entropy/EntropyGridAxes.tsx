'use client';

import React from 'react';

interface TickItem {
  x: number;
  offset: number;
  hex: string;
  human: string;
}

interface EntropyGridAxesProps {
  paddingLeft: number;
  paddingTop: number;
  plotWidth: number;
  plotHeight: number;
  getY: (val: number) => number;
  xTicks: TickItem[];
}

export function EntropyGridAxes({
  paddingLeft,
  paddingTop,
  plotWidth,
  plotHeight,
  getY,
  xTicks,
}: EntropyGridAxesProps) {
  return (
    <>
      {/* Horizontal Y Grid Lines */}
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

      <line
        x1={paddingLeft}
        y1={getY(0.5)}
        x2={paddingLeft + plotWidth}
        y2={getY(0.5)}
        stroke="var(--border-default)"
        strokeDasharray="2 2"
        strokeWidth="1"
        opacity="0.4"
      />
      <text
        x={paddingLeft - 8}
        y={getY(0.5)}
        textAnchor="end"
        fill="var(--text-muted)"
        fontSize="9"
        fontFamily="monospace"
      >
        0.50
      </text>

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

      {/* X Ticks & Labels */}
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
            textAnchor={
              tIdx === 0 ? 'start' : tIdx === xTicks.length - 1 ? 'end' : 'middle'
            }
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
            textAnchor={
              tIdx === 0 ? 'start' : tIdx === xTicks.length - 1 ? 'end' : 'middle'
            }
            fill="var(--text-muted)"
            fontSize="8.5"
            fontFamily="monospace"
          >
            {tick.human}
          </text>
        </g>
      ))}
    </>
  );
}
