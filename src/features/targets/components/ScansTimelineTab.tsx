'use client';
// src/features/targets/components/ScansTimelineTab.tsx
// "Scans & Timeline" with two sub-tabs, one visible at a time:
//   Scan History      — full scan history (from /targets/{id}/scans)
//   Security Timeline — score changes, scan outcomes, asset registration (with filters)
// The timeline reads the shared /intelligence profile, so it adds no extra request.
// Both panels stay mounted (the inactive one is hidden) so the timeline's filter
// selection is kept when switching sub-tabs.

import React, { useState } from 'react';
import { ScansTab, type ScansTabProps } from './ScansTab';
import { AssetTimelineTab, useAssetIntelligence } from '@/features/targets/intelligence';

function TimelineSection({ targetId }: { targetId: string }) {
    const { data, loading, error, refetch } = useAssetIntelligence(targetId);

    if (loading) return (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
            Loading timeline…
        </div>
    );

    if (error || !data) return (
        <div style={{ padding: '24px', textAlign: 'center', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 8px', fontFamily: 'var(--font-sans)' }}>
                Couldn&apos;t load the event timeline.
            </p>
            <button onClick={refetch} style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                Retry →
            </button>
        </div>
    );

    return <AssetTimelineTab intel={data} />;
}

type SubTab = 'history' | 'timeline';

const SUB_TABS: { key: SubTab; label: string }[] = [
    { key: 'history',  label: 'Scan History' },
    { key: 'timeline', label: 'Security Timeline' },
];

export function ScansTimelineTab({ targetId, ...scansProps }: ScansTabProps & { targetId: string }) {
    const [sub, setSub] = useState<SubTab>('history');
    const count = scansProps.scans.length;

    return (
        <div className="flex flex-col gap-4">
            <div
                role="tablist"
                aria-label="Scans and timeline sections"
                className="inline-flex self-start max-w-full overflow-x-auto scrollbar-none gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]"
            >
                {SUB_TABS.map(t => {
                    const active = sub === t.key;
                    return (
                        <button
                            key={t.key}
                            type="button"
                            role="tab"
                            id={`scans-subtab-${t.key}`}
                            aria-selected={active}
                            aria-controls={`scans-subpanel-${t.key}`}
                            onClick={() => setSub(t.key)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <span>{t.label}</span>
                            {t.key === 'history' && count > 0 && (
                                <span className={`font-mono text-[10px] ${active ? 'opacity-80' : 'text-[var(--text-muted)]'}`}>({count})</span>
                            )}
                        </button>
                    );
                })}
            </div>

            <div role="tabpanel" id="scans-subpanel-history" aria-labelledby="scans-subtab-history" hidden={sub !== 'history'}>
                <ScansTab {...scansProps} />
            </div>
            <div role="tabpanel" id="scans-subpanel-timeline" aria-labelledby="scans-subtab-timeline" hidden={sub !== 'timeline'}>
                <TimelineSection targetId={targetId} />
            </div>
        </div>
    );
}
