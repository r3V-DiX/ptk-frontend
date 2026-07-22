'use client';
// src/components/investigation/InvestigationActionBar.tsx
// Configurable action bar for investigations. Actions are defined by callers
// so any module can reuse this — Findings, Assets, Scans, Reports.

import React, { useState } from 'react';
import { Copy, Download, ExternalLink, MoreHorizontal } from 'lucide-react';

// ── Action definition ─────────────────────────────────────────────────────────

export type ActionVariant = 'default' | 'primary' | 'danger' | 'success';

export interface BarAction {
    id:        string;
    label:     string;
    icon?:     React.ReactNode;
    variant?:  ActionVariant;
    disabled?: boolean;
    hidden?:   boolean;
    href?:     string;
    onClick?:  () => void | Promise<void>;
}

interface Props {
    actions:   BarAction[];
    maxVisible?: number;
    size?:     'sm' | 'md';
}

// ── Styles ────────────────────────────────────────────────────────────────────

const VARIANT_STYLES: Record<ActionVariant, { color: string; bg: string; border: string; hoverBg: string }> = {
    default: {
        color:   'var(--text-muted)',
        bg:      'transparent',
        border:  'var(--border-default)',
        hoverBg: 'var(--bg-elevated)',
    },
    primary: {
        color:   'var(--text-inverse)',
        bg:      'var(--accent-primary)',
        border:  'var(--accent-primary)',
        hoverBg: 'var(--accent-primary-hover)',
    },
    danger: {
        color:   'var(--status-error)',
        bg:      'transparent',
        border:  'var(--border-default)',
        hoverBg: 'var(--status-error-bg)',
    },
    success: {
        color:   'var(--status-success)',
        bg:      'transparent',
        border:  'var(--border-default)',
        hoverBg: 'var(--status-success-bg)',
    },
};

// ── Individual action button ──────────────────────────────────────────────────

function ActionButton({ action, height }: { action: BarAction; height: number }) {
    const [running, setRunning] = useState(false);
    const style = VARIANT_STYLES[action.variant ?? 'default'];

    const handleClick = async () => {
        if (!action.onClick || action.disabled || running) return;
        setRunning(true);
        try { await action.onClick(); }
        finally { setRunning(false); }
    };

    const baseStyle: React.CSSProperties = {
        display:      'inline-flex',
        alignItems:   'center',
        gap:          5,
        height,
        padding:      height <= 26 ? '0 8px' : '0 12px',
        borderRadius: 'var(--radius-sm)',
        border:       `1px solid ${style.border}`,
        background:   style.bg,
        color:        style.color,
        fontSize:     height <= 26 ? 11 : 12,
        fontWeight:   500,
        fontFamily:   'var(--font-sans)',
        cursor:       (action.disabled || running) ? 'not-allowed' : 'pointer',
        opacity:      (action.disabled || running) ? 0.5 : 1,
        textDecoration: 'none',
        whiteSpace:   'nowrap',
        transition:   'background 0.12s, color 0.12s',
    };

    if (action.href) {
        return (
            <a href={action.href} style={baseStyle}
               onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = style.hoverBg}
               onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = style.bg}
            >
                {action.icon}{action.label}
            </a>
        );
    }

    return (
        <button style={baseStyle} disabled={action.disabled || running} onClick={handleClick}
            onMouseEnter={e => !action.disabled && ((e.currentTarget as HTMLElement).style.background = style.hoverBg)}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = style.bg}
        >
            {running
                ? <span style={{ width: 10, height: 10, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: style.color, animation: 'ptk-spin 0.75s linear infinite', display: 'inline-block' }} />
                : action.icon
            }
            {action.label}
        </button>
    );
}

// ── Overflow dropdown ─────────────────────────────────────────────────────────

function OverflowMenu({ actions, height }: { actions: BarAction[]; height: number }) {
    const [open, setOpen] = useState(false);

    if (actions.length === 0) return null;

    return (
        <div style={{ position: 'relative' }}>
            <button
                onClick={() => setOpen(v => !v)}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: height, height, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                title="More actions"
            >
                <MoreHorizontal size={13} />
            </button>

            {open && (
                <>
                    <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 49 }} />
                    <div style={{ position: 'absolute', right: 0, top: height + 4, zIndex: 50, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-dropdown, 0 8px 24px rgba(0,0,0,0.2))', minWidth: 160, overflow: 'hidden' }}>
                        {actions.map(action => {
                            const style = VARIANT_STYLES[action.variant ?? 'default'];
                            return (
                                <button
                                    key={action.id}
                                    disabled={action.disabled}
                                    onClick={() => { setOpen(false); action.onClick?.(); }}
                                    style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 14px', fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)', background: 'transparent', border: 'none', color: action.disabled ? 'var(--text-muted)' : style.color, cursor: action.disabled ? 'not-allowed' : 'pointer', opacity: action.disabled ? 0.5 : 1, textAlign: 'left' }}
                                    onMouseEnter={e => !action.disabled && ((e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)')}
                                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                                >
                                    {action.icon} {action.label}
                                </button>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}

// ── Preset action factory helpers ─────────────────────────────────────────────

export function makeCopyLinkAction(url?: string): BarAction {
    return {
        id: 'copy-link',
        label: 'Copy Link',
        icon: <Copy size={11} />,
        onClick: async () => {
            await navigator.clipboard.writeText(url ?? window.location.href);
        },
    };
}

export function makeExportAction(onExport: () => void): BarAction {
    return {
        id: 'export',
        label: 'Export',
        icon: <Download size={11} />,
        onClick: onExport,
    };
}

export function makeOpenPageAction(href: string): BarAction {
    return {
        id: 'open-page',
        label: 'Open Full Page',
        icon: <ExternalLink size={11} />,
        href,
    };
}

// ── Main component ────────────────────────────────────────────────────────────

export function InvestigationActionBar({ actions, maxVisible = 4, size = 'sm' }: Props) {
    const visible  = actions.filter(a => !a.hidden).slice(0, maxVisible);
    const overflow = actions.filter(a => !a.hidden).slice(maxVisible);
    const height   = size === 'sm' ? 26 : 30;

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'nowrap' }}>
            {visible.map(action => (
                <ActionButton key={action.id} action={action} height={height} />
            ))}
            <OverflowMenu actions={overflow} height={height} />
        </div>
    );
}
