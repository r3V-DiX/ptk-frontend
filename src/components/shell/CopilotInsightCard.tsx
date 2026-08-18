'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowSquareOut } from '@phosphor-icons/react';
import type { BriefingData } from './copilot-types';
import { sevColor, sevBg, sevBorder, sevDot } from './copilot-types';

export function inferSeverity(text: string): string {
  const t = text.toLowerCase();
  if (t.includes('critical')) return 'critical';
  if (t.includes('high')) return 'high';
  if (t.includes('medium')) return 'medium';
  if (t.includes('low')) return 'low';
  return 'info';
}

export function inferTarget(text: string): string {
  const match = text.match(/^([^:]+):/) || text.match(/^([^–—]+)\s*[–—]/);
  if (match) return match[1].trim();
  const words = text.split(/\s+/).slice(0, 4).join(' ');
  return words.length > 30 ? words.slice(0, 27) + '…' : words;
}

export function InsightCard({ description, onClose }: { description: string; onClose: () => void }) {
  const [hov, setHov] = useState(false);
  const severity = inferSeverity(description);
  const target = inferTarget(description);
  const dest = `/dashboard/findings?q=${encodeURIComponent(target)}`;

  return (
    <Link
      href={dest}
      onClick={onClose}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex',
        gap: 0,
        textDecoration: 'none',
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        background: hov ? 'var(--bg-hover)' : 'var(--bg-elevated)',
        border: `1px solid ${hov ? 'var(--accent-border)' : 'var(--border-default)'}`,
        transition: 'all var(--transition-fast)',
      }}
    >
      {/* Severity left bar */}
      <div
        style={{
          width: 3,
          flexShrink: 0,
          background: sevDot(severity),
        }}
      />

      {/* Content */}
      <div style={{ flex: 1, padding: '8px 10px', minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 3,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 'var(--font-semibold)',
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-mono)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
            }}
          >
            {target}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: sevColor(severity),
                background: sevBg(severity),
                border: `1px solid ${sevBorder(severity)}`,
                borderRadius: 'var(--radius-xs)',
                padding: '1px 5px',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                lineHeight: 1.6,
              }}
            >
              {severity}
            </span>
            <ArrowSquareOut
              size={11}
              color="var(--text-muted)"
              style={{ opacity: hov ? 1 : 0, transition: 'opacity var(--transition-fast)' }}
            />
          </div>
        </div>
        <p
          style={{
            margin: 0,
            fontSize: 11,
            color: 'var(--text-muted)',
            lineHeight: 1.55,
          }}
        >
          {description}
        </p>
      </div>
    </Link>
  );
}

export function AttentionList({ briefing, onClose }: { briefing: BriefingData; onClose: () => void }) {
  const items = briefing.needs_attention.slice(0, 4);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <p
        style={{
          margin: '0 0 2px',
          fontSize: 'var(--text-xs)',
          fontWeight: 'var(--font-medium)',
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
        }}
      >
        Requires attention
      </p>
      {items.map((item, i) => (
        <InsightCard key={i} description={item} onClose={onClose} />
      ))}
      {briefing.needs_attention.length > 4 && (
        <Link
          href="/dashboard/findings"
          onClick={onClose}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 'var(--text-xs)',
            color: 'var(--accent-primary)',
            textDecoration: 'none',
            padding: '4px 0',
            transition: 'opacity var(--transition-fast)',
          }}
        >
          <ArrowRight size={11} strokeWidth={2} />
          View all {briefing.needs_attention.length} items in Findings
        </Link>
      )}
    </div>
  );
}
