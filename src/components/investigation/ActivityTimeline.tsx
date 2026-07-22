'use client';
// src/components/investigation/ActivityTimeline.tsx
// Generic timeline — accepts TimelineEvent[] so it can power Findings, Assets, Scans, Reports.

import React from 'react';
import { Clock } from 'lucide-react';
import type { TimelineEvent } from '@/contexts/investigation-context';
import { formatDate } from '@/features/findings/services/findings.service';

interface Props {
    events:      TimelineEvent[];
    title?:      string;
    emptyText?:  string;
    compact?:    boolean;
}

function EventDot({ color }: { color?: string }) {
    return (
        <div style={{
            width:       8,
            height:      8,
            borderRadius: '50%',
            background:  color ?? 'var(--border-strong)',
            flexShrink:  0,
            marginTop:   3,
        }} />
    );
}

function EventLine() {
    return (
        <div style={{
            flex:       1,
            width:      1,
            background: 'var(--border-default)',
            margin:     '3px 0',
        }} />
    );
}

export function ActivityTimeline({ events, title = 'Timeline', emptyText = 'No timeline events.', compact = false }: Props) {
    if (events.length === 0) {
        return (
            <div style={{ padding: compact ? '8px 0' : '16px 0', textAlign: 'center' }}>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>{emptyText}</p>
            </div>
        );
    }

    return (
        <div>
            {!compact && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                    <Clock size={13} color="var(--text-muted)" />
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {title}
                    </span>
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column' }}>
                {events.map((ev, i) => (
                    <div key={ev.id} style={{ display: 'flex', gap: 12, paddingBottom: i < events.length - 1 ? 10 : 0 }}>
                        {/* Track */}
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 14 }}>
                            <EventDot color={ev.color} />
                            {i < events.length - 1 && <EventLine />}
                        </div>

                        {/* Content */}
                        <div style={{ paddingBottom: i < events.length - 1 ? 4 : 0 }}>
                            <p style={{
                                fontSize:  compact ? 10 : 11,
                                fontWeight: 600,
                                color:      ev.color ?? 'var(--text-primary)',
                                margin:    '0 0 2px',
                            }}>
                                {ev.label}
                            </p>
                            <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)' }}>
                                {formatDate(ev.timestamp, true)}
                            </p>
                            {ev.meta && Object.keys(ev.meta).length > 0 && (
                                <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {Object.entries(ev.meta).map(([k, v]) => (
                                        <span key={k} style={{ fontSize: 9, color: 'var(--text-muted)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 3, padding: '1px 5px', fontFamily: 'var(--font-mono)' }}>
                                            {k}: {v}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
