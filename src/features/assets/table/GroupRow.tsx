// src/features/assets/table/GroupRow.tsx
// Group row with expand/collapse functionality

'use client';

import { useState } from 'react';
import { Globe, Server, Link, Network, ChevronRight, ChevronDown } from 'lucide-react';
import type { Asset } from '../types';
import { timeAgo } from '@/lib/utils/time';
import { getRiskColor, getRiskBg, getRiskBorder } from '../shared/utils';

interface GroupRowProps {
  group: Asset;
  childCount: number;
  expanded: boolean;
  selected: boolean;
  depth: number;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  onClick: (asset: Asset) => void;
  densityStyles: { rowHeight: number; headerHeight: number; fontSize: number };
}

function getTypeIcon(type: string) {
  switch (type) {
    case 'domain': return <Globe size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
    case 'subdomain': return <Globe size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
    case 'ip': return <Server size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
    case 'ipv6': return <Server size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
    case 'url': return <Link size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
    case 'cidr': return <Network size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
    default: return <Globe size={13} strokeWidth={2} className="shrink-0 text-muted-foreground" />;
  }
}

function FindingsBar({ findings }: { findings: Asset['findings'] }) {
  const { critical, high, medium, low, total } = findings;
  if (total === 0) {
    return (
      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
        —
      </span>
    );
  }

  const segments = [
    { val: critical, color: 'var(--sev-critical)' },
    { val: high, color: 'var(--sev-high)' },
    { val: medium, color: 'var(--sev-medium)' },
    { val: low, color: 'var(--sev-low)' },
  ].filter(s => s.val > 0);

  const sum = critical + high + medium + low;

  return (
    <div title={`C${critical} H${high} M${medium} L${low}`} style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
      <div style={{ display: 'flex', height: 5, borderRadius: 3, overflow: 'hidden', gap: 1 }}>
        {segments.map((s, i) => (
          <div key={i} style={{ flex: s.val / sum, backgroundColor: s.color, minWidth: 3 }} />
        ))}
      </div>
      <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
        {total} open
      </span>
    </div>
  );
}

function RiskBadge({ score, label }: { score: number; label: string }) {
  const color = getRiskColor(score);
  const bg = getRiskBg(score);
  const border = getRiskBorder(score);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      width: 60, height: 40, borderRadius: 'var(--radius-sm)',
      backgroundColor: bg, border: `1px solid ${border}`,
    }}>
      <span style={{ fontSize: 18, fontWeight: 700, color, lineHeight: 1, fontFamily: 'var(--font-sans)' }}>
        {label.charAt(0)}
      </span>
      <span style={{ fontSize: 9, color, opacity: 0.7, fontFamily: 'var(--font-sans)' }}>
        {score}
      </span>
    </div>
  );
}

export function GroupRow({
  group,
  childCount,
  expanded,
  selected,
  depth,
  onToggle,
  onSelect,
  onClick,
  densityStyles,
}: GroupRowProps) {
  const [hover, setHover] = useState(false);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ display: 'flex', flexDirection: 'column' }}
    >
      <div
        onClick={() => onClick(group)}
        style={{
          display: 'grid',
          gridTemplateColumns: '48px 1fr 100px 100px 140px 130px 80px',
          alignItems: 'center',
          gap: 8,
          padding: `0 14px`,
          height: densityStyles.rowHeight,
          cursor: 'pointer',
          backgroundColor: selected
            ? 'var(--accent-primary-muted)'
            : hover
              ? 'var(--bg-elevated)'
              : 'transparent',
          borderBottom: '1px solid var(--border-subtle)',
          borderLeft: `3px solid ${getRiskColor(group.riskScore)}`,
          transition: 'background 0.1s',
          paddingLeft: depth > 0 ? 24 : 14,
        }}
        role="row"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick(group);
          }
        }}
      >
        {/* Checkbox */}
        <div
          onClick={e => { e.stopPropagation(); onSelect(group.id); }}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <div style={{
            width: 16, height: 16, borderRadius: 4,
            border: `1.5px solid ${selected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
            backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.12s', cursor: 'pointer',
          }}>
            {selected && (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 5l2.5 2.5L8 3" stroke="var(--text-inverse)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
        </div>

        {/* Host + expand + type */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <button
            onClick={e => { e.stopPropagation(); onToggle(group.id); }}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex',
              color: 'var(--text-muted)',
            }}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse group' : 'Expand group'}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {getTypeIcon(group.type)}
          <span style={{
            fontSize: densityStyles.fontSize, fontWeight: 600, color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)', overflow: 'hidden',
            textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {group.host}
          </span>
          <span style={{
            fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--radius-sm)',
            color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
            border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)', flexShrink: 0,
          }}>
            GROUP
          </span>
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>
            {childCount} asset{childCount !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Risk badge */}
        <RiskBadge score={group.riskScore} label={group.riskLabel} />

        {/* Findings */}
        <div style={{ minWidth: 0 }}>
          <FindingsBar findings={group.findings} />
        </div>

        {/* Last scanned */}
        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
          {group.lastScannedAt ? timeAgo(group.lastScannedAt) : 'Never'}
        </span>

        {/* Scans count */}
        <span style={{
          fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)',
          textAlign: 'right', display: 'block', width: '100%',
        }}>
          {group.scanCount} scan{group.scanCount !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Expanded children - rendered by TableBody */}
    </div>
  );
}