'use client';

import React from 'react';

interface CvssScoreGaugeProps {
  score: number;
  severity: 'None' | 'Low' | 'Medium' | 'High' | 'Critical';
  version: 'v4.0' | 'v3.1';
  macroVector?: string;
  size?: number;
}

export default function CvssScoreGauge({
  score,
  severity,
  version,
  macroVector,
  size = 220,
}: CvssScoreGaugeProps) {
  // Normalize score between 0 and 10, guarding against NaN or non-finite numbers
  const safeScore = Number.isFinite(score) ? score : 0.0;
  const normalized = Math.max(0, Math.min(10, safeScore));

  // Gauge geometry: Semi-circle arc from -180 deg to 0 deg
  const strokeWidth = 14;
  const radius = (size - strokeWidth * 2) / 2;
  const center = size / 2;
  const arcLength = Math.PI * radius; // Half circumference
  const strokeDashoffset = arcLength - (normalized / 10) * arcLength;

  // Severity color mapping
  const getColor = (sev: string) => {
    switch (sev) {
      case 'Critical': return '#DC2626';
      case 'High':     return '#EA580C';
      case 'Medium':   return '#D97706';
      case 'Low':      return '#059669';
      default:         return '#64748B';
    }
  };

  const getGlow = (sev: string) => {
    switch (sev) {
      case 'Critical': return 'rgba(220, 38, 38, 0.25)';
      case 'High':     return 'rgba(234, 88, 12, 0.22)';
      case 'Medium':   return 'rgba(217, 119, 6, 0.20)';
      case 'Low':      return 'rgba(5, 150, 105, 0.20)';
      default:         return 'rgba(100, 116, 139, 0.12)';
    }
  };

  const activeColor = getColor(severity);
  const activeGlow = getGlow(severity);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      position: 'relative',
      width: size,
      maxWidth: '100%',
      margin: '0 auto',
    }}>
      {/* Ambient background glow */}
      <div style={{
        position: 'absolute',
        top: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        width: size * 0.85,
        height: size * 0.55,
        background: activeGlow,
        filter: 'blur(32px)',
        borderRadius: '50%',
        pointerEvents: 'none',
        transition: 'background 0.4s ease, filter 0.4s ease',
        zIndex: 0,
      }} />

      {/* SVG Arc Gauge */}
      <svg
        width={size}
        height={size * 0.62}
        viewBox={`0 0 ${size} ${size * 0.62}`}
        style={{ overflow: 'visible', position: 'relative', zIndex: 1 }}
      >
        <defs>
          {/* Track gradient */}
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="40%" stopColor="#F59E0B" />
            <stop offset="70%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>

          {/* Active glow filter */}
          <filter id="gaugeShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor={activeColor} floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Background Track Arc */}
        <path
          d={`M ${strokeWidth} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth} ${center}`}
          fill="none"
          stroke="rgba(15, 23, 42, 0.08)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Colored Segment Guide Ticks (0, 4, 7, 9, 10) */}
        {[
          { pct: 0, color: '#64748B' },
          { pct: 0.4, color: '#10B981' },
          { pct: 0.7, color: '#F59E0B' },
          { pct: 0.9, color: '#EA580C' },
          { pct: 1.0, color: '#DC2626' },
        ].map((tick, i) => {
          const angle = Math.PI - tick.pct * Math.PI;
          const tickR1 = radius + strokeWidth / 2 + 4;
          const tickR2 = radius + strokeWidth / 2 + 8;
          const x1 = center + tickR1 * Math.cos(angle);
          const y1 = center - tickR1 * Math.sin(angle);
          const x2 = center + tickR2 * Math.cos(angle);
          const y2 = center - tickR2 * Math.sin(angle);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="rgba(15, 23, 42, 0.25)"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* Dynamic Foreground Arc */}
        <path
          d={`M ${strokeWidth} ${center} A ${radius} ${radius} 0 0 1 ${size - strokeWidth} ${center}`}
          fill="none"
          stroke={activeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={strokeDashoffset}
          filter="url(#gaugeShadow)"
          style={{
            transition: 'stroke-dashoffset 0.5s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.3s ease',
          }}
        />
      </svg>

      {/* Centered Big Value & Severity Pill */}
      <div style={{
        marginTop: -size * 0.24,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 2,
        position: 'relative',
      }}>
        {/* Large Score Number */}
        <div style={{
          fontSize: 48,
          fontWeight: 900,
          color: activeColor,
          lineHeight: 1,
          letterSpacing: '-0.04em',
          fontFamily: 'var(--mk-font-sans)',
          transition: 'color 0.3s ease',
        }}>
          {safeScore.toFixed(1)}
        </div>

        {/* Out of 10.0 label */}
        <div style={{
          fontSize: 10,
          fontWeight: 700,
          color: 'var(--mk-text-muted, #64748B)',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          marginTop: 2,
          marginBottom: 8,
        }}>
          OUT OF 10.0
        </div>

        {/* Severity Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 14px',
          borderRadius: 99,
          fontSize: 12,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          background: activeColor,
          color: '#FFFFFF',
          boxShadow: `0 3px 12px ${activeGlow}`,
          transition: 'all 0.3s ease',
        }}>
          <span style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: '#FFFFFF',
            display: 'inline-block',
          }} />
          {severity}
        </div>

        {/* MacroVector / Specification Note */}
        {macroVector && (
          <div style={{
            marginTop: 8,
            fontSize: 11,
            fontFamily: 'var(--mk-font-mono, monospace)',
            color: 'var(--mk-text-muted, #64748B)',
            background: 'rgba(15, 23, 42, 0.05)',
            padding: '2px 8px',
            borderRadius: 4,
          }}>
            MacroVector: <span style={{ fontWeight: 800, color: 'var(--mk-accent, #6366F1)' }}>{macroVector}</span>
          </div>
        )}
      </div>
    </div>
  );
}
