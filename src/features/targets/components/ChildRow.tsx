// src/features/targets/components/ChildRow.tsx

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import SevPills from '@/components/ui/SevPills';
import PresetModal from '@/components/scans/PresetModal';
import TypeBadge from '@/components/targets/TypeBadge';
import { timeAgo } from '@/lib/utils/time';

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

interface Props {
    child:    ApiTarget;
    isLast:   boolean;
    onDelete: (id: string, host: string) => void;
}

export default function ChildRow({ child, isLast, onDelete }: Props) {
    const router = useRouter();
    const rawScore = child.stats?.score;
    const score    = rawScore != null ? Math.round(rawScore) : null;
    const [scanModalOpen, setScanModalOpen] = useState(false);

    return (
        <div
            onClick={() => router.push(`/dashboard/targets/${child.id}`)}
            style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 20px 10px 48px', cursor: 'pointer',
                borderBottom: isLast ? '1px solid var(--border-default)' : '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-primary)', transition: 'background 0.1s',
            }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-primary)')}>

            <div style={{
                width: 2, alignSelf: 'stretch', flexShrink: 0,
                backgroundColor: 'var(--border-subtle)', borderRadius: 'var(--radius-sm)', marginRight: 4,
            }} />

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {child.host}
                    </span>
                    {child.type && <TypeBadge type={child.type} />}
                </div>
                {child.name && (
                    <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>{child.name}</div>
                )}
            </div>

            <span className="trow-timestamp" style={{ fontSize: 10, color: 'var(--text-faint)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
                {child.last_scanned_at ? timeAgo(child.last_scanned_at) : 'never'}
            </span>

            <span className="trow-sevpills"><SevPills bySeverity={child.stats?.by_severity ?? {}} /></span>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, flexShrink: 0 }}>
                {score != null ? (
                    <>
                        <span style={{ fontSize: 13, fontWeight: 800, color: scoreColor(score), width: 28, textAlign: 'right', fontFamily: 'var(--font-sans)' }}>
                            {score}
                        </span>
                        <span className="trow-score-label" style={{ fontSize: 9, fontWeight: 600, color: scoreLabel(score).color, fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                            {scoreLabel(score).label}
                        </span>
                    </>
                ) : (
                    <span className="trow-score-label" style={{ fontSize: 9, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                        Not scanned
                    </span>
                )}
            </div>

            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button
                    onClick={e => { e.stopPropagation(); setScanModalOpen(true); }}
                    className="trow-btn"
                    style={{ padding: '3px 8px', fontSize: 9, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', minHeight: 28, fontFamily: 'var(--font-sans)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                    <span className="trow-btn-label">Scan</span>
                    <span className="trow-btn-icon">▶</span>
                </button>
                <button
                    onClick={e => { e.stopPropagation(); onDelete(child.id, child.host); }}
                    className="trow-btn"
                    style={{ padding: '3px 6px', fontSize: 9, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-faint)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', minHeight: 28, fontFamily: 'var(--font-sans)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--sev-high-text)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--sev-high-border)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-faint)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                    ✕
                </button>
            </div>
            {scanModalOpen && (
                <PresetModal
                    targetHost={child.host}
                    targetId={child.id}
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
