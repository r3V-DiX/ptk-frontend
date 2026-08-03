// src/features/targets/components/AttentionRow.tsx

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import SevPills from '@/components/ui/SevPills';
import TypeBadge from '@/components/targets/TypeBadge';
import PresetModal from '@/components/scans/PresetModal';

function scoreColor(s: number) {
    if (s >= 80) return 'var(--accent-primary)';
    if (s >= 60) return 'var(--sev-medium-text)';
    return 'var(--sev-critical-text)';
}

function scoreLabel(s: number): { label: string; color: string } {
    if (s >= 90) return { label: 'Secure',          color: 'var(--accent-primary)'    };
    if (s >= 70) return { label: 'Moderate',         color: 'var(--sev-medium-text)'   };
    if (s >= 40) return { label: 'Needs Attention',  color: 'var(--sev-high-text)'     };
    return              { label: 'High Risk',         color: 'var(--sev-critical-text)' };
}

interface Props {
    target:   ApiTarget;
    isLast:   boolean;
    onDelete: (id: string, host: string) => void;
}

export default function AttentionRow({ target, isLast, onDelete }: Props) {
    const router = useRouter();
    const rawScore = target.stats?.score;
    const score    = rawScore != null ? Math.round(rawScore) : null;
    const [scanModalOpen, setScanModalOpen] = useState(false);
    const sl = score != null ? scoreLabel(score) : null;

    return (
        <div
            onClick={() => router.push(`/dashboard/targets/${target.id}`)}
            style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '11px 20px', cursor: 'pointer',
                borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                transition: 'background 0.1s',
            }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>

            {/* Alert dot */}
            <span style={{
                width: 6, height: 6, borderRadius: '50%',
                backgroundColor: 'var(--sev-critical-text)', flexShrink: 0,
                boxShadow: '0 0 0 3px var(--sev-critical-bg)',
            }} />

            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {target.host}
                    </span>
                    {target.type && <TypeBadge type={target.type} />}
                </div>
                {target.name && (
                    <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>{target.name}</div>
                )}
            </div>

            <span className="trow-sevpills"><SevPills bySeverity={target.stats?.by_severity ?? {}} /></span>

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, flexShrink: 0 }}>
                {score != null && sl ? (
                    <>
                        <span style={{ fontSize: 13, fontWeight: 800, color: scoreColor(score), width: 28, textAlign: 'right', fontFamily: 'var(--font-sans)' }}>
                            {score}
                        </span>
                        <span className="trow-score-label" style={{ fontSize: 9, fontWeight: 600, color: sl.color, fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                            {sl.label}
                        </span>
                    </>
                ) : (
                    <span className="trow-score-label" style={{ fontSize: 9, fontWeight: 600, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                        Not scanned
                    </span>
                )}
            </div>

            <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <button
                    onClick={e => { e.stopPropagation(); setScanModalOpen(true); }}
                    className="trow-btn trow-btn-scan-danger"
                    style={{
                        padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                        color: 'var(--sev-critical-text)', backgroundColor: 'var(--sev-critical-bg)',
                        border: '1px solid var(--sev-critical-border)', minHeight: 28, fontFamily: 'var(--font-sans)',
                    }}>
                    <span className="trow-btn-label">Scan</span>
                    <span className="trow-btn-icon">▶</span>
                </button>
                <button
                    onClick={e => { e.stopPropagation(); router.push(`/dashboard/targets/${target.id}`); }}
                    className="trow-btn trow-btn-view"
                    style={{
                        padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                        color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
                        border: '1px solid var(--accent-primary)', minHeight: 28, fontFamily: 'var(--font-sans)',
                    }}>
                    <span className="trow-btn-label">View</span>
                    <span className="trow-btn-icon">→</span>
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
