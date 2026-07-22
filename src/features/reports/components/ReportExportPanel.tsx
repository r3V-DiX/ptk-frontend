'use client';
// src/features/reports/components/ReportExportPanel.tsx

import React, { useState } from 'react';
import { Download, FileText, Table, CheckCircle, AlertCircle, ExternalLink, RefreshCw } from 'lucide-react';
import { downloadReport } from '../services/reports.service';
import type { ReportDocument } from '../types';

interface Props {
    doc: ReportDocument;
}

type ExportState = 'idle' | 'loading' | 'done' | 'error';

interface ExportItem {
    key:      string;
    label:    string;
    desc:     string;
    icon:     React.ReactNode;
    color:    string;
    bg:       string;
    border:   string;
}

const EXPORT_OPTIONS: ExportItem[] = [
    {
        key:    'html',
        label:  'View HTML',
        desc:   'Open pre-built HTML report in new tab',
        icon:   <ExternalLink size={16} />,
        color:  'var(--accent-primary)',
        bg:     'var(--accent-subtle)',
        border: 'var(--accent-border)',
    },
    {
        key:    'pdf',
        label:  'Export PDF',
        desc:   'Download print-ready PDF with branding',
        icon:   <FileText size={16} />,
        color:  'var(--sev-high-text)',
        bg:     'var(--sev-high-bg)',
        border: 'var(--sev-high-border)',
    },
    {
        key:    'csv',
        label:  'Export CSV',
        desc:   'Flat findings CSV for spreadsheets',
        icon:   <Table size={16} />,
        color:  '#10B981',
        bg:     'rgba(16,185,129,0.08)',
        border: 'rgba(16,185,129,0.2)',
    },
];

export function ReportExportPanel({ doc }: Props) {
    const [states, setStates] = useState<Record<string, ExportState>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const primaryScanId = doc.scan_ids[0] ?? null;

    const setExportState = (key: string, state: ExportState) => {
        setStates(prev => ({ ...prev, [key]: state }));
    };

    const setExportError = (key: string, msg: string) => {
        setErrors(prev => ({ ...prev, [key]: msg }));
    };

    const handleExport = async (key: string) => {
        if (!primaryScanId) return;
        setExportState(key, 'loading');
        setExportError(key, '');
        try {
            await downloadReport(primaryScanId, key as 'html' | 'pdf' | 'csv');
            setExportState(key, 'done');
            setTimeout(() => setExportState(key, 'idle'), 2500);
        } catch (err: unknown) {
            setExportError(key, err instanceof Error ? err.message : 'Export failed');
            setExportState(key, 'error');
        }
    };

    const noScan = !primaryScanId;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Status */}
            <div style={{ padding: '10px 12px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Report: </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>{doc.name}</span>
                    <span style={{
                        marginLeft: 'auto', fontSize: 9, fontWeight: 700, textTransform: 'uppercase',
                        letterSpacing: '0.06em', padding: '2px 7px', borderRadius: 'var(--radius-pill)',
                        backgroundColor: doc.status === 'draft' ? 'var(--bg-elevated)' : 'var(--accent-subtle)',
                        color: doc.status === 'draft' ? 'var(--text-muted)' : 'var(--accent-primary)',
                        border: `1px solid ${doc.status === 'draft' ? 'var(--border-default)' : 'var(--accent-border)'}`,
                    }}>
                        {doc.status}
                    </span>
                </div>
                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                    {doc.scan_ids.length} scan{doc.scan_ids.length !== 1 ? 's' : ''} · {doc.target_ids.length} target{doc.target_ids.length !== 1 ? 's' : ''}
                    {doc.engagement_id ? ` · Engagement ${doc.engagement_id.slice(-6)}` : ''}
                </p>
            </div>

            {noScan ? (
                <div style={{ padding: '20px', textAlign: 'center', backgroundColor: 'var(--bg-elevated)', border: '1px dashed var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                    <AlertCircle size={20} color="var(--text-muted)" style={{ marginBottom: 8 }} />
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 4px', fontWeight: 600 }}>No scan linked</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        Export requires at least one scan. Link scans from the report creation step.
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {EXPORT_OPTIONS.map(opt => (
                        <ActionButton
                            key={opt.key}
                            label={opt.label}
                            desc={opt.desc}
                            icon={opt.icon}
                            color={opt.color}
                            bg={opt.bg}
                            border={opt.border}
                            state={states[opt.key] ?? 'idle'}
                            error={errors[opt.key]}
                            onClick={() => handleExport(opt.key)}
                        />
                    ))}
                </div>
            )}

            {/* Scheduling note */}
            <div style={{ padding: '10px 12px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)' }}>
                <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 4px' }}>Scheduling</p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                    Automatic report generation after scan completion is configured in the Scheduled Scans module.
                    Weekly / monthly reports can be set up via the scheduling system.
                </p>
            </div>
        </div>
    );
}

// ── Action button ──────────────────────────────────────────────────────────────

function ActionButton({
    label, desc, icon, color, bg, border, state, error, onClick,
}: {
    label:   string;
    desc:    string;
    icon:    React.ReactNode;
    color:   string;
    bg:      string;
    border:  string;
    state:   ExportState;
    error?:  string;
    onClick: () => void;
}) {
    const loading = state === 'loading';
    const done    = state === 'done';
    const errored = state === 'error';

    return (
        <div>
            <button
                onClick={onClick}
                disabled={loading}
                style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    width: '100%', padding: '10px 12px',
                    backgroundColor: done ? bg : errored ? 'var(--sev-high-bg)' : 'var(--bg-card)',
                    border: `1px solid ${done ? border : errored ? 'var(--sev-high-border)' : 'var(--border-default)'}`,
                    borderRadius: 'var(--radius-sm)', cursor: loading ? 'not-allowed' : 'pointer',
                    textAlign: 'left', fontFamily: 'var(--font-sans)', opacity: loading ? 0.7 : 1,
                    transition: 'all 150ms ease',
                }}>
                <span style={{ color: done ? color : errored ? 'var(--sev-high-text)' : color, flexShrink: 0 }}>
                    {loading ? <RefreshCw size={14} style={{ animation: 'ptk-spin 1s linear infinite' }} /> : done ? <CheckCircle size={14} /> : errored ? <AlertCircle size={14} /> : icon}
                </span>
                <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{label}</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: 0 }}>{desc}</p>
                </div>
                {!loading && !done && !errored && (
                    <Download size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                )}
            </button>
            {errored && error && (
                <p style={{ fontSize: 10, color: 'var(--sev-high-text)', margin: '3px 0 0 12px' }}>{error}</p>
            )}
        </div>
    );
}
