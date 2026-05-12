'use client';
// src/components/new-scan/components/ModeSwitcher.tsx

import React from 'react';
import { Target, Layers, Clock } from 'lucide-react';

export type ScanMode = 'single' | 'bulk' | 'schedule';

const MODES: { id: ScanMode; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'single',   label: 'Single Scan', desc: 'Scan one target',                icon: <Target size={18} /> },
    { id: 'bulk',     label: 'Bulk Scan',   desc: 'Scan multiple targets at once',  icon: <Layers size={18} /> },
    { id: 'schedule', label: 'Scheduled',   desc: 'Run on a recurring schedule',    icon: <Clock  size={18} /> },
];

export function ModeSwitcher({ mode, onChange }: { mode: ScanMode; onChange: (m: ScanMode) => void }) {
    return (
        <div style={{
            padding: '14px clamp(12px, 4vw, 28px)',
            flexShrink: 0,
            borderBottom: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
        }}>
            {MODES.map(m => {
                const active = mode === m.id;
                return (
                    <button
                        key={m.id}
                        type="button"
                        onClick={() => onChange(m.id)}
                        style={{
                            display:         'flex',
                            alignItems:      'center',
                            gap:             10,
                            padding:         '10px 16px',
                            borderRadius:    'var(--radius-md)',
                            cursor:          'pointer',
                            border:          `2px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                            backgroundColor: active ? 'var(--accent-subtle)' : 'var(--bg-card)',
                            color:           active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            transition:      'all var(--transition-fast)',
                            fontFamily:      'var(--font-sans)',
                            flex:            '1 1 160px',
                            minWidth:        0,
                            textAlign:       'left',
                        }}
                        onMouseEnter={e => {
                            if (!active) {
                                const el = e.currentTarget as HTMLElement;
                                el.style.backgroundColor = 'var(--bg-elevated)';
                                el.style.borderColor     = 'var(--border-strong)';
                                el.style.color           = 'var(--text-primary)';
                            }
                        }}
                        onMouseLeave={e => {
                            if (!active) {
                                const el = e.currentTarget as HTMLElement;
                                el.style.backgroundColor = 'var(--bg-card)';
                                el.style.borderColor     = 'var(--border-default)';
                                el.style.color           = 'var(--text-secondary)';
                            }
                        }}
                    >
                        <span style={{ flexShrink: 0, opacity: active ? 1 : 0.6 }}>{m.icon}</span>
                        <div>
                            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3 }}>{m.label}</div>
                            <div style={{ fontSize: 11, marginTop: 2, color: active ? 'var(--accent-primary)' : 'var(--text-muted)', opacity: active ? 0.85 : 1 }}>{m.desc}</div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
