'use client';
// AssetTimelineTab.tsx — Phase 5 (Sprint 6.1): Historical Timeline with event filtering
// Reuses ActivityTimeline. Adds filter pills for event type.
// Shows scan history, score changes, and inventory events.

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActivityTimeline } from '@/components/investigation/ActivityTimeline';
import type { TimelineEvent } from '@/contexts/investigation-context';
import type { AssetIntelligenceProfile } from './types';
import { timeAgo } from '@/lib/utils/time';

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
};

// ── Event type definitions ─────────────────────────────────────────────────────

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

// ── Recent scans table ────────────────────────────────────────────────────────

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
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                    Scan History
                </span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{intel.total_scans} total</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', minWidth: 440, borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                            {['STATUS', 'TOOLS', 'FINDINGS', 'STARTED', 'DURATION'].map(h => (
                                <th key={h} style={{ padding: '7px 14px', textAlign: 'left', fontSize: 9, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.06em', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {scans.slice(0, 15).map((s, i) => {
                            const statusColor = STATUS_COLOR[s.status] ?? 'var(--text-muted)';
                            const dur = s.duration_seconds != null
                                ? (s.duration_seconds >= 60 ? `${Math.floor(s.duration_seconds / 60)}m ${Math.round(s.duration_seconds % 60)}s` : `${Math.round(s.duration_seconds)}s`)
                                : '—';
                            return (
                                <tr key={s.id}
                                    style={{ borderBottom: i < scans.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 0.1s' }}
                                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                                    <td style={{ padding: '9px 14px' }}>
                                        <Link href={`/dashboard/scans/${s.id}`}
                                            style={{ fontSize: 10, fontWeight: 600, color: statusColor, textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-sans)' }}>
                                            {s.status}
                                        </Link>
                                    </td>
                                    <td style={{ padding: '9px 14px', color: 'var(--text-muted)', fontSize: 10, fontFamily: 'var(--font-mono)' }}>
                                        {s.tools.slice(0, 4).join(', ')}{s.tools.length > 4 ? ` +${s.tools.length - 4}` : ''}
                                    </td>
                                    <td style={{ padding: '9px 14px', color: s.findings_count > 0 ? 'var(--sev-high-text)' : 'var(--text-muted)', fontWeight: s.findings_count > 0 ? 700 : 400, fontFamily: 'var(--font-mono)' }}>
                                        {s.findings_count}
                                    </td>
                                    <td style={{ padding: '9px 14px', color: 'var(--text-muted)', fontSize: 11 }}>
                                        {s.started_at ? timeAgo(s.started_at) : '—'}
                                    </td>
                                    <td style={{ padding: '9px 14px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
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
                events.push({
                    id:        `score-${i}`,
                    type:      delta > 0 ? 'score_change' : 'finding_detected',
                    label:     `Risk score ${delta > 0 ? 'improved' : 'worsened'} by ${Math.abs(delta).toFixed(0)} points (${prev.toFixed(0)} → ${curr.toFixed(0)})`,
                    timestamp: history[i].recorded_at,
                    color:     delta > 0 ? 'var(--status-success)' : 'var(--sev-high-text)',
                });
            }
        }
    }

    // Scan events
    for (const s of intel.recent_scans) {
        if (!s.started_at) continue;
        if (s.status === 'completed') {
            events.push({
                id:        `scan-${s.id}`,
                type:      'scan_completed',
                label:     `Scan completed — ${s.findings_count} finding${s.findings_count !== 1 ? 's' : ''} (${s.tools.length} tool${s.tools.length !== 1 ? 's' : ''})`,
                timestamp: s.completed_at ?? s.started_at,
                color:     s.findings_count > 0 ? 'var(--sev-medium-text)' : 'var(--status-success)',
                meta:      { scan_id: s.id },
            });
        } else if (s.status === 'failed') {
            events.push({
                id:        `scan-fail-${s.id}`,
                type:      'scan_failed',
                label:     'Scan failed',
                timestamp: s.completed_at ?? s.started_at,
                color:     'var(--sev-critical-text)',
            });
        }
    }

    // Inventory event
    if (intel.target.created_at) {
        events.push({
            id:        'created',
            type:      'scan_queued',
            label:     'Asset added to inventory',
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

    // Count per filter for badges
    const counts = useMemo(() => {
        const result: Partial<Record<EventFilter, number>> = {};
        for (const [key, types] of Object.entries(FILTER_TYPES) as [EventFilter, string[]][]) {
            if (key === 'all') continue;
            result[key] = allEvents.filter(e => types.includes(e.type)).length;
        }
        return result;
    }, [allEvents]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <RecentScansTable intel={intel} />

            <div style={card}>
                {/* Header + filter pills */}
                <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em', flexShrink: 0 }}>
                        Risk Timeline
                    </span>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginLeft: 4 }}>
                        {(Object.keys(FILTER_LABELS) as EventFilter[]).map(f => {
                            const count = f === 'all' ? allEvents.length : (counts[f] ?? 0);
                            const active = filter === f;
                            return (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    style={{
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        height: 22, padding: '0 8px', borderRadius: 'var(--radius-pill)',
                                        fontSize: 10, fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s',
                                        border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                        backgroundColor: active ? 'var(--accent-primary-muted)' : 'transparent',
                                        color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                                        fontFamily: 'var(--font-sans)',
                                    }}>
                                    {FILTER_LABELS[f]}
                                    {count > 0 && <span style={{ fontSize: 9, opacity: 0.8 }}>({count})</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div style={{ padding: '10px 0' }}>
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
