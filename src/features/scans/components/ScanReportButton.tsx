'use client';

import { useState, useEffect, useRef } from 'react';
import { FileText, Loader2, Download, ChevronDown, Table } from 'lucide-react';
import { downloadReport } from '@/features/reports/services/reports.service';

interface ScanReportButtonProps {
    scanId:   string;
    compact?: boolean;
}

export function ScanReportButton({ scanId, compact = false }: ScanReportButtonProps) {
    const [downloading,  setDownloading]  = useState<string | null>(null); // format being downloaded
    const [error,        setError]        = useState<string | null>(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!dropdownOpen) return;
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
                setDropdownOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [dropdownOpen]);

    const handleDownload = async (format: 'html' | 'pdf' | 'csv') => {
        setDropdownOpen(false);
        setDownloading(format);
        setError(null);
        try {
            await downloadReport(scanId, format);
        } catch (err: unknown) {
            const e = err as { error?: { detail?: string }; message?: string };
            setError(e?.error?.detail ?? e?.message ?? `Failed to download ${format.toUpperCase()} report`);
        } finally {
            setDownloading(null);
        }
    };

    const h  = compact ? 32 : 34;
    const fs = compact ? 12 : 13;
    const px = compact ? 10 : 14;

    const busy = !!downloading;

    const formats: { key: 'html' | 'pdf' | 'csv'; label: string; icon: React.ReactNode }[] = [
        { key: 'html', label: 'Download HTML', icon: <FileText size={12} /> },
        { key: 'pdf',  label: 'Download PDF',  icon: <Download size={12} /> },
        { key: 'csv',  label: 'Download CSV',  icon: <Table    size={12} /> },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 0 : 4 }}>
            <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-flex' }}>

                {/* Main button */}
                <button
                    disabled={busy}
                    onClick={() => setDropdownOpen(o => !o)}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        height: h, padding: `0 ${px}px`,
                        fontSize: fs, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--accent-border)',
                        borderRight: 'none',
                        borderRadius: 'var(--radius-sm) 0 0 var(--radius-sm)',
                        cursor: busy ? 'not-allowed' : 'pointer',
                        opacity: busy ? 0.7 : 1,
                        transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={e => { if (!busy) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                >
                    {busy
                        ? <><Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} /> Downloading {downloading?.toUpperCase()}…</>
                        : <><FileText size={13} /> Download Report</>
                    }
                </button>

                {/* Chevron */}
                <button
                    onClick={e => { e.stopPropagation(); setDropdownOpen(o => !o); }}
                    disabled={busy}
                    style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        height: h, width: h,
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--accent-border)',
                        borderLeft: '1px solid var(--accent-border)',
                        borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                        cursor: busy ? 'not-allowed' : 'pointer',
                        transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={e => { if (!busy) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                >
                    <ChevronDown size={13} style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                </button>

                {/* Dropdown */}
                {dropdownOpen && (
                    <div style={{
                        position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 50,
                        backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)', boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                        minWidth: 180, overflow: 'hidden',
                    }}>
                        {formats.map((f, i) => (
                            <button
                                key={f.key}
                                onClick={() => handleDownload(f.key)}
                                disabled={busy}
                                style={{
                                    width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                                    padding: '9px 14px', fontSize: 12, fontFamily: 'var(--font-sans)',
                                    color: 'var(--text-secondary)', backgroundColor: 'transparent',
                                    border: 'none',
                                    borderBottom: i < formats.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                    cursor: busy ? 'not-allowed' : 'pointer',
                                    textAlign: 'left', opacity: busy ? 0.5 : 1,
                                }}
                                onMouseEnter={e => { if (!busy) { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--bg-elevated)'; el.style.color = 'var(--text-primary)'; }}}
                                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'transparent'; el.style.color = 'var(--text-secondary)'; }}
                            >
                                {downloading === f.key
                                    ? <Loader2 size={12} style={{ animation: 'sd-spin 0.7s linear infinite' }} />
                                    : f.icon
                                }
                                {f.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {error && (
                <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    {error}
                </span>
            )}
        </div>
    );
}
