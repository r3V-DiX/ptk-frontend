// src/features/targets/components/UnscannedRow.tsx

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import TypeBadge from '@/components/targets/TypeBadge';
import PresetModal from '@/components/scans/PresetModal';

interface Props {
    target:   ApiTarget;
    isLast:   boolean;
    onDelete: (id: string, host: string) => void;
}

export default function UnscannedRow({ target, isLast, onDelete }: Props) {
    const router = useRouter();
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
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {target.host}
                    </span>
                    {target.type && <TypeBadge type={target.type} />}
                </div>
                {target.name && (
                    <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>{target.name}</div>
                )}
            </div>

            <div style={{ fontSize: 10, color: 'var(--text-faint)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
                never scanned
            </div>

            <div style={{ width: 28, flexShrink: 0 }} />

            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button
                    onClick={e => { e.stopPropagation(); setScanModalOpen(true); }}
                    style={{
                        padding: '4px 10px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                        color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
                        border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-inverse)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-muted)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}>
                    Scan now
                </button>
                <button
                    onClick={e => { e.stopPropagation(); onDelete(target.id, target.host); }}
                    style={{ padding: '4px 8px', fontSize: 10, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-faint)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)' }}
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
