// src/components/ui/ScoreArc.tsx
// Shared SVG circular score arc with colour-coded score.

import React from 'react';

interface ScoreArcProps {
  score: number;
  radius?: number;
}

function getScoreStyle(score: number): { color: string; label: string } {
  if (score >= 80) return { color: 'var(--status-success)', label: 'Good' };
  if (score >= 60) return { color: 'var(--sev-medium-text)', label: 'Moderate' };
  if (score >= 40) return { color: 'var(--sev-high-text)', label: 'High Risk' };
  return { color: 'var(--sev-critical-text)', label: 'Critical' };
}

export default function ScoreArc({ score, radius = 36 }: ScoreArcProps) {
  const r = radius;
  const size = (r + 8) * 2;
  const circ = 2 * Math.PI * r;
  const dash = circ * Math.min(Math.max(score, 0), 100) / 100;
  const { color, label } = getScoreStyle(score);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ transform: 'rotate(-90deg)', display: 'block' }}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--border-default)"
            strokeWidth="6"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 1.2s ease' }}
          />
        </svg>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 700, color, fontFamily: 'var(--font-sans)' }}>{score}</div>
          <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
            /100
          </div>
        </div>
      </div>

      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color,
          fontFamily: 'var(--font-sans)',
        }}
      >
        {label}
      </div>
    </div>
  );
}
