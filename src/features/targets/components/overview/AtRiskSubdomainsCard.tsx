'use client';
// src/features/targets/components/overview/AtRiskSubdomainsCard.tsx
// Group targets only: child assets with open critical or high findings (from the /summary payload).

import React from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import { EmptyNote, OverviewCard, PillButton } from './OverviewCard';
import type { CssVars } from './overview-helpers';
import { severityMeta } from './overview-severity';

export interface AtRiskChild {
    id: string;
    host: string;
    score: number;
    open_critical: number;
    open_high: number;
}

interface AtRiskSubdomainsCardProps {
    rows: AtRiskChild[] | undefined;
    onViewAll?: () => void;
}

export function AtRiskSubdomainsCard({ rows = [], onViewAll }: AtRiskSubdomainsCardProps) {
    const critical = severityMeta('critical');
    const high = severityMeta('high');
    return (
        <OverviewCard
            icon={<AlertTriangle size={17} />}
            title="At-risk subdomains"
            subtitle="Open critical or high findings"
            right={onViewAll ? <PillButton onClick={onViewAll}>View all</PillButton> : undefined}
            index={7}
            accent
        >
            {rows.length === 0 ? (
                <EmptyNote text="No subdomains with open critical or high findings." />
            ) : (
                <div className="ovw-list">
                    {rows.map((child, i) => {
                        const host = safeText(child.host, 200);
                        const style: CssVars = { '--i': i };
                        return (
                            <Link
                                key={child.id}
                                href={`/dashboard/targets/${encodeURIComponent(child.id)}`}
                                style={style}
                                className="ovw-row ovw-rv grid-cols-[minmax(0,1fr)_auto]"
                            >
                                <b className="truncate text-[14px] font-semibold text-[var(--text-primary)]" title={host}>{host}</b>
                                <span className="flex items-center gap-1.5">
                                    {child.open_critical > 0 && critical && (
                                        <span className="rounded-lg px-2 py-0.5 font-mono text-[10.5px] font-bold" style={{ color: critical.text, backgroundColor: critical.bg }}>C{child.open_critical}</span>
                                    )}
                                    {child.open_high > 0 && high && (
                                        <span className="rounded-lg px-2 py-0.5 font-mono text-[10.5px] font-bold" style={{ color: high.text, backgroundColor: high.bg }}>H{child.open_high}</span>
                                    )}
                                    <span className="w-8 text-right font-mono text-[13px] font-bold tabular-nums text-[var(--text-secondary)]">{Math.round(child.score)}</span>
                                </span>
                            </Link>
                        );
                    })}
                </div>
            )}
        </OverviewCard>
    );
}
