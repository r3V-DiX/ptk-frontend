'use client';
// src/features/scans/components/ScanHeader.tsx

import React from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, RefreshCw, Download, ChevronDown, FileText } from 'lucide-react';
import ScanStatusBadge from '@/components/scans/ScanStatusBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { exportScan, getReportUrl } from '@/features/reports/services/reports.service';
import Link from 'next/link';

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
    onCancelClick: () => void;
    onDeleteClick: () => void;
    onRescan:      () => void;
}

export default function ScanHeader({
    scanId, target, targetId, preset, tools, currentStatus,
    cancelling, rescanning, rescanError, onCancelClick, onDeleteClick, onRescan,
}: Props) {
    const router = useRouter();

    const [reportLoading, setReportLoading] = React.useState(false);
    const [exportLoading, setExportLoading] = React.useState<string | null>(null);
    const [exportOpen,    setExportOpen]    = React.useState(false);
    const [actionError,   setActionError]   = React.useState<string | null>(null);

    const isCompleted         = currentStatus === 'completed';
    const isCancelledOrFailed = currentStatus === 'cancelled' || currentStatus === 'failed';

    // Close export dropdown on outside click
    React.useEffect(() => {
        if (!exportOpen) return;
        const handler = () => setExportOpen(false);
        document.addEventListener('click', handler);
        return () => document.removeEventListener('click', handler);
    }, [exportOpen]);

    const handleViewReport = async () => {
        setReportLoading(true);
        setActionError(null);
        const tryGetUrl = async (attempt: number): Promise<string | null> => {
            try {
                const { report_url } = await getReportUrl(scanId);
                return report_url ?? null;
            } catch (err: any) {
                const status = err?.error?.statusCode || err?.response?.status;
                if (status === 404 && attempt === 1) {
                    await new Promise(r => setTimeout(r, 2500));
                    return tryGetUrl(2);
                }
                throw err;
            }
        };
        try {
            const report_url = await tryGetUrl(1);
            if (report_url) window.open(report_url, '_blank', 'noopener,noreferrer');
            else setActionError('Report URL not available. Please try again in a few seconds.');
        } catch (err: any) {
            const status = err?.error?.statusCode || err?.response?.status;
            setActionError(
                status === 404 ? 'Report is still being generated — wait a few seconds and try again.'
                    : status === 400 ? 'Scan is not completed yet.'
                    : 'Failed to load report. Please try again.'
            );
        } finally { setReportLoading(false); }
    };

    const handleExport = async (fmt: 'pdf' | 'csv' | 'json') => {
        setExportLoading(fmt); setExportOpen(false); setActionError(null);
        try { await exportScan(scanId, fmt); }
        catch { setActionError(`Failed to export ${fmt.toUpperCase()} report.`); }
        finally { setExportLoading(null); }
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
                            style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)',
                            margin: '0 0 4px 0', textDecoration: 'none', display: 'inline-block', fontFamily: 'var(--font-mono)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-primary)')}>
                            {target} <span style={{ fontSize: 12, opacity: 0.5 }}>↗</span>
                        </Link>
                        ) : (
                        <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px 0', fontFamily: 'var(--font-mono)' }}>{target}</h1>
                        )}
                        <ScanStatusBadge status={currentStatus} />
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--text-faint)', margin: 0, fontFamily: 'var(--font-mono)' }}>{scanId}</p>
                </div>

                {/* Action buttons */}
                <div className="scan-header-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>

                    {(currentStatus === 'running' || currentStatus === 'queued') && (
                        <button onClick={onCancelClick} disabled={cancelling}
                            style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: cancelling ? 'not-allowed' : 'pointer', color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', opacity: cancelling ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}>
                            {cancelling ? 'Cancelling...' : '✕ Cancel Scan'}
                        </button>
                    )}

                    <button onClick={onDeleteClick}
                        disabled={currentStatus === 'running' || currentStatus === 'queued'}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', opacity: (currentStatus === 'running' || currentStatus === 'queued') ? 0.5 : 1, fontFamily: 'var(--font-sans)', transition: 'all var(--transition-fast)' }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--sev-high-text)'; el.style.borderColor = 'var(--sev-high-border)'; el.style.backgroundColor = 'var(--sev-high-bg)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'transparent'; }}>
                        <Trash2 size={13} /> Delete
                    </button>

                    {(isCompleted || isCancelledOrFailed) && target && (
                        <button onClick={onRescan} disabled={rescanning}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: rescanning ? 'not-allowed' : 'pointer', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', transition: 'all 0.15s', fontFamily: 'var(--font-sans)', opacity: rescanning ? 0.6 : 1 }}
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
                        <button onClick={handleViewReport} disabled={reportLoading}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: reportLoading ? 'not-allowed' : 'pointer', color: '#ffffff', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', opacity: reportLoading ? 0.6 : 1, fontFamily: 'var(--font-sans)' }}>
                            {reportLoading
                                ? <><span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite', display: 'inline-block' }} /> Loading...</>
                                : <><Download size={13} /> Download Report</>}
                        </button>
                    )}

                    {isCompleted && (
                        <button onClick={() => router.push(`/dashboard/reports/${scanId}`)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', transition: 'all 0.15s', fontFamily: 'var(--font-sans)' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                            <FileText size={13} /> Full Report
                        </button>
                    )}

                    {isCompleted && (
                        <div style={{ position: 'relative' }}>
                            <button onClick={e => { e.stopPropagation(); setExportOpen(v => !v); }}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: `1px solid ${exportOpen ? 'var(--border-strong)' : 'var(--border-default)'}`, fontFamily: 'var(--font-sans)' }}>
                                {exportLoading
                                    ? <><span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite', display: 'inline-block' }} /> Exporting...</>
                                    : <><Download size={13} /> Export <ChevronDown size={12} style={{ marginLeft: 2 }} /></>}
                            </button>
                            {exportOpen && (
                                <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, zIndex: 20, minWidth: 130, borderRadius: 'var(--radius-md)', overflow: 'hidden', boxShadow: 'var(--shadow-dropdown)', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-card)' }}
                                    onClick={e => e.stopPropagation()}>
                                    {(['pdf', 'csv', 'json'] as const).map(fmt => (
                                        <button key={fmt} onClick={() => handleExport(fmt)} disabled={exportLoading === fmt}
                                            style={{ width: '100%', padding: '10px 16px', fontSize: 12, textAlign: 'left', cursor: 'pointer', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: 'none', opacity: exportLoading === fmt ? 0.4 : 1, fontFamily: 'var(--font-sans)' }}
                                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                                            {fmt.toUpperCase()} report
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Error banner */}
            {actionError && (
                <div style={{ marginBottom: 16, padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    <span>{actionError}</span>
                    <button onClick={() => setActionError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sev-high-text)', fontSize: 13, marginLeft: 12, fontFamily: 'var(--font-sans)' }}>✕</button>
                </div>
            )}
        </div>
    );
}