'use client';
// src/components/findings/FindingsStatsBar.tsx

import React, { useMemo } from 'react';
import type { Finding } from '@/lib/types/index';

interface Props {
    findings:   Finding[];
    total:      number;
    onExport:   () => void;
}

function Sparkline({ counts }: { counts: number[] }) {
    const max  = Math.max(...counts, 1);
    const w    = 120;
    const h    = 28;
    const pts  = counts.map((v, i) => {
        const x = counts.length < 2 ? w / 2 : (i / (counts.length - 1)) * w;
        const y = h - (v / max) * (h - 4) - 2;
        return `${x},${y}`;
    });

    return (
        <svg
            width={w}
            height={h}
            viewBox={`0 0 ${w} ${h}`}
            style={{ overflow: 'visible' }}
        >
            <polyline
                points={pts.join(' ')}
                fill="none"
                stroke="var(--accent-primary)"
                strokeWidth={1.5}
                strokeLinejoin="round"
                strokeLinecap="round"
            />
            {counts.map((v, i) => {
                const x = counts.length < 2 ? w / 2 : (i / (counts.length - 1)) * w;
                const y = h - (v / max) * (h - 4) - 2;
                return (
                    <circle
                        key={i}
                        cx={x}
                        cy={y}
                        r={3}
                        fill="var(--accent-primary)"
                        opacity={0.8}
                    />
                );
            })}
        </svg>
    );
}

export default function FindingsStatsBar({ findings, total, onExport }: Props) {
    const critHighOpen = useMemo(() =>
        findings.filter(f =>
            (f.severity === 'critical' || f.severity === 'high') && f.status === 'open'
        ).length,
        [findings]
    );

    const newThisWeek = useMemo(() => {
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        return findings.filter(f => new Date(f.created_at).getTime() > weekAgo).length;
    }, [findings]);

    const slaBreached = useMemo(() => {
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        return findings.filter(f =>
            f.status === 'open' && new Date(f.created_at).getTime() < weekAgo
        ).length;
    }, [findings]);

    const sparkCounts = useMemo(() => {
        const buckets = Array(7).fill(0);
        const now     = Date.now();
        findings.forEach(f => {
            const age = (now - new Date(f.created_at).getTime()) / (24 * 60 * 60 * 1000);
            const idx = Math.min(Math.floor(age), 6);
            buckets[6 - idx]++;
        });
        return buckets;
    }, [findings]);

    const stats = [
        { label: 'Total',        value: total,        color: 'var(--text-primary)'   },
        { label: 'Critical/High',value: critHighOpen,  color: 'var(--sev-high)'       },
        { label: 'New this week', value: newThisWeek,  color: 'var(--accent-primary)' },
        { label: 'SLA breached',  value: slaBreached,  color: 'var(--sev-critical)'   },
    ];

    return (
        <div style={{
            height:          64,
            flexShrink:      0,
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'space-between',
            padding:         '0 24px',
            backgroundColor: 'var(--bg-card)',
            borderBottom:    '1px solid var(--border-default)',
            gap:             16,
            overflow:        'visible',
        }}>
            {/* Left — stat pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 24, overflow: 'visible' }}>
                {stats.map(s => (
                    <div key={s.label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <span style={{
                            fontSize:   20,
                            fontWeight: 700,
                            color:      s.color,
                            lineHeight: 1,
                            fontFamily: 'var(--font-sans)',
                        }}>
                            {s.value.toLocaleString()}
                        </span>
                        <span style={{
                            fontSize:   12,
                            color:      'var(--text-muted)',
                            fontFamily: 'var(--font-sans)',
                            lineHeight: 1,
                        }}>
                            {s.label}
                        </span>
                    </div>
                ))}
            </div>

            {/* Middle — sparkline */}
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Sparkline counts={sparkCounts} />
            </div>

            {/* Right — export */}
            <button
                onClick={onExport}
                style={{
                    height:          32,
                    padding:         '0 14px',
                    borderRadius:    'var(--radius-sm)',
                    border:          '1px solid var(--border-default)',
                    backgroundColor: 'transparent',
                    color:           'var(--text-secondary)',
                    fontSize:        12,
                    fontWeight:      500,
                    fontFamily:      'var(--font-sans)',
                    cursor:          'pointer',
                    transition:      'all var(--transition-fast)',
                    flexShrink:      0,
                }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
            >
                Export All
            </button>
        </div>
    );
}
