'use client';
// src/features/targets/components/overview/TopIssuesCard.tsx
// Top open issues: the first five of /intelligence `top_findings` (open only, already sorted by severity).

import { AlertTriangle, ArrowRight } from 'lucide-react';
import { safeText } from '@/features/targets/intelligence/safe-text';
import type { IntelTopFinding } from '@/features/targets/intelligence';
import { EmptyNote, ErrorNote, OverviewCard, PillButton, SkeletonRows } from './OverviewCard';
import type { CssVars, SeverityKey } from './overview-helpers';
import { severityMeta } from './overview-severity';

interface TopIssuesCardProps {
    findings: IntelTopFinding[] | undefined;
    loading: boolean;
    error: boolean;
    onRetry?: () => void;
    onViewFindings: (severity?: SeverityKey) => void;
    index: number;
}

export function TopIssuesCard({ findings, loading, error, onRetry, onViewFindings, index }: TopIssuesCardProps) {
    const rows = (findings ?? []).slice(0, 5);
    return (
        <OverviewCard
            icon={<AlertTriangle size={17} />}
            title="Top open issues"
            subtitle="Most serious first"
            right={<PillButton onClick={() => onViewFindings()}>View all</PillButton>}
            index={index}
            accent
        >
            {loading ? (
                <SkeletonRows rows={4} height={52} />
            ) : error ? (
                <ErrorNote text="Couldn't load top issues." onRetry={onRetry} />
            ) : rows.length === 0 ? (
                <EmptyNote text="No open issues." />
            ) : (
                <div className="ovw-list">
                    {rows.map((f, i) => {
                        const meta = severityMeta(f.severity);
                        const title = safeText(f.title, 200);
                        const tool = safeText(f.tool, 40);
                        const style: CssVars = { '--i': i };
                        return (
                            <button
                                key={f.id}
                                type="button"
                                style={style}
                                title={title}
                                aria-label={`${title}${meta ? `, ${meta.label}` : ''}. Open findings`}
                                onClick={() => onViewFindings(meta?.key)}
                                className="ovw-row ovw-rv w-full grid-cols-[54px_minmax(0,1fr)_auto] border-0 bg-transparent text-left"
                            >
                                {meta ? (
                                    <span className="rounded-lg py-1 text-center font-mono text-[10.5px] font-bold tracking-[0.06em]" style={{ color: meta.text, backgroundColor: meta.bg }}>{meta.short}</span>
                                ) : <span aria-hidden="true" />}
                                <span className="min-w-0">
                                    <b className="block truncate text-[14px] font-semibold text-[var(--text-primary)]">{title}</b>
                                    {tool && <small className="mt-px block truncate font-mono text-[11.5px] text-[var(--text-muted)]">{tool}</small>}
                                </span>
                                <span className="ovw-go inline-flex items-center gap-[5px] text-[12.5px] font-semibold text-[var(--accent-primary-text)]">
                                    Open <ArrowRight size={13} aria-hidden="true" />
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </OverviewCard>
    );
}
