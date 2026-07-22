'use client';
// src/components/ui/ptk/badges/RiskBadge.tsx
// Numeric risk / CVSS-style severity badge.
// For text-only severity, use the existing SeverityBadge from lib/ui/Badge.tsx.

import React from 'react';

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

interface RiskBadgeProps {
  level: RiskLevel;
  score?: number;
  label?: string;
  className?: string;
}

export function RiskBadge({ level, score, label, className = '' }: RiskBadgeProps) {
  const display = label ?? (score !== undefined ? score.toFixed(1) : level.charAt(0).toUpperCase() + level.slice(1));
  return (
    <span className={[`ptk-risk-badge ptk-risk-badge--${level}`, className].filter(Boolean).join(' ')}>
      {display}
    </span>
  );
}
