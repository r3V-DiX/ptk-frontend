'use client';

import React, { useState } from "react";

// ─────────────────────────────────────────────────────────────────────────────
// LOADING STATES
// ─────────────────────────────────────────────────────────────────────────────

export function Spinner({
  size  = 14,
  color = 'var(--accent-primary)',
}: {
  size?:  number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={{ animation: 'dspin 0.75s linear infinite', flexShrink: 0 }}
    >
      <circle cx="8" cy="8" r="6" fill="none" stroke="var(--border-strong)" strokeWidth="2" />
      <path d="M8 2a6 6 0 016 6" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <style>{`@keyframes dspin { to { transform: rotate(360deg) } }`}</style>
    </svg>
  );
}

export function Skeleton({
  width  = '100%',
  height = 14,
  radius = 6,
  style,
}: {
  width?:  string | number;
  height?: number;
  radius?: number;
  style?:  React.CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className="skeleton"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '60%' : '100%'} height={12} />
      ))}
    </div>
  );
}

