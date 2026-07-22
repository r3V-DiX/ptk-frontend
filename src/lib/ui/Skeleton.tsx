'use client';

/**
 * Skeleton loading primitives.
 * Use these instead of full-page spinners.
 */

import React from 'react';

interface SkeletonProps {
  width?:  string | number;
  height?: string | number;
  radius?: string;
  style?:  React.CSSProperties;
}

export function Skeleton({ width = '100%', height = 16, radius = 'var(--radius-sm)', style }: SkeletonProps) {
  return (
    <div
      className="ptk-skeleton"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

export function SkeletonText({ lines = 3, gap = 8 }: { lines?: number; gap?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap }}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} height={14} />
      ))}
    </div>
  );
}

export function SkeletonCard({ height = 120 }: { height?: number }) {
  return (
    <div style={{
      backgroundColor: 'var(--bg-card)',
      border:          '1px solid var(--border-default)',
      borderRadius:    'var(--radius-lg)',
      padding:         20,
      height,
      overflow:        'hidden',
    }}>
      <Skeleton width="40%" height={14} style={{ marginBottom: 12 }} />
      <Skeleton width="100%" height={12} style={{ marginBottom: 8 }} />
      <Skeleton width="80%" height={12} />
    </div>
  );
}
