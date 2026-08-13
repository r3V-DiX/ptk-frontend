'use client';
// src/features/targets/components/FindingsTab.tsx

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import FindingDetailModal from '@/components/findings/FindingDetailModal';
import ToolPill from '@/components/ui/ToolPill';
import type { Finding } from '@/features/findings/services/findings.service';
import { timeAgo } from '@/lib/utils/time';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function SeverityBadge({ severity }: { severity: string }) {
    const cfg: Record<string, { color: string; bg: string; border: string }> = {
        critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
        high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
        medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
        low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
        info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)'     },
    };
    const c = cfg[severity] ?? { color: 'var(--text-muted)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' };
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '2px 7px', fontSize: 10, fontWeight: 700,
            letterSpacing: '0.06em', textTransform: 'uppercase',
            color: c.color, backgroundColor: c.bg,
            border: `1px solid ${c.border}`, borderRadius: 'var(--radius-sm)',
            fontFamily: 'var(--font-sans)',
        }}>
            {severity}
        </span>
    );
}

const PAGE_SIZE = 25;

export interface FindingsTabProps {
    targetId: string;
}

export function FindingsTab({ targetId }: FindingsTabProps) {
    const [findings,  setFindings]  = useState<Finding[]>([]);
    const [loading,   setLoading]   = useState(true);
    const [error,     setError]     = useState(false);
    const [total,     setTotal]     = useState(0);
    const [page,      setPage]      = useState(0);
    const [severityF, setSeverityF] = useState('');
    const [statusF,   setStatusF]   = useState('open');
    const [search,    setSearch]    = useState('');
    const [selected,  setSelected]  = useState<Finding | null>(null);

    const reqIdRef = useRef(0);

    const fetchFindings = useCallback(async (pg = 0, sev = severityF, stat = statusF, q = search) => {
        const reqId = ++reqIdRef.current;
        setLoading(true);
        setError(false);
        try {
            const params: Record<string, string | number> = { limit: PAGE_SIZE, offset: pg * PAGE_SIZE };
            if (sev)  params.severity = sev;
            if (stat) params.status   = stat;
            if (q)    params.search   = q;
            const res = await ptkClient.get(`/api/v2/targets/${targetId}/findings`, { params });
            if (reqId !== reqIdRef.current) return;
            setFindings(res.data?.items ?? res.data?.findings ?? []);
            setTotal(res.data?.total ?? 0);
            setPage(pg);
        } catch {
            if (reqId === reqIdRef.current) setError(true);
        } finally {
            if (reqId === reqIdRef.current) setLoading(false);
        }
    }, [targetId, severityF, statusF, search]);

    useEffect(() => { fetchFindings(0); }, [targetId]);

    const handleStatusChange = async (id: string, status: Finding['status']) => {
        try {
            await ptkClient.patch(`/api/v2/findings/${id}`, { status });
            setFindings(prev => prev.map(f => f.id === id ? { ...f, status } : f));
            if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : null);
            return { success: true };
        } catch (e: any) {
            return { success: false, error: e?.message ?? 'Failed' };
        }
    };

    const totalPages = Math.ceil(total / PAGE_SIZE);

    const sevBtnStyle = (active: boolean, sev: string): React.CSSProperties => ({
        padding: '4px 10px', fontSize: 11, fontWeight: 500, borderRadius: 'var(--radius-sm)',
        cursor: 'pointer', transition: 'all 0.15s', minHeight: 28, fontFamily: 'var(--font-sans)',
        color: active ? (sev ? `var(--sev-${sev}-text)` : 'var(--accent-primary)') : 'var(--text-muted)',
        backgroundColor: active ? (sev ? `var(--sev-${sev}-bg)` : 'var(--accent-primary-muted)') : 'var(--bg-elevated)',
        border: `1px solid ${active ? (sev ? `var(--sev-${sev}-border)` : 'var(--accent-primary)') : 'var(--border-default)'}`,
    });

    const statusBtnStyle = (active: boolean): React.CSSProperties => ({
        padding: '4px 10px', fontSize: 11, fontWeight: 500, borderRadius: 'var(--radius-sm)',
        cursor: 'pointer', transition: 'all 0.15s', minHeight: 28, fontFamily: 'var(--font-sans)',
        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
        backgroundColor: active ? 'var(--bg-elevated)' : 'transparent',
        border: `1px solid ${active ? 'var(--border-strong)' : 'var(--border-default)'}`,
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Filters */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                    {['', 'critical', 'high', 'medium', 'low', 'info'].map(s => (
                        <button key={s}
                            onClick={() => { setSeverityF(s); fetchFindings(0, s, statusF, search); }}
                            style={sevBtnStyle(severityF === s, s)}>
                            {s || 'All'}
                        </button>
                    ))}
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {['open', 'fixed', 'accepted_risk', 'false_positive', ''].map(s => (
                        <button key={s}
                            onClick={() => { setStatusF(s); fetchFindings(0, severityF, s, search); }}
                            style={statusBtnStyle(statusF === s)}>
                            {s || 'All'}
                        </button>
                    ))}
                </div>
                <input type="text" value={search}
                    onChange={e => setSearch(e.target.value)}
                    onKeyDown={e => {
                        if (e.key === 'Enter') fetchFindings(0, severityF, statusF, e.currentTarget.value);
                        if (e.key === 'Escape') { setSearch(''); fetchFindings(0, severityF, statusF, ''); }
                    }}
                    placeholder="Search findings…"
                    style={{ padding: '5px 10px', fontSize: 12, borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', outline: 'none', minWidth: 0, flex: '1 1 140px', fontFamily: 'var(--font-sans)' }}
                    onFocus={e => (e.target.style.borderColor = 'var(--accent-primary)')}
                    onBlur={e  => (e.target.style.borderColor = 'var(--border-default)')}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                    {statusF && statusF !== '' && (
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '2px 6px', fontFamily: 'var(--font-sans)' }}>
                            filtered: {statusF}
                        </span>
                    )}
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {total} finding{total !== 1 ? 's' : ''}
                    </span>
                </div>
            </div>

            <div style={card({ overflow: 'auto' })}>
                {loading ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>Loading findings…</div>
                ) : error ? (
                    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--status-warning)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>Failed to load findings — check connection</div>
                ) : findings.length === 0 ? (
                    <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>No findings match these filters</div>
                ) : (
                    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                    <table style={{ width: '100%', minWidth: 520, fontSize: 12, borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                                {['SEV', 'TITLE', 'TOOL', 'STATUS', 'DATE'].map(h => (
                                    <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 9, fontWeight: 600, letterSpacing: '0.08em', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {findings.map((f, i) => (
                                <tr key={f.id} onClick={() => setSelected(f)}
                                    style={{ borderBottom: i < findings.length - 1 ? '1px solid var(--border-subtle)' : 'none', cursor: 'pointer', transition: 'background 0.1s' }}
                                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                                    <td style={{ padding: '10px 14px' }}><SeverityBadge severity={f.severity} /></td>
                                    <td style={{ padding: '10px 14px', maxWidth: 320 }}>
                                        <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'var(--font-sans)' }}>{f.title}</div>
                                        {f.description && <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'var(--font-sans)' }}>{f.description}</div>}
                                    </td>
                                    <td style={{ padding: '10px 14px' }}><ToolPill name={f.tool} /></td>
                                    <td style={{ padding: '10px 14px' }}>
                                        <span style={{ fontSize: 10, fontFamily: 'var(--font-sans)', color: f.status === 'open' ? 'var(--sev-medium-text)' : f.status === 'fixed' ? 'var(--status-success)' : 'var(--text-muted)' }}>{f.status}</span>
                                    </td>
                                    <td style={{ padding: '10px 14px', color: 'var(--text-faint)', fontSize: 11, whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>{timeAgo(f.created_at)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    </div>
                )}
            </div>

            {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <button disabled={page === 0} onClick={() => fetchFindings(page - 1)}
                        style={{ padding: '5px 12px', fontSize: 11, borderRadius: 'var(--radius-sm)', cursor: page === 0 ? 'not-allowed' : 'pointer', color: page === 0 ? 'var(--text-faint)' : 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', minHeight: 32, fontFamily: 'var(--font-sans)' }}>
                        Prev
                    </button>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{page + 1} / {totalPages}</span>
                    <button disabled={page >= totalPages - 1} onClick={() => fetchFindings(page + 1)}
                        style={{ padding: '5px 12px', fontSize: 11, borderRadius: 'var(--radius-sm)', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer', color: page >= totalPages - 1 ? 'var(--text-faint)' : 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', minHeight: 32, fontFamily: 'var(--font-sans)' }}>
                        Next
                    </button>
                </div>
            )}

            {selected && (
                <FindingDetailModal finding={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} />
            )}
        </div>
    );
}
