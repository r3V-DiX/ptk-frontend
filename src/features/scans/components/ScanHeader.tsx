'use client';
// src/features/scans/components/ScanHeader.tsx

import React from 'react';
import { Trash2, RefreshCw, Download, FileText } from 'lucide-react';
import ScanStatusBadge from '@/components/scans/ScanStatusBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { downloadReport } from '@/features/reports/services/reports.service';
import Link from 'next/link';
import { ScanReportButton } from './ScanReportButton';

const PRESET_ICONS: Record<string, string> = {
    quick: '⚡', recon: '🔍', vuln: '⚑', deep: '◎', custom: '⚙',
};
const PRESET_LABELS: Record<string, string> = {
    quick: 'Quick Check', recon: 'Recon', vuln: 'Vulnerability Scan', deep: 'Deep Assessment', custom: 'Custom',
};

interface Props {
    scanId:        string;
    target:        string;
    targetId?:     string;
    preset:        string | null;
    tools:         string[];
    currentStatus: string;
    cancelling:    boolean;
    rescanning?:   boolean;
    rescanError?:  string | null;
    hasReport?:    boolean;
    onCancelClick: () => void;
    onDeleteClick: () => void;
    onRescan:      () => void;
}

export default function ScanHeader({
    scanId, target, targetId, preset, tools, currentStatus,
    cancelling, rescanning, rescanError, hasReport, onCancelClick, onDeleteClick, onRescan,
}: Props) {
    const [exportLoading, setExportLoading] = React.useState(false);
    const [actionError,   setActionError]   = React.useState<string | null>(null);

    const isCompleted         = currentStatus === 'completed';
    const isCancelledOrFailed = currentStatus === 'cancelled' || currentStatus === 'failed' || currentStatus === 'timeout';

    const handleExportCsv = async () => {
        setExportLoading(true); setActionError(null);
        try { await downloadReport(scanId, 'csv'); }
        catch { setActionError('Failed to export CSV.'); }
        finally { setExportLoading(false); }
    };

    return (
        <div>

            {/* Title row */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: actionError ? 16 : 0 }}>
                <div>
                    {preset && preset !== 'custom' && (
                        <div style={{ marginBottom: 6 }}>
                            <span style={{ fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 'var(--radius-pill)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                                {PRESET_ICONS[preset] ?? ''} {PRESET_LABELS[preset] ?? preset}
                            </span>
                        </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                        {targetId ? (
                        <Link href={`/dashboard/targets/${targetId}`}
                            style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)',
                            margin: '0 0 4px 0', textDecoration: 'none', display: 'inline-block', fontFamily: 'var(--font-mono)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}>
                            {target} <span style={{ fontSize: 12, opacity: 0.5 }}>↗</span>
                        </Link>
                        ) : (
                        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px 0', fontFamily: 'var(--font-mono)' }}>{target}</h1>
                        )}
                        <ScanStatusBadge status={currentStatus} />
                    </div>
                    <p style={{ fontSize: 10, color: 'var(--text-faint)', margin: 0, fontFamily: 'var(--font-mono)' }}>{scanId}</p>
                </div>

                {/* Action buttons */}
                <div className="scan-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>

                    {(currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing') && (
                        <button onClick={onCancelClick} disabled={cancelling}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: cancelling ? 'not-allowed' : 'pointer', color: 'var(--sev-critical-text)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--sev-critical-border)', opacity: cancelling ? 0.5 : 1, fontFamily: 'var(--font-sans)', transition: 'all var(--transition-fast)' }}
                            onMouseEnter={e => { if (!cancelling) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--sev-critical-bg)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}>
                            {cancelling ? 'Cancelling...' : '✕ Cancel Scan'}
                        </button>
                    )}

                    <button onClick={onDeleteClick}
                        disabled={currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing' || currentStatus === 'cancelling'}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', opacity: (currentStatus === 'running' || currentStatus === 'queued' || currentStatus === 'initializing' || currentStatus === 'cancelling') ? 0.5 : 1, fontFamily: 'var(--font-sans)', transition: 'all var(--transition-fast)' }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--sev-high-text)'; el.style.borderColor = 'var(--sev-high-border)'; el.style.backgroundColor = 'var(--sev-high-bg)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'transparent'; }}>
                        <Trash2 size={13} /> Delete
                    </button>

                    {(isCompleted || isCancelledOrFailed) && target && (
                        <button onClick={onRescan} disabled={rescanning}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: rescanning ? 'not-allowed' : 'pointer', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', transition: 'all 0.15s', fontFamily: 'var(--font-sans)', opacity: rescanning ? 0.6 : 1 }}
                            onMouseEnter={e => { if (!rescanning) { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--accent-primary)'; el.style.borderColor = 'var(--accent-primary)'; el.style.backgroundColor = 'var(--accent-primary-muted)'; } }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'var(--bg-elevated)'; }}
                            title={preset && preset !== 'custom' ? `Scan again with ${PRESET_LABELS[preset] ?? preset}` : 'Re-scan with same tools'}>
                            {rescanning
                                ? <><span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite', display: 'inline-block' }} /> Rescanning...</>
                                : <><RefreshCw size={13} /> {preset && preset !== 'custom' ? 'Scan Again' : 'Re-scan'}</>}
                        </button>
                    )}
                    {rescanError && (
                        <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>{rescanError}</span>
                    )}

                    {isCompleted && (
                        <ScanReportButton scanId={scanId} compact />
                    )}

                    {isCompleted && hasReport && (
                        <Link
                            href={`/dashboard/reports/${scanId}`}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                height: 32, padding: '0 14px',
                                fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)',
                                color: 'var(--accent-primary)',
                                backgroundColor: 'var(--accent-primary-muted)',
                                border: '1px solid var(--accent-border)',
                                borderRadius: 'var(--radius-sm)',
                                textDecoration: 'none', transition: 'all var(--transition-fast)',
                            }}
                            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--accent-subtle)'; el.style.borderColor = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--accent-primary-muted)'; el.style.borderColor = 'var(--accent-border)'; }}
                        >
                            <FileText size={12} /> View Report
                        </Link>
                    )}

                    {isCompleted && (
                        <button onClick={handleExportCsv} disabled={exportLoading}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: exportLoading ? 'not-allowed' : 'pointer', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', opacity: exportLoading ? 0.6 : 1, fontFamily: 'var(--font-sans)', transition: 'all var(--transition-fast)' }}
                            onMouseEnter={e => { if (!exportLoading) { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; } }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}>
                            {exportLoading
                                ? <><span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite', display: 'inline-block' }} /> Exporting...</>
                                : <><Download size={13} /> Export CSV</>}
                        </button>
                    )}
                </div>
            </div>

            {/* Error banner */}
            {actionError && (
                <div style={{ marginBottom: 16, padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: '3px solid var(--sev-high-text)', color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    <span>{actionError}</span>
                    <button onClick={() => setActionError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sev-high-text)', fontSize: 13, marginLeft: 12, fontFamily: 'var(--font-sans)' }}>✕</button>
                </div>
            )}
        </div>
    );
}