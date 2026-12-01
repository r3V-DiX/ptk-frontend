'use client';
// src/features/scans/components/ActiveScansSection.tsx

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ScanProgressCard from '@/components/scans/ScanProgressCard';
import { CategoryBadge } from './ScanBadges';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { mono } from './scans-shared';
import type { SingleScan, BulkScan } from './scans-shared';

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: '2px',
};

interface Props {
    activeSingles: SingleScan[];
    activeBulks:   BulkScan[];
    totalActive:   number;
    onSingleComplete: (id: string) => void;
    onSingleDeleted:  (id: string) => void;
}

export default function ActiveScansSection({
    activeSingles, activeBulks, totalActive, onSingleComplete, onSingleDeleted,
}: Props) {
    const router = useRouter();
    if (totalActive === 0) return null;

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: 'var(--warn)', display: 'inline-block', animation: 'ping 1s infinite' }} />
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--warn)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Active — {totalActive} scan{totalActive !== 1 ? 's' : ''} running
                </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', gap: 12 }}>
                {activeSingles.map(s => (
                    <ScanProgressCard
                        key={s.id}
                        scanId={s.id}
                        initialStatus={s.status}
                        onComplete={() => onSingleComplete(s.id)}
                        onDeleted={onSingleDeleted}
                    />
                ))}

                {activeBulks.map(b => (
                    <div
                        key={b.id}
                        style={{ ...card, padding: '14px 16px', cursor: 'pointer' }}
                        className="group hover:border-[var(--border-strong)] hover:shadow-md transition-all"
                        onClick={(e) => {
                            if ((e.target as HTMLElement).closest('a, button')) return;
                            router.push(`/dashboard/scans/bulk/${b.id}`);
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                                    <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)', ...mono }}>
                                        {b.parent_target ?? `${b.total_targets} targets`}
                                    </span>
                                    <CategoryBadge category="bulk" />
                                </div>
                                <span style={{ fontSize: 10, color: 'var(--text-faint)', ...mono }}>…{b.id.slice(-10)}</span>
                            </div>
                            <StatusBadge status={b.status} />
                        </div>

                        <div style={{ marginBottom: 8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                <span style={{ fontSize: 11, color: 'var(--text-faint)', ...mono }}>{b.completed_targets}/{b.total_targets} targets</span>
                                <span style={{ fontSize: 11, color: 'var(--warn)', ...mono }}>{b.progress_percent}%</span>
                            </div>
                            <div style={{ height: 3, backgroundColor: 'var(--bg-hover)', borderRadius: '2px', overflow: 'hidden' }}>
                                <div style={{ width: `${b.progress_percent}%`, height: '100%', backgroundColor: 'var(--warn)', borderRadius: '2px', transition: 'width 0.4s ease' }} />
                            </div>
                        </div>

                        <Link href={`/dashboard/scans/bulk/${b.id}`} style={{ fontSize: 11, color: 'var(--accent)', textDecoration: 'none', ...mono }}>
                            View progress →
                        </Link>
                    </div>
                ))}
            </div>
        </div>
    );
}