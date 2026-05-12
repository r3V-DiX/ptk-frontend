// src/components/new-scan/components/ActionBar.tsx

import React from 'react';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';

interface ActionBarProps {
    onBack?:       () => void;
    onNext:        () => void;
    nextLabel:     string;
    nextDisabled?: boolean;
    loading?:      boolean;
}

export default function ActionBar({ onBack, onNext, nextLabel, nextDisabled, loading }: ActionBarProps) {
    const isLaunch = nextLabel === 'Launch Scan' || nextLabel === 'Deploy Schedule' || nextLabel === 'Launching...' || nextLabel === 'Review & Launch';

    return (
        <div style={{
            height:          58,
            flexShrink:      0,
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'space-between',
            paddingLeft:     'clamp(12px, 4vw, 28px)',
            paddingRight:    'clamp(12px, 4vw, 28px)',
            borderTop:       '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
        }}>

            {/* Back */}
            <div>
                {onBack && (
                    <button
                        type="button"
                        onClick={onBack}
                        style={{
                            display:         'inline-flex',
                            alignItems:      'center',
                            gap:             6,
                            padding:         '0 14px',
                            height:          40,
                            borderRadius:    'var(--radius-sm)',
                            border:          '1px solid var(--border-default)',
                            backgroundColor: 'transparent',
                            color:           'var(--text-secondary)',
                            cursor:          'pointer',
                            fontFamily:      'var(--font-sans)',
                            fontSize:        13,
                            fontWeight:      500,
                            transition:      'all var(--transition-fast)',
                        }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
                    >
                        <ArrowLeft size={14} />
                        Back
                    </button>
                )}
            </div>

            {/* Next / Launch */}
            <button
                type="button"
                onClick={onNext}
                disabled={nextDisabled}
                style={{
                    display:         'inline-flex',
                    alignItems:      'center',
                    gap:             8,
                    padding:         '0 22px',
                    height:          40,
                    borderRadius:    'var(--radius-sm)',
                    border:          '1px solid transparent',
                    backgroundColor: nextDisabled ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                    color:           nextDisabled ? 'var(--text-muted)'   : 'var(--text-inverse)',
                    cursor:          nextDisabled ? 'not-allowed'          : 'pointer',
                    opacity:         nextDisabled ? 0.5                    : 1,
                    fontFamily:      'var(--font-sans)',
                    fontSize:        13,
                    fontWeight:      600,
                    transition:      'all var(--transition-fast)',
                }}
                onMouseEnter={e => {
                    if (!nextDisabled) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)';
                }}
                onMouseLeave={e => {
                    if (!nextDisabled) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)';
                }}
            >
                {loading
                    ? <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid currentColor', borderTopColor: 'transparent', animation: 'ns-spin .75s linear infinite', display: 'inline-block', flexShrink: 0 }} />
                    : isLaunch
                    ? <Play size={13} fill="currentColor" />
                    : <ArrowRight size={14} />
                }
                {nextLabel}
            </button>
        </div>
    );
}
