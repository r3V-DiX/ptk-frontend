'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, ChevronLeft, ChevronRight, ShieldCheck, AlertTriangle, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';

interface PrivacyReq {
    id: string; user_id: string; email: string;
    request_type: string; status: string;
    notes: string | null; created_at: string; completed_at: string | null;
}
interface ConsentStats {
    total_consents: number; active_consents: number;
    withdrawals: number; pending_requests: number; total_requests: number;
}

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
    pending:    { label: 'Pending',    color: 'var(--status-warning)',  bg: 'rgba(217,119,6,0.10)',   dot: '#d97706' },
    processing: { label: 'Processing', color: 'var(--accent-primary)',  bg: 'var(--accent-subtle)',    dot: 'var(--accent-primary)' },
    completed:  { label: 'Completed',  color: 'var(--status-success)',  bg: 'rgba(22,163,74,0.10)',    dot: '#16a34a' },
    rejected:   { label: 'Rejected',   color: 'var(--danger)',          bg: 'var(--status-error-bg)',  dot: 'var(--danger)' },
};

const TYPE_CFG: Record<string, { label: string; color: string }> = {
    access:        { label: 'Access',       color: 'var(--accent-primary)' },
    delete:        { label: 'Delete',       color: 'var(--danger)' },
    export:        { label: 'Export',       color: '#7c3aed' },
    rectification: { label: 'Rectify',      color: 'var(--status-warning)' },
    restriction:   { label: 'Restriction',  color: 'var(--text-secondary)' },
    withdraw:      { label: 'Withdraw',     color: 'var(--text-muted)' },
};

const STATUSES = ['', 'pending', 'processing', 'completed', 'rejected'] as const;
const PR_PAGE  = 20;

export function AdminPrivacyTab() {
    const [reqs,    setReqs]    = useState<PrivacyReq[]>([]);
    const [stats,   setStats]   = useState<ConsentStats | null>(null);
    const [total,   setTotal]   = useState(0);
    const [page,    setPage]    = useState(0);
    const [loading, setLoading] = useState(true);
    const [status,  setStatus]  = useState('');
    const [updating, setUpdating] = useState<string | null>(null);
    const [noteModal, setNoteModal] = useState<{ id: string; newStatus: string } | null>(null);
    const [note, setNote]       = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { skip: page * PR_PAGE, limit: PR_PAGE };
            if (status) params.status = status;
            const [reqRes, statRes] = await Promise.all([
                ptkClient.get('/api/v1/admin/privacy/requests', { params }),
                ptkClient.get('/api/v1/admin/privacy/consent/stats'),
            ]);
            const d = reqRes.data as any;
            // ptkClient interceptor: paginated → {items, total, ...}; plain array → array
            setReqs(Array.isArray(d) ? d : d?.items ?? []);
            setTotal(d?.total ?? 0);
            setStats(statRes.data as ConsentStats);
        } catch { /* keep empty */ }
        finally { setLoading(false); }
    }, [page, status]);

    useEffect(() => { load(); }, [load]);

    const resolve = async (id: string, newStatus: string, adminNote = '') => {
        setUpdating(id);
        try {
            const body: Record<string, string> = { status: newStatus };
            if (adminNote) body.admin_notes = adminNote;
            await ptkClient.patch(`/api/v1/admin/privacy/requests/${id}`, body);
            await load();
        } finally { setUpdating(null); }
    };

    const openNote = (id: string, newStatus: string) => { setNoteModal({ id, newStatus }); setNote(''); };

    const totalPages = Math.ceil(total / PR_PAGE);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Stats row */}
            {stats && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px,1fr))', gap: 10 }}>
                    {[
                        { label: 'Active Consents',   value: stats.active_consents,  icon: ShieldCheck,    color: 'var(--status-success)' },
                        { label: 'Withdrawals',        value: stats.withdrawals,      icon: XCircle,        color: 'var(--danger)' },
                        { label: 'Pending Requests',   value: stats.pending_requests, icon: Clock,          color: stats.pending_requests > 0 ? 'var(--status-warning)' : 'var(--text-muted)' },
                        { label: 'Total Requests',     value: stats.total_requests,   icon: CheckCircle2,   color: 'var(--text-secondary)' },
                        { label: 'Total Consent Logs', value: stats.total_consents,   icon: AlertTriangle,  color: 'var(--text-muted)' },
                    ].map(s => {
                        const Icon = s.icon;
                        return (
                            <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                                <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Icon size={14} color={s.color} />
                                </div>
                                <div>
                                    <div style={{ fontSize: 18, fontWeight: 700, color: s.color, lineHeight: 1 }}>{s.value}</div>
                                    <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2, whiteSpace: 'nowrap' }}>{s.label}</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Filter bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', padding: '10px 12px', backgroundColor: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginRight: 4 }}>Filter</span>
                {STATUSES.map(s => {
                    const cfg = STATUS_CFG[s];
                    const active = status === s;
                    return (
                        <button key={s} onClick={() => { setStatus(s); setPage(0); }}
                            style={{ padding: '4px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-pill)', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
                                border: active ? `1px solid ${cfg?.dot ?? 'var(--accent-border)'}` : '1px solid var(--border-default)',
                                backgroundColor: active ? (cfg?.bg ?? 'var(--accent-subtle)') : 'var(--bg-card)',
                                color: active ? (cfg?.color ?? 'var(--accent-primary)') : 'var(--text-muted)',
                            }}>
                            {s ? cfg?.label : 'All'}
                        </button>
                    );
                })}
                <button onClick={load} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px', fontSize: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    <RefreshCw size={11} /> Refresh
                </button>
            </div>

            {/* Table */}
            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', overflow: 'hidden', backgroundColor: 'var(--bg-card)' }}>
                {/* Header */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 100px 80px 110px 130px', gap: 8, padding: '9px 16px', backgroundColor: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                    {['User / Email', 'Type', 'Status', 'Notes', 'Submitted', 'Actions'].map(h => (
                        <span key={h} style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>{h}</span>
                    ))}
                </div>

                {loading ? (
                    <div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'adm-spin 0.7s linear infinite' }} />
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loading requests…</span>
                    </div>
                ) : reqs.length === 0 ? (
                    <div style={{ padding: '48px 16px', textAlign: 'center' }}>
                        <ShieldCheck size={28} style={{ color: 'var(--text-muted)', opacity: 0.3, display: 'block', margin: '0 auto 10px' }} />
                        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>No privacy requests found</p>
                        <p style={{ fontSize: 11, color: 'var(--text-disabled)', margin: '4px 0 0' }}>
                            {status ? `No ${STATUS_CFG[status]?.label.toLowerCase()} requests` : 'All clear — no requests pending'}
                        </p>
                    </div>
                ) : reqs.map((r, i) => {
                    const sCfg  = STATUS_CFG[r.status]    ?? { label: r.status,       color: 'var(--text-muted)', dot: 'var(--text-muted)', bg: 'transparent' };
                    const tCfg  = TYPE_CFG[r.request_type] ?? { label: r.request_type, color: 'var(--text-muted)' };
                    const isBusy = updating === r.id;
                    return (
                        <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '1fr 110px 100px 80px 110px 130px', gap: 8, padding: '11px 16px', borderBottom: i < reqs.length - 1 ? '1px solid var(--border-subtle)' : 'none', alignItems: 'center', transition: 'background 0.1s' }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                            <div style={{ minWidth: 0 }}>
                                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.email}</p>
                                <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '1px 0 0', fontFamily: 'var(--font-mono)', letterSpacing: '-0.01em' }}>{r.user_id.slice(0, 14)}…</p>
                            </div>
                            {/* Type badge */}
                            <span style={{ display: 'inline-flex', alignItems: 'center', height: 22, padding: '0 8px', borderRadius: 'var(--radius-pill)', fontSize: 11, fontWeight: 600, backgroundColor: `color-mix(in srgb, ${tCfg.color} 10%, transparent)`, color: tCfg.color, border: `1px solid color-mix(in srgb, ${tCfg.color} 22%, transparent)`, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                                {tCfg.label}
                            </span>
                            {/* Status badge */}
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 22, padding: '0 8px', borderRadius: 'var(--radius-pill)', fontSize: 11, fontWeight: 600, backgroundColor: sCfg.bg, color: sCfg.color, border: `1px solid color-mix(in srgb, ${sCfg.dot} 22%, transparent)`, whiteSpace: 'nowrap' }}>
                                <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: sCfg.dot, flexShrink: 0 }} />
                                {sCfg.label}
                            </span>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {r.notes || '—'}
                            </p>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)' }}>
                                {new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                            </p>
                            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                {r.status === 'pending' && (
                                    <>
                                        <button onClick={() => openNote(r.id, 'completed')} disabled={isBusy}
                                            style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '4px 10px', fontSize: 11, fontWeight: 600, borderRadius: 'var(--radius-md)', border: '1px solid rgba(22,163,74,0.3)', backgroundColor: 'rgba(22,163,74,0.08)', color: '#16a34a', cursor: isBusy ? 'not-allowed' : 'pointer', opacity: isBusy ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}>
                                            <CheckCircle2 size={11} /> Approve
                                        </button>
                                        <button onClick={() => resolve(r.id, 'rejected')} disabled={isBusy}
                                            style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '4px 8px', fontSize: 11, fontWeight: 600, borderRadius: 'var(--radius-md)', border: '1px solid rgba(220,38,38,0.3)', backgroundColor: 'rgba(220,38,38,0.08)', color: '#dc2626', cursor: isBusy ? 'not-allowed' : 'pointer', opacity: isBusy ? 0.5 : 1, fontFamily: 'var(--font-sans)' }}>
                                            <XCircle size={11} />
                                        </button>
                                    </>
                                )}
                                {r.status !== 'pending' && (
                                    <span style={{ fontSize: 11, color: 'var(--text-disabled)', fontFamily: 'var(--font-mono)' }}>
                                        {r.completed_at ? new Date(r.completed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                                    </span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '2px 0' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {page * PR_PAGE + 1}–{Math.min((page + 1) * PR_PAGE, total)} of {total}
                    </span>
                    <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                            style={{ padding: '5px 10px', fontSize: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: page === 0 ? 'not-allowed' : 'pointer', opacity: page === 0 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'var(--font-sans)' }}>
                            <ChevronLeft size={13} /> Prev
                        </button>
                        <span style={{ padding: '5px 12px', fontSize: 12, color: 'var(--text-secondary)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                            {page + 1} / {totalPages}
                        </span>
                        <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                            style={{ padding: '5px 10px', fontSize: 12, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', opacity: page >= totalPages - 1 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'var(--font-sans)' }}>
                            Next <ChevronRight size={13} />
                        </button>
                    </div>
                </div>
            )}

            {/* Note modal for approve */}
            {noteModal && (
                <div style={{ position: 'fixed', inset: 0, zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }}
                    onClick={() => setNoteModal(null)}>
                    <div style={{ width: '100%', maxWidth: 380, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-xl)' }}
                        onClick={e => e.stopPropagation()}>
                        <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-default)' }}>
                            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Approve Request</p>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '3px 0 0' }}>Add an optional admin note before approving</p>
                        </div>
                        <div style={{ padding: '14px 18px' }}>
                            <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Admin note (optional)…"
                                rows={3} style={{ width: '100%', padding: '8px 10px', fontSize: 12, backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', resize: 'vertical', outline: 'none', boxSizing: 'border-box', fontFamily: 'var(--font-sans)', lineHeight: 1.5 }}
                                onFocus={e => e.currentTarget.style.borderColor = 'var(--border-focus)'}
                                onBlur={e => e.currentTarget.style.borderColor = 'var(--border-default)'} />
                        </div>
                        <div style={{ padding: '10px 18px', borderTop: '1px solid var(--border-default)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                            <button onClick={() => setNoteModal(null)} style={{ padding: '6px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)' }}>Cancel</button>
                            <button onClick={() => { resolve(noteModal.id, noteModal.newStatus, note); setNoteModal(null); }}
                                style={{ padding: '6px 16px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-md)', cursor: 'pointer', color: '#fff', backgroundColor: '#16a34a', border: 'none', fontFamily: 'var(--font-sans)' }}>
                                Approve
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
