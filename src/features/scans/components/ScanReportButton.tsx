'use client';
// src/features/scans/components/ScanReportButton.tsx

import React, { useState, useEffect, useRef } from 'react';
import { FileText, RefreshCw, AlertTriangle, Loader2, Download, ChevronDown } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';

interface ReportStatus {
    has_report:                    boolean;
    report_url:                    string | null;
    report_generated_at:           string | null;
    findings_modified_after_report: boolean;
}

function timeAgo(isoString: string): string {
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 60)    return `${diff}s ago`;
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

interface ScanReportButtonProps {
    scanId:   string;
    compact?: boolean;
}

export function ScanReportButton({ scanId, compact = false }: ScanReportButtonProps) {
    const [status,       setStatus]       = useState<ReportStatus | null>(null);
    const [loading,      setLoading]      = useState(true);
    const [generating,   setGenerating]   = useState(false);
    const [error,        setError]        = useState<string | null>(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        ptkClient.get(`/api/v1/scans/${scanId}/report-status`)
            .then(res => { if (!cancelled) setStatus(res.data); })
            .catch(() => { if (!cancelled) setStatus(null); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [scanId]);

    useEffect(() => {
        if (!dropdownOpen) return;
        const handler = () => setDropdownOpen(false);
        document.addEventListener('click', handler);
        return () => document.removeEventListener('click', handler);
    }, [dropdownOpen]);

    const handleGenerate = async () => {
        setGenerating(true);
        setError(null);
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

    const handleRegenerate = async () => {
        setDropdownOpen(false);
        setGenerating(true);
        setError(null);
        const reportWindow = window.open('', '_blank', 'noopener');
        if (reportWindow) {
            reportWindow.document.write(
                '<html><body style="font-family:sans-serif;padding:40px;color:#555">Regenerating report...</body></html>'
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
            setError(err?.response?.data?.detail || err?.message || 'Failed to regenerate report');
        } finally {
            setGenerating(false);
        }
    };

    const handleDownloadPdf = async () => {
        setDropdownOpen(false);
        setGenerating(true);
        try {
            const res = await ptkClient.get(`/api/v1/reports/${scanId}/export`, {
                params: { format: 'pdf' },
            });
            const url = typeof res.data === 'string'
                ? res.data
                : res.data?.url ?? res.data?.report_url ?? null;
            if (url) {
                const a = document.createElement('a');
                a.href = url;
                a.download = `${scanId}_report.pdf`;
                a.target = '_blank';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            }
        } catch {
            setError('PDF download failed');
        } finally {
            setGenerating(false);
        }
    };

    const h = compact ? 32 : 34;
    const fs = compact ? 12 : 13;
    const px = compact ? 10 : 14;

    if (loading) {
        return (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: h, padding: `0 ${px}px`, fontSize: fs, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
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
                    disabled={generating}
                    onClick={handleGenerate}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        height: h, padding: `0 ${px + 2}px`,
                        fontSize: fs, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
                        border: 'none', borderRadius: 'var(--radius-sm)',
                        cursor: generating ? 'not-allowed' : 'pointer',
                        opacity: generating ? 0.7 : 1, transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={e => { if (!generating) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'; }}
                >
                    {generating
                        ? <><Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Generating...</>
                        : <><FileText size={13} /> Generate Report</>
                    }
                </button>
                {!compact && error && (
                    <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>{error}</span>
                )}
            </div>
        );
    }

    // ── State B / C: report exists ────────────────────────────────────────────
    const isStale = status.findings_modified_after_report;
    const splitBg    = isStale ? 'var(--accent-primary)' : 'var(--bg-elevated)';
    const splitColor = isStale ? 'var(--text-inverse)'   : 'var(--accent-primary-text)';
    const splitBorder = isStale ? 'var(--accent-primary)' : 'var(--accent-border)';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 0 : 6 }}>
            <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-flex' }}>

                {/* Left: View Report */}
                <a
                    href={status.report_url ?? '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        height: h, padding: `0 ${px}px`,
                        fontSize: fs, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        backgroundColor: splitBg, color: splitColor,
                        border: `1px solid ${splitBorder}`, borderRight: 'none',
                        borderRadius: 'var(--radius-sm) 0 0 var(--radius-sm)',
                        cursor: 'pointer', transition: 'all var(--transition-fast)',
                        textDecoration: 'none',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = isStale ? 'var(--accent-primary-hover)' : 'var(--accent-subtle)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = splitBg; }}
                >
                    <FileText size={13} />
                    View Report
                </a>

                {/* Right: Chevron toggle */}
                <button
                    onClick={e => { e.stopPropagation(); setDropdownOpen(o => !o); }}
                    style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        height: h, width: h,
                        backgroundColor: splitBg, color: splitColor,
                        border: `1px solid ${splitBorder}`,
                        borderLeft: `1px solid ${isStale ? 'rgba(255,255,255,0.25)' : 'var(--accent-border)'}`,
                        borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                        cursor: 'pointer', transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = isStale ? 'var(--accent-primary-hover)' : 'var(--accent-subtle)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = splitBg; }}
                >
                    <ChevronDown size={13} style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                </button>

                {/* Dropdown menu */}
                {dropdownOpen && (
                    <div style={{
                        position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 50,
                        backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)', boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                        minWidth: 164, overflow: 'hidden',
                    }}>
                        <button
                            onClick={handleDownloadPdf}
                            disabled={generating}
                            style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                                padding: '9px 14px', fontSize: 12, fontFamily: 'var(--font-sans)',
                                color: 'var(--text-secondary)', backgroundColor: 'transparent',
                                border: 'none', borderBottom: '1px solid var(--border-subtle)',
                                cursor: generating ? 'not-allowed' : 'pointer',
                            }}
                            onMouseEnter={e => { if (!generating) { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--bg-elevated)'; el.style.color = 'var(--text-primary)'; } }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'transparent'; el.style.color = 'var(--text-secondary)'; }}
                        >
                            <Download size={12} /> Download PDF
                        </button>
                        <button
                            onClick={handleRegenerate}
                            disabled={generating}
                            style={{
                                width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                                padding: '9px 14px', fontSize: 12, fontFamily: 'var(--font-sans)',
                                color: isStale ? 'var(--status-warning)' : 'var(--text-secondary)',
                                backgroundColor: 'transparent', border: 'none',
                                cursor: generating ? 'not-allowed' : 'pointer',
                                opacity: generating ? 0.6 : 1,
                            }}
                            onMouseEnter={e => { if (!generating) { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--bg-elevated)'; el.style.color = 'var(--text-primary)'; } }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'transparent'; el.style.color = isStale ? 'var(--status-warning)' : 'var(--text-secondary)'; }}
                        >
                            {generating
                                ? <><Loader2 size={12} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Regenerating...</>
                                : <><RefreshCw size={12} /> {isStale ? 'Regenerate ⚠' : 'Regenerate'}</>
                            }
                        </button>
                    </div>
                )}
            </div>

            {/* Status / warning lines — hidden in compact mode */}
            {!compact && !isStale && status.report_generated_at && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    Generated {timeAgo(status.report_generated_at)}
                </span>
            )}
            {!compact && isStale && (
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
