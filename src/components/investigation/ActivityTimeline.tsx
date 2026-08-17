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
                {events.map((ev, i) => {
                    const isLast = i === events.length - 1;
                    return (
                        <div
                            key={ev.id}
                            style={{
                                position: 'relative',
                                paddingBottom: isLast ? 0 : (compact ? 12 : 16),
                            }}
                        >
                            {/* Seamless Continuous Rail Line */}
                            {!isLast && (
                                <div
                                    aria-hidden="true"
                                    style={{
                                        position: 'absolute',
                                        left: 4,
                                        top: 10,
                                        bottom: 0,
                                        width: 1.5,
                                        background: 'var(--border-default)',
                                    }}
                                />
                            )}

                            {/* Center-Aligned Dot with Background Ring */}
                            <div
                                aria-hidden="true"
                                style={{
                                    position: 'absolute',
                                    left: 0,
                                    top: 3,
                                    width: 9.5,
                                    height: 9.5,
                                    borderRadius: '50%',
                                    background: ev.color ?? 'var(--border-strong)',
                                    boxShadow: '0 0 0 2px var(--bg-card, var(--bg-surface, #fff))',
                                    zIndex: 1,
                                }}
                            />

                            {/* Event Content */}
                            <div style={{ paddingLeft: 22 }}>
                                <p style={{
                                    fontSize:   compact ? 11 : 12,
                                    fontWeight: 600,
                                    lineHeight: 1.35,
                                    color:      ev.color ?? 'var(--text-primary)',
                                    margin:     '0 0 2px',
                                }}>
                                    {ev.label}
                                </p>
                                <p style={{
                                    fontSize:   10,
                                    color:      'var(--text-muted)',
                                    margin:     0,
                                    fontFamily: 'var(--font-mono)',
                                    lineHeight: 1.3,
                                }}>
                                    {formatDate(ev.timestamp, true)}
                                </p>
                                {ev.meta && Object.keys(ev.meta).length > 0 && (
                                    <div style={{ marginTop: 5, display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                        {Object.entries(ev.meta).map(([k, v]) => (
                                            <span
                                                key={k}
                                                style={{
                                                    fontSize:     9.5,
                                                    color:        'var(--text-secondary)',
                                                    background:   'var(--bg-elevated)',
                                                    border:       '1px solid var(--border-subtle)',
                                                    borderRadius: 4,
                                                    padding:      '2px 6px',
                                                    fontFamily:   'var(--font-mono)',
                                                    display:      'inline-flex',
                                                    alignItems:   'center',
                                                    gap:          3,
                                                }}
                                            >
                                                <span style={{ color: 'var(--text-muted)' }}>{k}:</span>
                                                <span style={{ fontWeight: 600 }}>{v}</span>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
