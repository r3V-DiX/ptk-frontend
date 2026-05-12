// Path: src/components/new-scan/components/LaunchReview.tsx
// Summary card shown on the final step of a scheduled scan before deploy.

import React from 'react';
import { MONO } from '../shared';

interface LaunchReviewProps {
  target:     string;
  activeCron: string;
  toolCount:  number;
}

export default function LaunchReview({ target, activeCron, toolCount }: LaunchReviewProps) {
  const rows = [
    { label: 'Target',   val: target || '—',              icon: '▸' },
    { label: 'Schedule', val: activeCron || '—',           icon: '⏱' },
    { label: 'Tools',    val: `${toolCount} selected`,     icon: '⚙' },
  ];

  return (
    <div style={{
      flex:           1,
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'center',
      padding:        'clamp(20px, 5vw, 36px) clamp(16px, 6vw, 48px)',
    }}>
      <div style={{ maxWidth: 520, width: '100%' }}>
        {/* Section label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ width: 1, height: 20, backgroundColor: 'var(--accent)', flexShrink: 0 }} />
          <span style={{ ...MONO, fontSize: 9, color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.18em' }}>
            Launch
          </span>
        </div>

        {/* Heading */}
        <h2 style={{ ...MONO, fontSize: 'clamp(18px, 4vw, 26px)', fontWeight: 900, color: 'var(--text-primary)', marginBottom: 6, marginTop: 0 }}>
          Ready to <span style={{ color: 'var(--accent)' }}>deploy?</span>
        </h2>

        {/* Summary table */}
        <div style={{ borderRadius: 2, border: '1px solid var(--border-default)', overflow: 'hidden', marginTop: 24 }}>
          {rows.map((r, i) => (
            <div
              key={r.label}
              style={{
                display:         'flex',
                alignItems:      'center',
                gap:             14,
                padding:         '12px 16px',
                borderBottom:    i < rows.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                backgroundColor: i % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-hover)',
              }}
            >
              <span style={{ ...MONO, fontSize: 12, color: 'var(--accent)', width: 16, textAlign: 'center', flexShrink: 0 }}>
                {r.icon}
              </span>
              <span style={{ ...MONO, fontSize: 9, color: 'var(--text-ghost)', textTransform: 'uppercase', letterSpacing: '0.1em', width: 60, flexShrink: 0 }}>
                {r.label}
              </span>
              <span style={{ ...MONO, fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {r.val}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}