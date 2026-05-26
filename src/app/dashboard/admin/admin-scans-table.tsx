'use client';
// src/app/dashboard/admin/admin-scans-table.tsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Search, RefreshCw, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { adminService, AdminScan } from '@/features/admin/services/admin.service';

const STATUS_STYLES: Record<string, { color: string; bg: string; border: string; dot: string }> = {
    completed:  { color: 'var(--status-success)',  bg: 'var(--status-success-bg)',  border: 'var(--success-border)',  dot: 'var(--status-success)' },
    running:    { color: 'var(--accent-primary)',   bg: 'var(--accent-subtle)',       border: 'var(--accent-border)',   dot: 'var(--accent-primary)' },
    queued:     { color: 'var(--text-muted)',       bg: 'var(--bg-elevated)',         border: 'var(--border-default)',  dot: 'var(--border-strong)' },
    failed:     { color: 'var(--danger)',           bg: 'var(--status-error-bg)',     border: 'var(--danger-border)',   dot: 'var(--danger)' },
    cancelled:  { color: 'var(--text-muted)',       bg: 'var(--bg-elevated)',         border: 'var(--border-default)',  dot: 'var(--text-muted)' },
};

function StatusBadge({ status }: { status: string }) {
    const s = STATUS_STYLES[status] ?? STATUS_STYLES.queued;
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 'var(--radius-pill)', fontSize: 11, fontWeight: 600, color: s.color, backgroundColor: s.bg, border: `1px solid ${s.border}` }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: s.dot, flexShrink: 0,
                ...(status === 'running' ? { animation: 'adm-pulse 1.5s ease-in-out infinite' } : {}) }} />
            {status}
        </span>
    );
}

function formatDur(secs: number | null): string {
    if (!secs) return '—';
    const m = Math.floor(secs / 60), s = Math.round(secs % 60);
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const PAGE_SIZE = 25;
const STATUSES = ['', 'running', 'queued', 'completed', 'failed', 'cancelled'];

export function AdminScansTable() {
    const [items, setItems]   = useState<AdminScan[]>([]);
    const [total, setTotal]   = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError]   = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage]     = useState(0);
    const debounceRef         = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const fetch = useCallback(async () => {
        setLoading(true); setError('');
        try {
            const res = await adminService.listScans({ skip: page * PAGE_SIZE, limit: PAGE_SIZE, search: search || undefined, status: status || undefined });
            setItems(res.items);
            setTotal(res.total);
        } catch { setError('Failed to load scans.'); }
        finally { setLoading(false); }
    }, [page, search, status]);

    useEffect(() => {
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => fetch(), 300);
    }, [fetch]);

    const totalPages = Math.ceil(total / PAGE_SIZE);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Toolbar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 0 }}>
                    <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                    <input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search by target…"
                        style={{ width: '100%', padding: '8px 10px 8px 32px', fontSize: 13, backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none', boxSizing: 'border-box' }}
                        onFocus={e => e.currentTarget.style.borderColor = 'var(--border-focus)'}
                        onBlur={e => e.currentTarget.style.borderColor = 'var(--border-default)'} />
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {STATUSES.map(s => (
                        <button key={s} onClick={() => { setStatus(s); setPage(0); }}
                            style={{ padding: '6px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', border: `1px solid ${status === s ? 'var(--accent-border)' : 'var(--border-default)'}`, backgroundColor: status === s ? 'var(--accent-subtle)' : 'var(--bg-elevated)', color: status === s ? 'var(--accent-primary)' : 'var(--text-muted)', transition: 'all 0.12s' }}>
                            {s || 'All'}
                        </button>
                    ))}
                </div>
                <button onClick={() => fetch()} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', transition: 'all 0.12s' }}>
                    <RefreshCw size={12} /> Refresh
                </button>
            </div>

            {/* Table */}
            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', overflow: 'hidden', backgroundColor: 'var(--bg-card)' }}>
                {/* Header */}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(160px,2fr) minmax(130px,1fr) 90px 70px 120px 120px 40px', gap: 8, padding: '10px 16px', backgroundColor: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                    {['Target', 'User ID', 'Status', 'Findings', 'Started', 'Duration', ''].map((h, i) => (
                        <span key={i} style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', textAlign: i >= 3 && i <= 5 ? 'center' : i === 6 ? 'right' : 'left' }}>{h}</span>
                    ))}
                </div>

                {loading ? (
                    <div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'adm-spin 0.7s linear infinite' }} />
                    </div>
                ) : error ? (
                    <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--danger)', fontSize: 13 }}>{error}</div>
                ) : items.length === 0 ? (
                    <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>No scans found</div>
                ) : items.map((scan, i) => (
                    <div key={scan.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(160px,2fr) minmax(130px,1fr) 90px 70px 120px 120px 40px', gap: 8, padding: '11px 16px', borderBottom: i < items.length - 1 ? '1px solid var(--border-subtle)' : 'none', alignItems: 'center', transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}>
                        <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', margin: 0 }}>{scan.target}</p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{scan.id}</p>
                        </div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', margin: 0 }}>{scan.user_id.slice(0, 16)}…</p>
                        <div><StatusBadge status={scan.status} /></div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: scan.findings_count > 0 ? 'var(--accent-primary)' : 'var(--text-muted)', textAlign: 'center', margin: 0 }}>{scan.findings_count}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', margin: 0 }}>{formatDate(scan.started_at)}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-mono)', margin: 0 }}>{formatDur(scan.duration_seconds)}</p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                            <Link href={`/dashboard/scans/${scan.id}`} target="_blank" style={{ display: 'flex', alignItems: 'center', padding: 5, borderRadius: 'var(--radius-sm)', color: 'var(--text-muted)', border: '1px solid transparent', transition: 'all 0.12s' }}
                                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--accent-primary)'; el.style.borderColor = 'var(--accent-border)'; el.style.backgroundColor = 'var(--accent-subtle)'; }}
                                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-muted)'; el.style.borderColor = 'transparent'; el.style.backgroundColor = 'transparent'; }}>
                                <ExternalLink size={13} />
                            </Link>
                        </div>
                    </div>
                ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 4px' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
                    </span>
                    <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                            style={{ padding: '6px 10px', fontSize: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <ChevronLeft size={13} /> Prev
                        </button>
                        <span style={{ padding: '6px 12px', fontSize: 12, color: 'var(--text-secondary)' }}>{page + 1} / {totalPages}</span>
                        <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                            style={{ padding: '6px 10px', fontSize: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: 4 }}>
                            Next <ChevronRight size={13} />
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes adm-spin  { to { transform: rotate(360deg); } }
                @keyframes adm-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
            `}</style>
        </div>
    );
}
