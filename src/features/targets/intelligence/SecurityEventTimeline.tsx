'use client';
// SecurityEventTimeline.tsx — presentational timeline for the "Security Timeline" sub-tab.
// Local to the target feature so the shared ActivityTimeline (used by findings/orgs/scans) is untouched.
// Motion: stagger-in via the shared staggerIn helper; the global prefers-reduced-motion rule in
// styles/animations.css collapses animations, and hover transforms are gated with motion-safe.

import React from 'react';
import {
    CheckCircle2, XCircle, PackagePlus, TrendingUp, TrendingDown, AlertTriangle, Circle,
    type LucideIcon,
} from 'lucide-react';
import type { TimelineEvent } from '@/contexts/investigation-context';
import { formatDate } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';
import { staggerIn } from '@/lib/animations';

const MAX_STAGGER = 10; // cap so long timelines don't wait on the tail

function kindOf(ev: TimelineEvent): { Icon: LucideIcon; tag: string } {
    switch (ev.type) {
        case 'scan_completed':   return { Icon: CheckCircle2, tag: 'Completed' };
        case 'scan_failed':      return { Icon: XCircle,      tag: 'Failed' };
        case 'scan_queued':      return { Icon: PackagePlus,  tag: 'Inventory' };
        case 'finding_detected': return { Icon: AlertTriangle, tag: 'Finding' };
        case 'score_change':
            return ev.color === 'var(--status-success)'
                ? { Icon: TrendingUp,   tag: 'Score up' }
                : { Icon: TrendingDown, tag: 'Score down' };
        default:                 return { Icon: Circle,       tag: 'Event' };
    }
}

interface Props {
    events:     TimelineEvent[];
    emptyText?: string;
}

export function SecurityEventTimeline({ events, emptyText = 'No timeline events.' }: Props) {
    if (events.length === 0) {
        return (
            <div className="py-6 text-center">
                <p className="m-0 text-xs italic text-[var(--text-muted)]">{emptyText}</p>
            </div>
        );
    }

    return (
        <ol className="m-0 p-0 list-none flex flex-col">
            {events.map((ev, i) => {
                const isLast = i === events.length - 1;
                const color  = ev.color ?? 'var(--border-strong)';
                const { Icon, tag } = kindOf(ev);
                return (
                    <li
                        key={ev.id}
                        className="group relative pl-11"
                        style={staggerIn(Math.min(i, MAX_STAGGER), 'slide-up', 45)}
                    >
                        {/* Connector rail */}
                        {!isLast && (
                            <span
                                aria-hidden="true"
                                className="absolute left-[15px] top-8 -bottom-1 w-px"
                                style={{ background: `linear-gradient(to bottom, color-mix(in srgb, ${color} 45%, var(--border-default)), var(--border-subtle))` }}
                            />
                        )}

                        {/* Marker */}
                        <span
                            aria-hidden="true"
                            className="absolute left-1 top-2.5 flex items-center justify-center w-6 h-6 rounded-full transition-transform duration-200 motion-safe:group-hover:scale-110"
                            style={{
                                color,
                                backgroundColor: `color-mix(in srgb, ${color} 14%, var(--bg-card))`,
                                border:          `1px solid color-mix(in srgb, ${color} 40%, transparent)`,
                                boxShadow:       '0 0 0 3px var(--bg-card)',
                            }}
                        >
                            <Icon size={12} strokeWidth={2.5} />
                        </span>

                        {/* Content */}
                        <div className="mb-1 rounded-xl px-3 py-2.5 border border-transparent transition-all duration-200 group-hover:bg-[var(--bg-elevated)] group-hover:border-[var(--border-subtle)] motion-safe:group-hover:translate-x-0.5">
                            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                                <p className="m-0 min-w-0 flex-1 basis-60 text-[13px] font-semibold leading-snug text-[var(--text-primary)] break-words">
                                    {ev.label}
                                </p>
                                <span
                                    className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
                                    style={{
                                        color,
                                        backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
                                        border:          `1px solid color-mix(in srgb, ${color} 30%, transparent)`,
                                    }}
                                >
                                    {tag}
                                </span>
                            </div>
                            <p className="m-0 mt-1 text-[11px] leading-tight font-mono text-[var(--text-muted)]">
                                <span title={ev.timestamp}>{formatDate(ev.timestamp, true)}</span>
                                <span aria-hidden="true" className="mx-1.5 opacity-40">·</span>
                                <span>{timeAgo(ev.timestamp)}</span>
                            </p>
                            {ev.meta && Object.keys(ev.meta).length > 0 && (
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    {Object.entries(ev.meta).map(([k, v]) => (
                                        <span key={k} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                                            <span className="text-[var(--text-muted)]">{k}:</span>
                                            <span className="font-semibold">{v}</span>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
