'use client';
// AssetTimelineTab.tsx — Historical Timeline & Scan Audit Activity with event filtering

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActivityTimeline } from '@/components/investigation/ActivityTimeline';
import type { TimelineEvent } from '@/contexts/investigation-context';
import type { AssetIntelligenceProfile } from './types';
import { timeAgo } from '@/lib/utils/time';
import { Clock, History, Play } from 'lucide-react';

type EventFilter = 'all' | 'scans' | 'risk' | 'inventory';

const FILTER_TYPES: Record<EventFilter, string[]> = {
    all:       [],
    scans:     ['scan_completed', 'scan_failed'],
    risk:      ['finding_detected', 'score_change'],
    inventory: ['scan_queued'],
};

const FILTER_LABELS: Record<EventFilter, string> = {
    all:       'All Events',
    scans:     'Scans',
    risk:      'Risk Changes',
    inventory: 'Inventory',
};

// ── Recent Scans Table ────────────────────────────────────────────────────────

function RecentScansTable({ intel }: { intel: AssetIntelligenceProfile }) {
    const scans = intel.recent_scans;
    if (!scans.length) return null;

    const STATUS_COLOR: Record<string, string> = {
        completed: 'var(--status-success)',
        failed:    'var(--sev-critical-text)',
        cancelled: 'var(--text-muted)',
        running:   'var(--accent-primary)',
        queued:    'var(--text-muted)',
    };

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-2">
                    <History size={14} className="text-[var(--accent-primary)]" />
                    <span>Scan History</span>
                </span>
                <span className="text-xs font-mono text-[var(--text-muted)]">{intel.total_scans} total</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[500px] text-xs border-collapse">
                    <thead>
                        <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                            <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">STATUS</th>
                            <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">TOOLS</th>
                            <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">FINDINGS</th>
                            <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">STARTED</th>
                            <th className="px-5 py-2.5 text-left text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">DURATION</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                        {scans.slice(0, 15).map(s => {
                            const statusColor = STATUS_COLOR[s.status] ?? 'var(--text-muted)';
                            const dur = s.duration_seconds != null
                                ? (s.duration_seconds >= 60 ? `${Math.floor(s.duration_seconds / 60)}m ${Math.round(s.duration_seconds % 60)}s` : `${Math.round(s.duration_seconds)}s`)
                                : '—';
                            return (
                                <tr
                                    key={s.id}
                                    className="hover:bg-[var(--bg-elevated)] transition-colors"
                                >
                                    <td className="px-5 py-3">
                                        <Link
                                            href={`/dashboard/scans/${s.id}`}
                                            className="text-[11px] font-mono font-bold tracking-wider uppercase hover:underline"
                                            style={{ color: statusColor }}
                                        >
                                            {s.status}
                                        </Link>
                                    </td>
                                    <td className="px-5 py-3 text-[11px] font-mono text-[var(--text-muted)]">
                                        {s.tools.slice(0, 4).join(', ')}{s.tools.length > 4 ? ` +${s.tools.length - 4}` : ''}
                                    </td>
                                    <td className="px-5 py-3 font-mono">
                                        <span className={s.findings_count > 0 ? 'text-[var(--sev-high-text)] font-bold' : 'text-[var(--text-muted)]'}>
                                            {s.findings_count}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3 text-[11px] text-[var(--text-muted)]">
                                        {s.started_at ? timeAgo(s.started_at) : '—'}
                                    </td>
                                    <td className="px-5 py-3 text-[11px] font-mono text-[var(--text-muted)]">
                                        {dur}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

// ── Build timeline events ─────────────────────────────────────────────────────

function buildAssetTimeline(intel: AssetIntelligenceProfile): TimelineEvent[] {
    const events: TimelineEvent[] = [];

    // Score changes (>5 points threshold)
    const history = intel.risk.score_history;
    if (history.length >= 2) {
        for (let i = 1; i < history.length; i++) {
            const prev  = history[i - 1].score;
            const curr  = history[i].score;
            const delta = curr - prev;
            if (Math.abs(delta) >= 5) {
                const improved = delta > 0;
                events.push({
                    id:        `score-change-${i}`,
                    type:      'score_change',
                    label:     improved
                        ? `Security score improved by +${delta} pts (${prev} → ${curr})`
                        : `Security score dropped by ${delta} pts (${prev} → ${curr})`,
                    timestamp: history[i].recorded_at,
                    color:     improved ? 'var(--status-success)' : 'var(--sev-high-text)',
                });
            }
        }
    }

    // Recent scans
    for (const scan of intel.recent_scans) {
        if (scan.started_at) {
            events.push({
                id:        `scan-${scan.id}`,
                type:      scan.status === 'completed' ? 'scan_completed' : 'scan_failed',
                label:     scan.status === 'completed'
                    ? `Scan completed · ${scan.findings_count} finding${scan.findings_count !== 1 ? 's' : ''} detected (${scan.tools.slice(0, 3).join(', ')})`
                    : `Scan failed or cancelled (${scan.tools.slice(0, 2).join(', ')})`,
                timestamp: scan.started_at,
                color:     scan.status === 'completed' ? 'var(--status-success)' : 'var(--sev-critical-text)',
            });
        }
    }

    // Asset created
    if (intel.target.created_at) {
        events.push({
            id:        'asset-created',
            type:      'scan_queued',
            label:     'Asset registered in target inventory',
            timestamp: intel.target.created_at,
            color:     'var(--text-muted)',
        });
    }

    return events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

// ── Main export ───────────────────────────────────────────────────────────────

export function AssetTimelineTab({ intel }: { intel: AssetIntelligenceProfile }) {
    const [filter, setFilter] = useState<EventFilter>('all');
    const allEvents = useMemo(() => buildAssetTimeline(intel), [intel]);

    const filteredEvents = useMemo(() => {
        if (filter === 'all') return allEvents;
        const types = FILTER_TYPES[filter];
        return allEvents.filter(e => types.includes(e.type));
    }, [allEvents, filter]);

    const counts = useMemo(() => {
        const result: Partial<Record<EventFilter, number>> = {};
        for (const [key, types] of Object.entries(FILTER_TYPES) as [EventFilter, string[]][]) {
            if (key === 'all') continue;
            result[key] = allEvents.filter(e => types.includes(e.type)).length;
        }
        return result;
    }, [allEvents]);

    return (
        <div className="flex flex-col gap-4 font-sans animate-fadeIn">
            <RecentScansTable intel={intel} />

            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                {/* Header + filter pills */}
                <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-2">
                        <Clock size={14} className="text-[var(--accent-primary)]" />
                        <span>Security Event Timeline</span>
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        {(Object.keys(FILTER_LABELS) as EventFilter[]).map(f => {
                            const count = f === 'all' ? allEvents.length : (counts[f] ?? 0);
                            const active = filter === f;
                            return (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                        active
                                            ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                                            : 'bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-default)]'
                                    }`}
                                >
                                    <span>{FILTER_LABELS[f]}</span>
                                    {count > 0 && <span className="font-mono text-[10px] opacity-80">({count})</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="p-5 sm:p-6">
                    <ActivityTimeline
                        events={filteredEvents}
                        emptyText={filter === 'all'
                            ? 'No timeline events yet. Run a scan to start building history.'
                            : `No ${FILTER_LABELS[filter].toLowerCase()} events yet.`}
                    />
                </div>
            </div>
        </div>
    );
}
