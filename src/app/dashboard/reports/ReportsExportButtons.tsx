'use client';
// src/app/dashboard/reports/ReportsExportButtons.tsx
import React from 'react';
import { FORMAT_CFG } from './shared';
import type { ExportFormat } from '@/features/reports/services/reports.service';

const DlIcon = () => (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <path d="M5 1v6M2 7l3 2 3-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const ExtIcon = () => (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <path d="M4 2H2a1 1 0 00-1 1v5a1 1 0 001 1h5a1 1 0 001-1V6M6 1h3m0 0v3m0-3L4.5 5.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const Spin = ({ color }: { color: string }) => (
    <span style={{
        display: 'inline-block', width: 10, height: 10, borderRadius: '50%',
        border: `1.5px solid ${color}`, borderTopColor: 'transparent',
        animation: 'spin 0.7s linear infinite', flexShrink: 0,
    }} />
);

interface Props {
    scanId:      string;
    downloading: Record<string, boolean>;
    onExport:    (e: React.MouseEvent, scanId: string, format: ExportFormat) => void;
    onViewHTML:  (e: React.MouseEvent, scanId: string) => void;
    vertical?:   boolean;
}

export default function ReportsExportButtons({ scanId, downloading, onExport, onViewHTML, vertical }: Props) {
    const htmlBusy = !!downloading[`${scanId}-html`];

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: vertical ? 'column' : 'row',
                gap: vertical ? 4 : 6,
                flexWrap: vertical ? 'nowrap' : 'wrap',
            }}
            onClick={e => e.stopPropagation()}
        >
            {/* ── Primary: View HTML Report ── */}
            <button
                onClick={e => onViewHTML(e, scanId)}
                disabled={htmlBusy}
                title="Open HTML report in new tab"
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    padding: vertical ? '7px 12px' : '5px 12px',
                    color: 'var(--text-inverse)',
                    backgroundColor: 'var(--accent-primary)',
                    border: '1px solid var(--accent-primary)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 11, fontWeight: 700,
                    fontFamily: 'var(--font-sans)',
                    cursor: htmlBusy ? 'not-allowed' : 'pointer',
                    opacity: htmlBusy ? 0.5 : 1,
                    transition: 'all 0.15s',
                    width: vertical ? '100%' : undefined,
                }}
                onMouseEnter={e => { if (!htmlBusy) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'; }}
                onMouseLeave={e => { if (!htmlBusy) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; }}>
                {htmlBusy ? <Spin color="#fff" /> : <ExtIcon />}
                View Report
            </button>

            {/* ── Secondary: PDF / CSV ── */}
            {FORMAT_CFG.map(({ key, label, color, bg, border }) => {
                const busy = !!downloading[`${scanId}-${key}`];
                return (
                    <button
                        key={key}
                        onClick={e => onExport(e, scanId, key)}
                        disabled={busy}
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: vertical ? '6px 10px' : '5px 10px',
                            color, backgroundColor: bg,
                            border: `1px solid ${border}`,
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 11, fontWeight: 600,
                            fontFamily: 'var(--font-mono)',
                            cursor: busy ? 'not-allowed' : 'pointer',
                            opacity: busy ? 0.5 : 1,
                            transition: 'opacity 0.15s',
                            width: vertical ? '100%' : undefined,
                        }}
                        onMouseEnter={e => { if (!busy) (e.currentTarget as HTMLElement).style.opacity = '0.75'; }}
                        onMouseLeave={e => { if (!busy) (e.currentTarget as HTMLElement).style.opacity = '1'; }}>
                        {busy ? <Spin color={color} /> : <DlIcon />}
                        {label}
                    </button>
                );
            })}
        </div>
    );
}