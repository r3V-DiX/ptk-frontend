'use client';
// src/features/scans/components/ScanRow.tsx

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { StatusPill, CategoryBadge, PresetBadge, AiBadge, BulkProgressBar } from './ScanBadges';
import { mono, relativeTime, calcDuration, TABLE_COLS } from './scans-shared';
import type { UnifiedScan } from './scans-shared';

const SEV_DOTS = [
    { key: 'critical', dot: 'var(--sev-critical-dot)', text: 'var(--sev-critical-text)' },
    { key: 'high',     dot: 'var(--sev-high-dot)',     text: 'var(--sev-high-text)'     },
    { key: 'medium',   dot: 'var(--sev-medium-dot)',   text: 'var(--sev-medium-text)'   },
    { key: 'low',      dot: 'var(--sev-low-dot)',      text: 'var(--sev-low-text)'      },
    { key: 'info',     dot: 'var(--sev-info-dot)',     text: 'var(--sev-info-text)'     },
] as const;

function ToolPill({ name }: { name: string }) {
    return (
        <span style={{
            padding: '2px 6px', fontSize: 10,
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-xs)',
            whiteSpace: 'nowrap', ...mono,
        }}>
            {name}
        </span>
    );
}

function FindingsPills({ count, bySev }: { count: number; bySev?: Record<string, number> }) {
    if (count === 0) return <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>—</span>;

    if (bySev) {
        const nonZero = SEV_DOTS.filter(s => (bySev[s.key] ?? 0) > 0);
        if (nonZero.length > 0) {
            return (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    {nonZero.map(s => (
                        <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: s.text, ...mono }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: s.dot, flexShrink: 0 }} />
                            {bySev[s.key]}
                        </span>
                    ))}
                </div>
            );
        }
    }

    return <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sev-critical-text)', ...mono }}>{count}</span>;
}

interface Props {
    item:     UnifiedScan;
    onDelete: (key: string, isBulk: boolean) => void;
    isLast:   boolean;
}

export default function ScanRow({ item, onDelete, isLast }: Props) {
    const router = useRouter();
    const [hovered,     setHovered]     = useState(false);
    const [deleting,    setDeleting]    = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth <= 700);
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    const href = item.category === 'bulk' && item.bulk
        ? `/dashboard/scans/bulk/${item.bulk.id}`
        : `/dashboard/scans/${item.single?.id}`;

    const isBulk = item.category === 'bulk';
    const target = isBulk
        ? (item.bulk?.parent_target ?? `${item.bulk?.total_targets} targets`)
        : item.single?.target ?? '—';

    const handleDeleteConfirmed = async () => {
        setShowConfirm(false);
        setDeleting(true);
        try {
            if (isBulk && item.bulk) {
                await ptkClient.delete(`/api/v1/bulk-scans/${item.bulk.id}`);
            } else if (item.single) {
                await ptkClient.delete(`/api/v1/scans/${item.single.id}`);
            }
            onDelete(item.key, isBulk);
        } catch { /* silent */ }
        setDeleting(false);
    };

    const rowBase: React.CSSProperties = {
        borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
        cursor: 'pointer',
        backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
        transition: 'background-color var(--transition-fast)',
        position: 'relative',
    };

    // Running scans get a left accent border
    const isRunning = (item.single?.status ?? item.bulk?.status) === 'running';

    // ── BULK row ──────────────────────────────────────────────────────────────
    if (item.category === 'bulk' && item.bulk) {
        const b        = item.bulk;
        const tools    = b.tools ?? [];
        const findings = b.total_findings ?? 0;

        return (
            <>
                {isMobile ? (
                    <div
                        className="scan-mobile-card"
                        onClick={() => router.push(href)}
                        onMouseEnter={() => setHovered(true)}
                        onMouseLeave={() => setHovered(false)}
                        style={{ ...rowBase, display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 16px' }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                            <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0, ...mono }}>
                                {target}
                            </span>
                            <CategoryBadge category="bulk" />
                            <StatusPill status={b.status} />
                            <button onClick={e => { e.stopPropagation(); setShowConfirm(true); }} disabled={deleting}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                                <Trash2 size={13} />
                            </button>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <FindingsPills count={findings} />
                            <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>·</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>{b.completed_targets}/{b.total_targets} targets</span>
                            <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>·</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>{relativeTime(b.completed_at ?? b.created_at)}</span>
                            {tools.slice(0, 2).map(t => <ToolPill key={t} name={t} />)}
                            {tools.length > 2 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{tools.length - 2}</span>}
                        </div>
                    </div>
                ) : (
                    <div
                        className="scan-row-grid"
                        onClick={() => router.push(href)}
                        onMouseEnter={() => setHovered(true)}
                        onMouseLeave={() => setHovered(false)}
                        style={{
                            ...rowBase,
                            display: 'grid',
                            gridTemplateColumns: TABLE_COLS,
                            alignItems: 'center',
                            gap: 16,
                            padding: '14px 20px',
                            borderLeft: isRunning ? '2px solid var(--accent-primary)' : '2px solid transparent',
                        }}
                    >
                        {/* TARGET */}
                        <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', ...mono }}>
                                    {target}
                                </span>
                                <PresetBadge preset={b.preset} tools={tools} />
                            </div>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>…{b.id.slice(-8)}</span>
                        </div>

                        {/* TYPE */}
                        <div><CategoryBadge category="bulk" /></div>

                        {/* STATUS */}
                        <div><StatusPill status={b.status} /></div>

                        {/* TOOLS */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {tools.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                            {tools.length > 3 && <span style={{ fontSize: 11, color: 'var(--text-muted)', alignSelf: 'center' }}>+{tools.length - 3}</span>}
                        </div>

                        {/* FINDINGS */}
                        <div><FindingsPills count={findings} /></div>

                        {/* STARTED */}
                        <div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{relativeTime(b.started_at ?? b.created_at)}</div>
                            <div style={{ marginTop: 2 }}>
                                <BulkProgressBar completed={b.completed_targets} total={b.total_targets} status={b.status} />
                            </div>
                        </div>

                        {/* ACTIONS */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }} onClick={e => e.stopPropagation()}>
                            {hovered && (
                                <button disabled={deleting} onClick={e => { e.stopPropagation(); setShowConfirm(true); }}
                                    style={{ padding: 5, background: 'none', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', opacity: deleting ? 0.4 : 1, transition: 'color var(--transition-fast), background-color var(--transition-fast)' }}
                                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--status-error)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--status-error-bg)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--danger-border)'; }}
                                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'; }}>
                                    <Trash2 size={13} />
                                </button>
                            )}
                            <div style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                                <ArrowRight size={15} />
                            </div>
                        </div>
                    </div>
                )}

                {showConfirm && createPortal(
                    <ConfirmDialog
                        open={showConfirm}
                        title="Delete bulk scan"
                        message={`Delete the bulk scan on "${target}" and all ${b.total_targets} child scans?`}
                        detail="All findings from this bulk scan will also be deleted. This cannot be undone."
                        confirmLabel="Delete"
                        variant="danger"
                        loading={deleting}
                        onConfirm={handleDeleteConfirmed}
                        onCancel={() => setShowConfirm(false)}
                    />,
                    document.body
                )}
            </>
        );
    }

    // ── SINGLE / SCHEDULED row ────────────────────────────────────────────────
    const s        = item.single!;
    const tools    = s.tools ?? [];
    const findings = s.findings_count ?? 0;
    const bySev    = (s as unknown as Record<string, Record<string, number>>).findings_by_severity;

    return (
        <>
            {isMobile ? (
                <div
                    className="scan-mobile-card"
                    onClick={() => router.push(href)}
                    onMouseEnter={() => setHovered(true)}
                    onMouseLeave={() => setHovered(false)}
                    style={{ ...rowBase, display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 16px' }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0, ...mono }}>
                            {s.target}
                        </span>
                        <CategoryBadge category={item.category} />
                        {Boolean(s.ai_insights) && <AiBadge />}
                        <StatusPill status={s.status} />
                        <button onClick={e => { e.stopPropagation(); setShowConfirm(true); }} disabled={deleting}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                            <Trash2 size={13} />
                        </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <FindingsPills count={findings} bySev={bySev} />
                        <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>·</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>{calcDuration(s.started_at, s.completed_at)}</span>
                        <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>·</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>{relativeTime(s.completed_at ?? s.started_at)}</span>
                        {tools.slice(0, 2).map(t => <ToolPill key={t} name={t} />)}
                        {tools.length > 2 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{tools.length - 2}</span>}
                    </div>
                </div>
            ) : (
                <div
                    className="scan-row-grid"
                    onClick={() => router.push(href)}
                    onMouseEnter={() => setHovered(true)}
                    onMouseLeave={() => setHovered(false)}
                    style={{
                        ...rowBase,
                        display: 'grid',
                        gridTemplateColumns: TABLE_COLS,
                        alignItems: 'center',
                        gap: 16,
                        padding: '14px 20px',
                        borderLeft: isRunning ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    }}
                >
                    {/* TARGET */}
                    <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', ...mono }}>
                                {s.target}
                            </span>
                            <PresetBadge preset={s.preset} tools={tools} />
                            {Boolean(s.ai_insights) && <AiBadge />}
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>…{s.id.slice(-8)}</span>
                    </div>

                    {/* TYPE */}
                    <div><CategoryBadge category={item.category} /></div>

                    {/* STATUS */}
                    <div><StatusPill status={s.status} /></div>

                    {/* TOOLS */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {tools.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                        {tools.length > 3 && <span style={{ fontSize: 11, color: 'var(--text-muted)', alignSelf: 'center' }}>+{tools.length - 3}</span>}
                        {tools.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                    </div>

                    {/* FINDINGS */}
                    <div><FindingsPills count={findings} bySev={bySev} /></div>

                    {/* STARTED */}
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{relativeTime(s.completed_at ?? s.started_at)}</div>
                        {s.started_at && s.completed_at && (
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                                took {calcDuration(s.started_at, s.completed_at)}
                            </div>
                        )}
                    </div>

                    {/* ACTIONS */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }} onClick={e => e.stopPropagation()}>
                        {hovered && (
                            <button disabled={deleting} onClick={e => { e.stopPropagation(); setShowConfirm(true); }}
                                style={{ padding: 5, background: 'none', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-xs)', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', opacity: deleting ? 0.4 : 1, transition: 'color var(--transition-fast), background-color var(--transition-fast)' }}
                                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--status-error)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--status-error-bg)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--danger-border)'; }}
                                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'; }}>
                                <Trash2 size={13} />
                            </button>
                        )}
                        <div style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}>
                            <ArrowRight size={15} />
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @media (max-width: 399px) {
                    .scan-mobile-card { padding: 10px 12px !important; }
                }
            `}</style>

            {showConfirm && createPortal(
                <ConfirmDialog
                    open={showConfirm}
                    title="Delete scan"
                    message={`Delete the scan on "${s.target}"?`}
                    detail="All findings from this scan will also be deleted. This cannot be undone."
                    confirmLabel="Delete"
                    variant="danger"
                    loading={deleting}
                    onConfirm={handleDeleteConfirmed}
                    onCancel={() => setShowConfirm(false)}
                />,
                document.body
            )}
        </>
    );
}
