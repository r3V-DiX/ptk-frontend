'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react';
import type { ToolDefinition } from '@/lib/config/tools';

export default function ToolDetailHeader({
  tool,
  totalScans,
}: {
  tool: ToolDefinition;
  totalScans: number;
}) {
  return (
    <>
      <Link
        href="/dashboard/tools"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontFamily: 'var(--font-sans)', fontSize: 13,
          color: 'var(--text-muted)', textDecoration: 'none',
          transition: 'color var(--transition-fast)',
        }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
      >
        <ArrowLeft size={14} />
        Back to Tools
      </Link>

      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        flexWrap: 'wrap', gap: 12,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <h1 style={{
              fontFamily: 'var(--font-sans)', fontSize: 'clamp(20px, 3vw, 24px)', fontWeight: 600,
              color: 'var(--text-primary)', margin: 0,
            }}>
              {tool.label}
            </h1>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 500,
              padding: '2px 8px', borderRadius: 'var(--radius-xs)',
              backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
              color: 'var(--text-muted)',
            }}>
              {tool.displayName}
            </span>
          </div>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 13,
            color: 'var(--text-muted)', margin: 0, maxWidth: 600,
          }}>
            {tool.desc}
          </p>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '6px 12px', borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
        }}>
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>
            Total Scans
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
            color: 'var(--accent-primary)',
          }}>
            {totalScans}
          </span>
        </div>
      </div>
    </>
  );
}
