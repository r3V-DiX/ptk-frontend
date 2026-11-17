'use client';
// AssetTimelineTab.tsx — Security event timeline with event filtering.
// Rendered under the full scan history in the combined "Scans & Timeline" tab
// (the scan table itself lives in ScansTab, which is a superset of the old inline table).

import React, { useMemo, useState } from 'react';
import { SecurityEventTimeline } from './SecurityEventTimeline';
import type { TimelineEvent } from '@/contexts/investigation-context';
import type { AssetIntelligenceProfile } from './types';
import { Clock } from 'lucide-react';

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
            color:     'var(--accent-primary)',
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
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                {/* Header + filter pills */}
                <div className="px-5 py-3 min-h-[52px] border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 flex-wrap">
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
                                    type="button"
                                    aria-pressed={active}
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

                <div className="px-5 py-4">
                    <SecurityEventTimeline
                        key={filter}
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
