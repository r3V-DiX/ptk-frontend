'use client';

import React from 'react';
import { Cpu, ShieldCheck, SlidersHorizontal, Globe } from '@phosphor-icons/react';

export function ToolsStatsHud({
  totalTools,
  totalEnabled,
  totalConfigurable,
  categoryCount,
}: {
  totalTools: number;
  totalEnabled: number;
  totalConfigurable: number;
  categoryCount: number;
}) {
  const stats = [
    { label: 'Total Modules', value: totalTools, icon: <Cpu size={16} color="var(--text-muted)" />, color: 'var(--text-primary)' },
    { label: 'Active Engines', value: totalEnabled, icon: <ShieldCheck size={16} color="var(--status-success)" />, color: 'var(--status-success)' },
    { label: 'Configurable', value: totalConfigurable, icon: <SlidersHorizontal size={16} color="var(--accent-primary)" />, color: 'var(--accent-primary)' },
    { label: 'Categories', value: categoryCount, icon: <Globe size={16} color="var(--text-muted)" />, color: 'var(--text-primary)' },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 12,
        padding: '14px 18px',
        borderRadius: 'var(--radius-lg)',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
      }}
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {stat.icon}
          </div>
          <div>
            <p
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--text-muted)',
                margin: '0 0 2px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {stat.label}
            </p>
            <p style={{ fontSize: 16, fontWeight: 700, color: stat.color, margin: 0 }}>
              {stat.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
