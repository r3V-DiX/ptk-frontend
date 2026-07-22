'use client';
// src/features/reports/components/studio/StudioTopBar.tsx

import React, { useRef } from 'react';
import {
    ArrowLeft, Save, Send, Eye,
    PanelLeft, PanelRight, List,
} from 'lucide-react';
import type { SaveStatus } from '../../hooks/useStudio';

interface Props {
    name: string;
    saveStatus: SaveStatus;
    leftPanelOpen: boolean;
    rightPanelOpen: boolean;
    outlineVisible: boolean;
    onNameChange: (v: string) => void;
    onBack: () => void;
    onSave: () => void;
    onPreview: () => void;
    onExport: () => void;
    onToggleLeft: () => void;
    onToggleRight: () => void;
    onToggleOutline: () => void;
}

const STATUS_STYLE: Record<SaveStatus, { color: string; label: string }> = {
    saved:   { color: 'var(--status-success)',  label: '✓ Saved'          },
    saving:  { color: 'var(--accent-primary)',   label: 'Saving…'          },
    unsaved: { color: 'var(--sev-medium-text)',  label: '● Unsaved changes' },
    idle:    { color: 'var(--text-muted)',        label: ''                 },
};

export function StudioTopBar({
    name, saveStatus, leftPanelOpen, rightPanelOpen, outlineVisible,
    onNameChange, onBack, onSave, onPreview, onExport,
    onToggleLeft, onToggleRight, onToggleOutline,
}: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const { color, label } = STATUS_STYLE[saveStatus];

    return (
        <div style={{
            height: 52, flexShrink: 0,
            display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px',
            backgroundColor: 'var(--bg-card)',
            borderBottom: '1px solid var(--border-default)',
            fontFamily: 'var(--font-sans)',
        }}>
            {/* Left: back + panel toggles */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <button
                    onClick={onBack}
                    title="Back to Reports"
                    style={iconBtn}
                >
                    <ArrowLeft size={15} />
                </button>

                <div style={{ width: 1, height: 18, background: 'var(--border-default)', margin: '0 2px' }} />

                <button
                    onClick={onToggleLeft}
                    title="Toggle Explorer"
                    style={{ ...iconBtn, color: leftPanelOpen ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                >
                    <PanelLeft size={15} />
                </button>
                <button
                    onClick={onToggleOutline}
                    title="Toggle Outline"
                    style={{ ...iconBtn, color: outlineVisible ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                >
                    <List size={15} />
                </button>
            </div>

            {/* Center: document name */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0 }}>
                <input
                    ref={inputRef}
                    value={name}
                    onChange={e => onNameChange(e.target.value)}
                    style={{
                        maxWidth: 400, width: '100%', height: 30, padding: '0 8px',
                        fontSize: 13, fontWeight: 600, textAlign: 'center',
                        backgroundColor: 'transparent', border: '1px solid transparent',
                        borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                        fontFamily: 'var(--font-sans)', outline: 'none', cursor: 'text',
                        transition: 'all 100ms ease',
                    }}
                    onFocus={e => {
                        e.currentTarget.style.border = '1px solid var(--border-default)';
                        e.currentTarget.style.backgroundColor = 'var(--bg-elevated)';
                    }}
                    onBlur={e => {
                        e.currentTarget.style.border = '1px solid transparent';
                        e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                />
            </div>

            {/* Right: status + actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {label && (
                    <span style={{ fontSize: 10, fontWeight: 500, color, whiteSpace: 'nowrap' }}>
                        {label}
                    </span>
                )}

                <button
                    onClick={onSave}
                    disabled={saveStatus !== 'unsaved'}
                    title="Save (Ctrl+S)"
                    style={{
                        ...smallBtn,
                        color: saveStatus === 'unsaved' ? 'white' : 'var(--text-muted)',
                        backgroundColor: saveStatus === 'unsaved' ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                        borderColor: saveStatus === 'unsaved' ? 'var(--accent-primary)' : 'var(--border-default)',
                        opacity: saveStatus === 'saving' ? 0.6 : 1,
                        cursor: saveStatus === 'unsaved' ? 'pointer' : 'not-allowed',
                    }}
                >
                    <Save size={12} /> Save
                </button>

                <button onClick={onPreview} style={outlineBtn} title="Preview">
                    <Eye size={12} /> Preview
                </button>

                <button onClick={onExport} style={primaryBtn} title="Export">
                    <Send size={12} /> Export
                </button>

                <div style={{ width: 1, height: 18, background: 'var(--border-default)', margin: '0 2px' }} />

                <button
                    onClick={onToggleRight}
                    title="Toggle Inspector"
                    style={{ ...iconBtn, color: rightPanelOpen ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                >
                    <PanelRight size={15} />
                </button>
            </div>
        </div>
    );
}

// ── Shared button styles ───────────────────────────────────────────────────────

const iconBtn: React.CSSProperties = {
    width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'none', border: '1px solid transparent', borderRadius: 'var(--radius-sm)',
    cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0, transition: 'all 100ms',
};

const smallBtn: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 5,
    height: 28, padding: '0 10px',
    fontSize: 11, fontWeight: 600,
    border: '1px solid', borderRadius: 'var(--radius-sm)',
    fontFamily: 'var(--font-sans)', transition: 'all 100ms ease',
};

const outlineBtn: React.CSSProperties = {
    ...smallBtn,
    color: 'var(--text-secondary)',
    backgroundColor: 'transparent',
    borderColor: 'var(--border-default)',
    cursor: 'pointer',
};

const primaryBtn: React.CSSProperties = {
    ...smallBtn,
    color: 'white',
    backgroundColor: 'var(--accent-primary)',
    borderColor: 'var(--accent-primary)',
    cursor: 'pointer',
};
