'use client';

/**
 * Spinner — inline loading indicator.
 * Use for button loading states and inline fetch indicators.
 * Use Skeleton for page/section loading states.
 */

import React from 'react';

interface SpinnerProps {
  size?:  number;
  color?: string;
}

export function Spinner({ size = 16, color = 'currentColor' }: SpinnerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      className="ptk-spinner"
      aria-hidden="true"
      style={{ color }}
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" strokeOpacity="0.25" />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
