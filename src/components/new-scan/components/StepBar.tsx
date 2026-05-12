// src/components/new-scan/components/StepBar.tsx

import React from 'react';
import { Check } from 'lucide-react';

interface StepBarProps {
    steps:   string[];
    current: number;
}

export default function StepBar({ steps, current }: StepBarProps) {
    return (
        <div style={{
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'center',
            padding:         '12px clamp(12px, 4vw, 28px)',
            flexShrink:      0,
            borderBottom:    '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            overflowX:       'auto',
            gap:             0,
        }}>
            {steps.map((label, i) => {
                const done   = i < current;
                const active = i === current;
                return (
                    <React.Fragment key={label}>
                        {/* Step pill */}
                        <div style={{
                            display:         'inline-flex',
                            alignItems:      'center',
                            gap:             6,
                            padding:         '5px 12px',
                            borderRadius:    'var(--radius-pill)',
                            border:          `1.5px solid ${active ? 'var(--accent-primary)' : done ? 'var(--accent-border)' : 'var(--border-default)'}`,
                            backgroundColor: active ? 'var(--accent-primary)' : done ? 'var(--accent-subtle)' : 'transparent',
                            flexShrink:      0,
                            transition:      'all .2s',
                        }}>
                            {/* Number / check */}
                            <div style={{
                                width:           18,
                                height:          18,
                                borderRadius:    '50%',
                                display:         'flex',
                                alignItems:      'center',
                                justifyContent:  'center',
                                backgroundColor: active ? 'rgba(255,255,255,0.25)' : done ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                flexShrink:      0,
                            }}>
                                {done
                                    ? <Check size={11} color="var(--text-inverse)" strokeWidth={2.5} />
                                    : <span style={{ fontSize: 10, fontWeight: 700, color: active ? 'var(--text-inverse)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1 }}>{i + 1}</span>
                                }
                            </div>
                            {/* Label */}
                            <span style={{
                                fontSize:   12,
                                fontWeight: active ? 600 : done ? 500 : 400,
                                color:      active ? 'var(--text-inverse)' : done ? 'var(--accent-primary)' : 'var(--text-muted)',
                                whiteSpace: 'nowrap',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                {label}
                            </span>
                        </div>

                        {/* Connector */}
                        {i < steps.length - 1 && (
                            <div style={{
                                width:           28,
                                height:          1,
                                margin:          '0 4px',
                                flexShrink:      0,
                                backgroundColor: done ? 'var(--accent-border)' : 'var(--border-default)',
                                transition:      'background-color .3s',
                            }} />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
