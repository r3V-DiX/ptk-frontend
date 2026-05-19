'use client';

import { useState, useEffect, useRef } from 'react';
import { FileText, RefreshCw, AlertTriangle, Loader2, Download, ChevronDown, ExternalLink } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';

interface ReportStatus {
    has_report:                     boolean;
    report_url:                     string | null;
    report_generated_at:            string | null;
    findings_modified_after_report: boolean;
}

function timeAgo(isoString: string): string {
    const diff = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
    if (diff < 60)    return `${diff}s ago`;
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
}

function triggerDownload(url: string, filename: string) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

interface ScanReportButtonProps {
    scanId:   string;
    compact?: boolean;
}

export function ScanReportButton({ scanId, compact = false }: ScanReportButtonProps) {
    const [status,       setStatus]       = useState<ReportStatus | null>(null);
    const [loading,      setLoading]      = useState(true);
    const [generating,   setGenerating]   = useState(false);
    const [downloading,  setDownloading]  = useState(false);
    const [error,        setError]        = useState<string | null>(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        ptkClient.get(`/api/v1/scans/${scanId}/report-status`)
            .then(res => { if (!cancelled) setStatus(res.data?.data ?? res.data); })
            .catch(() => { if (!cancelled) setStatus(null); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [scanId]);

    useEffect(() => {
        if (!dropdownOpen) return;
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [dropdownOpen]);

    const handleGenerate = async () => {
        setGenerating(true);
        setError(null);
        try {
            const res = await ptkClient.post(`/api/v1/scans/${scanId}/generate-report`);
            const data = res.data?.data ?? res.data;
            const url  = data?.report_url ?? data?.url ?? null;
            setStatus({
                has_report:                     !!url,
                report_url:                     url,
                report_generated_at:            new Date().toISOString(),
                findings_modified_after_report: false,
            });
        } catch (err: any) {
            setError(err?.response?.data?.detail || err?.message || 'Failed to generate report');
        } finally {
            setGenerating(false);
        }
    };

    const handleViewReport = () => {
        if (status?.report_url) {
            window.open(status.report_url, '_blank', 'noopener,noreferrer');
        }
    };

    const handleRegenerate = async () => {
        setDropdownOpen(false);
        setGenerating(true);
        setError(null);
        try {
            const res = await ptkClient.post(`/api/v1/scans/${scanId}/generate-report`);
            const data = res.data?.data ?? res.data;
            const url  = data?.report_url ?? data?.url ?? null;
            setStatus({
                has_report:                     !!url,
                report_url:                     url,
                report_generated_at:            new Date().toISOString(),
                findings_modified_after_report: false,
            });
        } catch (err: any) {
            setError(err?.response?.data?.detail || err?.message || 'Failed to regenerate report');
        } finally {
            setGenerating(false);
        }
    };

    const handleDownloadHtml = () => {
        setDropdownOpen(false);
        if (status?.report_url) {
            triggerDownload(status.report_url, `${scanId}_report.html`);
        }
    };

    const handleDownloadPdf = async () => {
        setDropdownOpen(false);
        setDownloading(true);
        setError(null);
        try {
            const res = await ptkClient.get(`/api/v1/reports/${scanId}/export`, {
                params: { format: 'pdf' },
            });
            const data = res.data?.data ?? res.data;
            const url  = typeof data === 'string' ? data : data?.report_url ?? data?.url ?? null;
            if (url) {
                triggerDownload(url, `${scanId}_report.pdf`);
            } else {
                setError('PDF export failed — no URL returned');
            }
        } catch (err: any) {
            setError(err?.response?.data?.detail || err?.message || 'PDF export failed');
        } finally {
            setDownloading(false);
        }
    };

    const h  = compact ? 32 : 34;
    const fs = compact ? 12 : 13;
    const px = compact ? 10 : 14;

    if (loading) return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: h, padding: `0 ${px}px`, fontSize: fs, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            <Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} />
            Report...
        </div>
    );

    const isStale = status?.findings_modified_after_report ?? false;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 0 : 4 }}>
            <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-flex' }}>

                {/* ── No report yet: single Generate button ── */}
                {!status?.has_report && (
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
                )}

                {/* ── Report exists: View + dropdown ── */}
                {status?.has_report && (
                    <>
                        {/* Left: View Report button */}
                        <button
                            onClick={handleViewReport}
                            disabled={!status.report_url || generating || downloading}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                height: h, padding: `0 ${px}px`,
                                fontSize: fs, fontWeight: 500, fontFamily: 'var(--font-sans)',
                                backgroundColor: isStale ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                color: isStale ? 'var(--text-inverse)' : 'var(--accent-primary)',
                                border: `1px solid ${isStale ? 'var(--accent-primary)' : 'var(--accent-border)'}`,
                                borderRight: 'none',
                                borderRadius: 'var(--radius-sm) 0 0 var(--radius-sm)',
                                cursor: 'pointer', transition: 'all var(--transition-fast)',
                            }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = isStale ? 'var(--accent-primary-hover)' : 'var(--accent-subtle)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = isStale ? 'var(--accent-primary)' : 'var(--bg-elevated)'; }}
                        >
                            {generating
                                ? <><Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Generating...</>
                                : <><ExternalLink size={13} /> View Report</>
                            }
                        </button>

                        {/* Right: chevron for dropdown */}
                        <button
                            onClick={e => { e.stopPropagation(); setDropdownOpen(o => !o); }}
                            disabled={generating || downloading}
                            style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                height: h, width: h,
                                backgroundColor: isStale ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                color: isStale ? 'var(--text-inverse)' : 'var(--accent-primary)',
                                border: `1px solid ${isStale ? 'var(--accent-primary)' : 'var(--accent-border)'}`,
                                borderLeft: `1px solid ${isStale ? 'rgba(255,255,255,0.25)' : 'var(--accent-border)'}`,
                                borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                                cursor: 'pointer', transition: 'all var(--transition-fast)',
                            }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = isStale ? 'var(--accent-primary-hover)' : 'var(--accent-subtle)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = isStale ? 'var(--accent-primary)' : 'var(--bg-elevated)'; }}
                        >
                            <ChevronDown size={13} style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                        </button>

                        {/* Dropdown menu */}
                        {dropdownOpen && (
                            <div style={{
                                position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 50,
                                backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-sm)', boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                                minWidth: 180, overflow: 'hidden',
                            }}>
                                <button
                                    onClick={handleDownloadHtml}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', fontSize: 12, fontFamily: 'var(--font-sans)', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: 'none', borderBottom: '1px solid var(--border-subtle)', cursor: 'pointer', textAlign: 'left' }}
                                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--bg-elevated)'; el.style.color = 'var(--text-primary)'; }}
                                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'transparent'; el.style.color = 'var(--text-secondary)'; }}
                                >
                                    <Download size={12} /> Download HTML
                                </button>
                                <button
                                    onClick={handleDownloadPdf}
                                    disabled={downloading}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', fontSize: 12, fontFamily: 'var(--font-sans)', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: 'none', borderBottom: '1px solid var(--border-subtle)', cursor: downloading ? 'not-allowed' : 'pointer', textAlign: 'left', opacity: downloading ? 0.6 : 1 }}
                                    onMouseEnter={e => { if (!downloading) { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--bg-elevated)'; el.style.color = 'var(--text-primary)'; } }}
                                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'transparent'; el.style.color = 'var(--text-secondary)'; }}
                                >
                                    {downloading
                                        ? <><Loader2 size={12} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Downloading...</>
                                        : <><Download size={12} /> Download PDF</>
                                    }
                                </button>
                                <button
                                    onClick={handleRegenerate}
                                    disabled={generating}
                                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '9px 14px', fontSize: 12, fontFamily: 'var(--font-sans)', color: isStale ? 'var(--status-warning)' : 'var(--text-secondary)', backgroundColor: 'transparent', border: 'none', cursor: generating ? 'not-allowed' : 'pointer', textAlign: 'left', opacity: generating ? 0.6 : 1 }}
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
                    </>
                )}
            </div>

            {/* Status lines — hidden in compact mode */}
            {!compact && status?.has_report && !isStale && status.report_generated_at && (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    Generated {timeAgo(status.report_generated_at)}
                </span>
            )}
            {!compact && isStale && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--status-warning)', fontFamily: 'var(--font-sans)' }}>
                    <AlertTriangle size={11} /> Findings changed — regenerate recommended
                </span>
            )}
            {error && (
                <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    {error}
                </span>
            )}
        </div>
    );
}