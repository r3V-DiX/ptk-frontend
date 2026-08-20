'use client';
// src/app/dashboard/reports/ReportsExportButtons.tsx
import React from 'react';
import { FORMAT_CFG } from './shared';

const DlIcon = () => (
    <svg width="9" height="9" viewBox="0 0 10 10" fill="none">
        <path d="M5 1v6M2 7l3 2 3-2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const Spin = ({ color }: { color: string }) => (
    <span style={{
        display: 'inline-block', width: 9, height: 9, borderRadius: '50%',
        border: `1.5px solid ${color}`, borderTopColor: 'transparent',
        animation: 'ptk-spin 0.7s linear infinite', flexShrink: 0,
    }} />
);

// Softer per-format colors — reduced saturation from raw accent values
const HTML_CFG = { key: 'html' as const, label: 'HTML', color: '#6366F1', bg: 'rgba(99,102,241,0.07)',  border: 'rgba(99,102,241,0.18)'  };
const PDF_CFG  = { key: 'pdf'  as const, label: 'PDF',  color: '#B45309', bg: 'rgba(180,83,9,0.06)',    border: 'rgba(180,83,9,0.16)'    };
const DOCX_CFG = { key: 'docx' as const, label: 'DOCX', color: '#2563EB', bg: 'rgba(37,99,235,0.06)',   border: 'rgba(37,99,235,0.16)'   };
const CSV_CFG  = { key: 'csv'  as const, label: 'CSV',  color: '#047857', bg: 'rgba(4,120,87,0.06)',    border: 'rgba(4,120,87,0.16)'    };
const JSON_CFG = { key: 'json' as const, label: 'JSON', color: '#8B5CF6', bg: 'rgba(139,92,246,0.06)', border: 'rgba(139,92,246,0.16)' };

const ALL_FORMATS = [HTML_CFG, PDF_CFG, DOCX_CFG, CSV_CFG, JSON_CFG];

interface Props {
    scanId:      string;
    downloading: Record<string, boolean>;
    onDownload:  (e: React.MouseEvent, scanId: string, format: 'html' | 'pdf' | 'docx' | 'csv' | 'json') => void;
    vertical?:   boolean;
}

export default function ReportsExportButtons({ scanId, downloading, onDownload, vertical }: Props) {
    // FORMAT_CFG drives shared.ts consumers (wizard etc.) — keep the spread below
    void FORMAT_CFG;

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: vertical ? 'column' : 'row',
                gap: 5,
                flexWrap: 'nowrap',
                alignItems: 'center',
            }}
            onClick={e => e.stopPropagation()}
        >
            {ALL_FORMATS.map(({ key, label, color, bg, border }) => {
                const busy = !!downloading[`${scanId}-${key}`];
                return (
                    <button
                        key={key}
                        onClick={e => onDownload(e, scanId, key)}
                        disabled={busy}
                        title={`Download ${label} report`}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 3.5,
                            height: 24,
                            padding: vertical ? '5px 10px' : '0 6.5px',
                            color,
                            backgroundColor: bg,
                            border: `1px solid ${border}`,
                            borderRadius: 5,
                            fontSize: 10,
                            fontWeight: 600,
                            fontFamily: 'var(--font-mono)',
                            cursor: busy ? 'not-allowed' : 'pointer',
                            opacity: busy ? 0.45 : 1,
                            transition: 'all 0.15s ease',
                            width: vertical ? '100%' : undefined,
                            whiteSpace: 'nowrap',
                            letterSpacing: '0.02em',
                        }}
                        onMouseEnter={e => {
                            if (!busy) {
                                (e.currentTarget as HTMLElement).style.opacity = '0.75';
                                (e.currentTarget as HTMLElement).style.transform = 'translateY(-0.5px)';
                            }
                        }}
                        onMouseLeave={e => {
                            if (!busy) {
                                (e.currentTarget as HTMLElement).style.opacity = '1';
                                (e.currentTarget as HTMLElement).style.transform = 'none';
                            }
                        }}
                    >
                        {busy ? <Spin color={color} /> : <DlIcon />}
                        {label}
                    </button>
                );
            })}
        </div>
    );
}
