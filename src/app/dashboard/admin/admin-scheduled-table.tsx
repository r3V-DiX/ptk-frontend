'use client';
// src/app/dashboard/admin/admin-scheduled-table.tsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, RefreshCw, CalendarClock, ChevronLeft, ChevronRight, Power } from 'lucide-react';
import { adminService, AdminScheduledScan } from '@/features/admin/services/admin.service';

function formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function ActiveToggle({ active, loading, onToggle }: { active: boolean; loading: boolean; onToggle: () => void }) {
    return (
        <button onClick={onToggle} disabled={loading} title={active ? 'Click to pause' : 'Click to activate'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', fontSize: 11, fontWeight: 600, borderRadius: 'var(--radius-pill)', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1, transition: 'all 0.15s', backgroundColor: active ? 'var(--status-success-bg)' : 'var(--bg-elevated)', border: `1px solid ${active ? 'var(--success-border)' : 'var(--border-default)'}`, color: active ? 'var(--status-success)' : 'var(--text-muted)' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: active ? 'var(--status-success)' : 'var(--border-strong)', flexShrink: 0 }} />
            {active ? 'Active' : 'Paused'}
        </button>
    );
}

const PAGE_SIZE = 25;

export function AdminScheduledTable() {
    const [items, setItems]     = useState<AdminScheduledScan[]>([]);
    const [total, setTotal]     = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState('');
    const [search, setSearch]   = useState('');
    const [active, setActive]   = useState<string>('all');
    const [page, setPage]       = useState(0);
    const [toggling, setToggling] = useState<string | null>(null);
    const debounceRef           = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const fetch = useCallback(async () => {
        setLoading(true); setError('');
        try {
            const res = await adminService.listScheduledScans({
                skip: page * PAGE_SIZE, limit: PAGE_SIZE,
                search: search || undefined,
                active: active === 'all' ? undefined : active === 'active',
            });
            setItems(res.items);
            setTotal(res.total);
        } catch { setError('Failed to load scheduled scans.'); }
        finally { setLoading(false); }
    }, [page, search, active]);

    useEffect(() => {
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => fetch(), 300);
    }, [fetch]);

    const handleToggle = async (scheduleId: string) => {
        setToggling(scheduleId);
        try {
            const updated = await adminService.toggleScheduledScan(scheduleId);
            setItems(prev => prev.map(s => s.id === scheduleId ? { ...s, is_active: updated.is_active } : s));
        } catch { /* leave as-is */ }
        finally { setToggling(null); }
    };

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
                <div style={{ display: 'flex', gap: 4 }}>
                    {(['all', 'active', 'paused'] as const).map(f => (
                        <button key={f} onClick={() => { setActive(f); setPage(0); }}
                            style={{ padding: '6px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', border: `1px solid ${active === f ? 'var(--accent-border)' : 'var(--border-default)'}`, backgroundColor: active === f ? 'var(--accent-subtle)' : 'var(--bg-elevated)', color: active === f ? 'var(--accent-primary)' : 'var(--text-muted)', transition: 'all 0.12s', textTransform: 'capitalize' }}>
                            {f}
                        </button>
                    ))}
                </div>
                <button onClick={() => fetch()} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, padding: '7px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', transition: 'all 0.12s' }}>
                    <RefreshCw size={12} /> Refresh
                </button>
            </div>

            {/* Table */}
            <div style={{ borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', overflow: 'hidden', backgroundColor: 'var(--bg-card)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(150px,2fr) minmax(130px,1fr) 150px 100px 120px 120px 90px', gap: 8, padding: '10px 16px', backgroundColor: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                    {['Target / Label', 'User ID', 'Schedule', 'Runs', 'Last Run', 'Next Run', 'Status'].map((h, i) => (
                        <span key={i} style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)' }}>{h}</span>
                    ))}
                </div>

                {loading ? (
                    <div style={{ padding: '40px 0', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'adm-spin 0.7s linear infinite' }} />
                    </div>
                ) : error ? (
                    <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--danger)', fontSize: 13 }}>{error}</div>
                ) : items.length === 0 ? (
                    <div style={{ padding: '40px 16px', textAlign: 'center' }}>
                        <CalendarClock size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 8px' }} />
                        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>No scheduled scans found</p>
                    </div>
                ) : items.map((ss, i) => (
                    <div key={ss.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(150px,2fr) minmax(130px,1fr) 150px 100px 120px 120px 90px', gap: 8, padding: '11px 16px', borderBottom: i < items.length - 1 ? '1px solid var(--border-subtle)' : 'none', alignItems: 'center', transition: 'background 0.1s' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}>
                        <div style={{ minWidth: 0 }}>
                            <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', margin: 0 }}>{ss.target || '—'}</p>
                            {ss.label && <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ss.label}</p>}
                        </div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)', margin: 0 }}>{ss.user_id.slice(0, 16)}…</p>
                        <div>
                            <p style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)', margin: 0 }}>{ss.cron_expression}</p>
                            {ss.preset_key && <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: 0 }}>{ss.preset_key}</p>}
                        </div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0, textAlign: 'center' }}>{ss.run_count}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>{formatDate(ss.last_run_at)}</p>
                        <p style={{ fontSize: 12, color: ss.is_active ? 'var(--accent-primary)' : 'var(--text-muted)', margin: 0 }}>{formatDate(ss.next_run_at)}</p>
                        <ActiveToggle active={ss.is_active} loading={toggling === ss.id} onToggle={() => handleToggle(ss.id)} />
                    </div>
                ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 4px' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}</span>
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

            <style>{`@keyframes adm-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
