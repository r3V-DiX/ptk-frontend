'use client';
// src/features/scans/components/ScanReportButton.tsx

import React, { useState, useEffect } from 'react';
import { FileText, RefreshCw, AlertTriangle, Loader2, Download } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';

interface ReportStatus {
    has_report:                   boolean;
    report_url:                   string | null;
    report_generated_at:          string | null;
    findings_modified_after_report: boolean;
}

function timeAgo(isoString: string): string {
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 60)   return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

interface ScanReportButtonProps {
    scanId: string;
}

export function ScanReportButton({ scanId }: ScanReportButtonProps) {
    const [status,      setStatus]      = useState<ReportStatus | null>(null);
    const [loading,     setLoading]     = useState(true);
    const [generating,  setGenerating]  = useState(false);
    const [error,       setError]       = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        ptkClient.get(`/api/v1/scans/${scanId}/report-status`)
            .then(res => { if (!cancelled) setStatus(res.data); })
            .catch(() => { if (!cancelled) setStatus(null); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [scanId]);

    const handleDownloadPdf = async () => {
        setError(null);
        // Open window before async call to avoid popup blocker
        const pdfWindow = window.open('', '_blank', 'noopener');
        if (pdfWindow) {
            pdfWindow.document.write('<html><body style="font-family:sans-serif;padding:40px;color:#666">Loading PDF...</body></html>');
        }
        try {
            const res = await ptkClient.get(`/api/v1/reports/${scanId}/export`, {
                params: { format: 'pdf' },
            });
            const url = res.data?.report_url ?? res.data?.url ?? null;
            if (url && pdfWindow) {
                pdfWindow.location.href = url;
            } else if (pdfWindow) {
                pdfWindow.close();
            }
        } catch {
            if (pdfWindow) pdfWindow.close();
            setError('Failed to download PDF report.');
        }
    };

    const handleGenerate = async () => {
        setGenerating(true);
        setError(null);
        // Open window before async call to avoid popup blocker
        const reportWindow = window.open('', '_blank', 'noopener');
        if (reportWindow) {
            reportWindow.document.write(
                '<html><body style="font-family:sans-serif;padding:40px;color:#666">Generating report...</body></html>'
            );
        }
        try {
            const res = await ptkClient.post(`/api/v1/scans/${scanId}/generate-report`);
            const url = res.data?.report_url ?? res.data?.url ?? null;
            if (url && reportWindow) {
                reportWindow.location.href = url;
            } else if (reportWindow) {
                reportWindow.close();
            }
            if (url) {
                setStatus({
                    has_report: true,
                    report_url: url,
                    report_generated_at: new Date().toISOString(),
                    findings_modified_after_report: false,
                });
            }
        } catch (err: any) {
            if (reportWindow) reportWindow.close();
            setError(err?.response?.data?.detail || err?.message || 'Failed to generate report');
        } finally {
            setGenerating(false);
        }
    };

    const btnBase: React.CSSProperties = {
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '8px 16px', fontSize: 13, fontWeight: 500,
        borderRadius: 'var(--radius-sm)', cursor: 'pointer',
        border: 'none', transition: 'all var(--transition-fast)',
        fontFamily: 'var(--font-sans)',
    };
    const accentBtn: React.CSSProperties = {
        ...btnBase,
        backgroundColor: 'var(--accent-primary)',
        color: 'var(--text-inverse)',
    };
    const mutedBtn: React.CSSProperties = {
        ...btnBase,
        backgroundColor: 'var(--bg-elevated)',
        color: 'var(--text-secondary)',
        border: '1px solid var(--border-default)',
        padding: '5px 12px',
        fontSize: 12,
    };

    if (loading) {
        return (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                <Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} />
                Report...
            </div>
        );
    }

    // ── State A: no report ────────────────────────────────────────────────────
    if (!status?.has_report) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <button
                    style={generating ? { ...accentBtn, opacity: 0.7, cursor: 'not-allowed' } : accentBtn}
                    disabled={generating}
                    onClick={handleGenerate}
                    onMouseEnter={e => { if (!generating) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; }}
                >
                    {generating
                        ? <><Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Generating...</>
                        : <><FileText size={13} /> Generate Report</>
                    }
                </button>
                {error && (
                    <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>{error}</span>
                )}
            </div>
        );
    }

    const isStale = status.findings_modified_after_report;

    // ── State B / C: report exists ────────────────────────────────────────────
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {/* View report link */}
                <a
                    href={status.report_url ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                        ...btnBase,
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent-primary-text)',
                        border: '1px solid var(--accent-border)',
                        textDecoration: 'none',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                >
                    <FileText size={13} />
                    View Report
                </a>

                {/* Download PDF button */}
                <button
                    style={mutedBtn}
                    onClick={handleDownloadPdf}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border-strong)'; el.style.color = 'var(--text-primary)'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border-default)'; el.style.color = 'var(--text-secondary)'; }}
                >
                    <Download size={12} />
                    Download PDF
                </button>

                {/* Regenerate button */}
                <button
                    style={generating
                        ? { ...mutedBtn, opacity: 0.7, cursor: 'not-allowed' }
                        : isStale
                            ? { ...btnBase, backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', padding: '5px 12px', fontSize: 12 }
                            : mutedBtn
                    }
                    disabled={generating}
                    onClick={handleGenerate}
                    onMouseEnter={e => {
                        if (generating) return;
                        const el = e.currentTarget as HTMLElement;
                        el.style.borderColor = 'var(--border-strong)';
                        el.style.color = 'var(--text-primary)';
                    }}
                    onMouseLeave={e => {
                        if (isStale) return;
                        const el = e.currentTarget as HTMLElement;
                        el.style.borderColor = 'var(--border-default)';
                        el.style.color = 'var(--text-secondary)';
                    }}
                >
                    {generating
                        ? <><Loader2 size={12} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Generating...</>
                        : <><RefreshCw size={12} /> {isStale ? 'Regenerate Report' : 'Regenerate'}</>
                    }
                </button>
            </div>

            {/* Status line */}
            {!isStale && status.report_generated_at && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    Generated {timeAgo(status.report_generated_at)}
                </span>
            )}
            {isStale && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--status-warning)', fontFamily: 'var(--font-sans)' }}>
                    <AlertTriangle size={11} />
                    Findings changed since last report
                </span>
            )}

            {error && (
                <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>{error}</span>
            )}
        </div>
    );
}
