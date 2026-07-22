'use client';
// src/features/reports/components/wizard/StepExport.tsx

import React, { useState } from 'react';
import { FileText, Download, AlertCircle, Loader, Table, CheckCircle, ExternalLink, History } from 'lucide-react';
import type { ReportDocument } from '../../types';
import { downloadReport } from '../../services/reports.service';
import { useRouter } from 'next/navigation';

interface Props {
    doc: ReportDocument | null;
}

type ActionState = 'idle' | 'loading' | 'done' | 'error';

const FORMATS: { key: 'html' | 'pdf' | 'csv'; label: string; desc: string; icon: React.ReactNode; color: string; bg: string; border: string }[] = [
    { key: 'html', label: 'Download HTML', desc: 'Full interactive report.',      icon: <FileText size={14} />, color: 'var(--accent-primary)',  bg: 'var(--accent-subtle)',  border: 'var(--accent-border)'  },
    { key: 'pdf',  label: 'Download PDF',  desc: 'Print-ready PDF document.',     icon: <Download size={14} />, color: 'var(--sev-high-text)',   bg: 'var(--sev-high-bg)',    border: 'var(--sev-high-border)'},
    { key: 'csv',  label: 'Download CSV',  desc: 'Findings as a spreadsheet.',    icon: <Table    size={14} />, color: 'var(--status-success)',  bg: 'var(--success-dim)',    border: 'var(--success-border)' },
];

export function StepExport({ doc }: Props) {
    const router = useRouter();
    const scanId = doc?.scan_ids?.[0] ?? null;

    const [states, setStates] = useState<Record<string, ActionState>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const noScan = !scanId;

    const handleDownload = async (format: 'html' | 'pdf' | 'csv') => {
        if (!scanId) return;
        setStates(p => ({ ...p, [format]: 'loading' }));
        setErrors(p => ({ ...p, [format]: '' }));
        try {
            await downloadReport(scanId, format);
            setStates(p => ({ ...p, [format]: 'done' }));
            setTimeout(() => setStates(p => ({ ...p, [format]: 'idle' })), 3000);
        } catch (err: any) {
            setStates(p => ({ ...p, [format]: 'error' }));
            setErrors(p => ({ ...p, [format]: err?.response?.data?.detail || `${format.toUpperCase()} download failed` }));
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
                <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Download Report
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    {noScan
                        ? 'No scan linked to this document.'
                        : 'Choose a format to download. The report is generated automatically on first download.'}
                </p>
            </div>

            {noScan && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', backgroundColor: 'var(--status-warning-bg)', border: '1px solid var(--warning-border)', borderRadius: 'var(--radius-md)' }}>
                    <AlertCircle size={14} color="var(--status-warning)" />
                    <span style={{ fontSize: 12, color: 'var(--warning-text)' }}>
                        Go back to Step 1 and select a source scan.
                    </span>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
                {FORMATS.map(f => {
                    const state = states[f.key] ?? 'idle';
                    const err   = errors[f.key];
                    const busy  = state === 'loading';
                    return (
                        <button
                            key={f.key}
                            onClick={() => handleDownload(f.key)}
                            disabled={noScan || busy}
                            style={{
                                textAlign: 'left', padding: '12px 14px',
                                backgroundColor: state === 'done' ? 'var(--success-dim)' : f.bg,
                                border: `1px solid ${state === 'done' ? 'var(--success-border)' : f.border}`,
                                borderRadius: 'var(--radius-md)',
                                cursor: noScan || busy ? 'not-allowed' : 'pointer',
                                opacity: noScan ? 0.45 : 1,
                                fontFamily: 'var(--font-sans)',
                                transition: 'opacity 100ms',
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                <span style={{ color: state === 'done' ? 'var(--status-success)' : f.color }}>
                                    {busy        ? <Loader      size={14} style={{ animation: 'ptk-spin 0.7s linear infinite' }} /> :
                                     state === 'done' ? <CheckCircle size={14} /> : f.icon}
                                </span>
                                <span style={{ fontSize: 12, fontWeight: 700, color: state === 'done' ? 'var(--status-success)' : f.color }}>
                                    {busy ? 'Downloading…' : state === 'done' ? 'Downloaded' : f.label}
                                </span>
                            </div>
                            <p style={{ margin: 0, fontSize: 10, color: 'var(--text-muted)' }}>{f.desc}</p>
                            {err && <p style={{ margin: '4px 0 0', fontSize: 10, color: 'var(--danger-text)' }}>{err}</p>}
                        </button>
                    );
                })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 4, borderTop: '1px solid var(--border-subtle)' }}>
                {doc && (
                    <button
                        onClick={() => router.push(`/dashboard/reports/studio/${doc.id}`)}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, height: 32, padding: '0 12px', fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                    >
                        <ExternalLink size={11} /> Open in Report Studio
                    </button>
                )}
                <button
                    onClick={() => router.push('/dashboard/reports')}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, height: 32, padding: '0 12px', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                >
                    <History size={11} /> Report History
                </button>
            </div>
        </div>
    );
}
