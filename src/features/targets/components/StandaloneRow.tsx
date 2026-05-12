'use client';
// src/features/targets/components/StandaloneRow.tsx

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import SevPills from '@/components/ui/SevPills';
import PresetModal from '@/components/scans/PresetModal';
import TypeBadge from '@/components/targets/TypeBadge';

function scoreColor(s: number) {
    if (s >= 80) return 'var(--accent-primary)';
    if (s >= 60) return 'var(--sev-medium-text)';
    return 'var(--sev-critical-text)';
}

function scoreLabel(s: number): { label: string; color: string } {
    if (s >= 90) return { label: 'Secure',         color: 'var(--accent-primary)'    };
    if (s >= 70) return { label: 'Moderate',        color: 'var(--sev-medium-text)'   };
    if (s >= 40) return { label: 'Needs Attention', color: 'var(--sev-high-text)'     };
    return              { label: 'High Risk',        color: 'var(--sev-critical-text)' };
}

function timeAgo(d: string | null): string {
    if (!d) return '—';
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
}

interface Props {
    target:   ApiTarget;
    isLast:   boolean;
    onDelete: (id: string, host: string) => void;
}

export default function StandaloneRow({ target, isLast, onDelete }: Props) {
    const router = useRouter();
    const score  = Math.round(target.stats?.score ?? 100);
    const [scanModalOpen, setScanModalOpen] = useState(false);

    return (
        <div
            onClick={() => router.push(`/dashboard/targets/${target.id}`)}
            style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 20px', cursor: 'pointer',
                borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                transition: 'background 0.1s',
            }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>

            <span style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>◎</span>

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {target.host}
                    </span>
                    {target.type && <TypeBadge type={target.type} />}
                </div>
                {target.name && (
                    <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>{target.name}</div>
                )}
            </div>

            <span className="trow-timestamp" style={{ fontSize: 10, color: 'var(--text-faint)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
                {target.last_scanned_at ? timeAgo(target.last_scanned_at) : 'never'}
            </span>

            <span className="trow-sevpills"><SevPills bySeverity={target.stats?.by_severity ?? {}} /></span>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, flexShrink: 0 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: scoreColor(score), width: 28, textAlign: 'right', fontFamily: 'var(--font-sans)' }}>
                    {score}
                </span>
                <span className="trow-score-label" style={{ fontSize: 9, fontWeight: 600, color: scoreLabel(score).color, fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                    {scoreLabel(score).label}
                </span>
            </div>

            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button
                    onClick={e => { e.stopPropagation(); setScanModalOpen(true); }}
                    className="trow-btn"
                    style={{ padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', minHeight: 28, fontFamily: 'var(--font-sans)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                    <span className="trow-btn-label">Scan</span>
                    <span className="trow-btn-icon">▶</span>
                </button>

                <button
                    onClick={e => { e.stopPropagation(); onDelete(target.id, target.host); }}
                    className="trow-btn"
                    style={{ padding: '4px 8px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-faint)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', minHeight: 28, fontFamily: 'var(--font-sans)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--sev-high-text)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--sev-high-border)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-faint)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                    ✕
                </button>
            </div>

            {scanModalOpen && (
                <PresetModal
                    targetHost={target.host}
                    targetId={target.id}
                    isGroup={false}
                    childHosts={[]}
                    childCount={1}
                    onClose={() => setScanModalOpen(false)}
                    onLaunched={() => setScanModalOpen(false)}
                />
            )}
        </div>
    );
}
