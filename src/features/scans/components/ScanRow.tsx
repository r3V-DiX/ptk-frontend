'use client';
// src/features/scans/components/ScanRow.tsx

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ArrowRight, Trash2 } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { extractApiError } from '@/lib/utils/api-error';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import { CategoryBadge, PresetBadge, AiBadge, BulkProgressBar, ScanCheckbox } from './ScanBadges';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { mono, relativeTime, calcDuration, TABLE_COLS, TABLE_SELECT_COLS } from './scans-shared';
import type { UnifiedScan } from './scans-shared';
import { ToolPill, FindingsPills } from './ScanRowParts';
import { deriveExecutionSummary, coverageCompactLabel } from '@/lib/utils/execution-coverage';

interface Props {
    item:             UnifiedScan;
    onDelete:         (key: string, isBulk: boolean) => void;
    isLast:           boolean;
    isSelectionMode?: boolean;
    isSelected?:      boolean;
    onToggleSelect?:  (key: string) => void;
}

export default function ScanRow({
    item,
    onDelete,
    isLast,
    isSelectionMode = false,
    isSelected = false,
    onToggleSelect,
}: Props) {
    const router = useRouter();
    const [hovered,     setHovered]     = useState(false);
    const [deleting,    setDeleting]    = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [showConfirm, setShowConfirm] = useState(false);
    const [deleteType, setDeleteType] = useState<'bulk' | 'single' | null>(null);

    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth <= 700);
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    const isBulk = Boolean(item.bulk);
    const isScheduledBulk = isBulk && Boolean(item.bulk?.schedule_id || item.bulk?.schedule_label || item.bulk?.target_source === 'schedule_bulk');
    const href = isBulk
        ? `/dashboard/scans/bulk/${item.bulk!.id}`
        : `/dashboard/scans/${item.single?.id}`;

    const target = isBulk
        ? (item.bulk?.schedule_label ?? item.bulk?.parent_target ?? `${item.bulk?.total_targets} targets`)
        : item.single?.target ?? '—';

    const handleDeleteConfirmed = async () => {
        setDeleteError(null);
        setDeleting(true);
        try {
            if (isBulk && item.bulk) {
                await bulkScansAPI.delete(item.bulk.id);
            } else if (item.single) {
                await ptkClient.delete(`/api/v2/scans/${item.single.id}`);
            }
            // Removing the row is deferred to onAfterClose so the modal's
            // close animation finishes before this row (and the portal'd
            // modal inside it) gets unmounted.
            setShowConfirm(false);
        } catch (err: unknown) {
            setDeleteError(extractApiError(err, 'Failed to delete scan.'));
        }
        setDeleting(false);
    };

    const handleDeleted = () => {
        setDeleteType(null);
        onDelete(item.key, isBulk);
    };

    const rowBase: React.CSSProperties = {
        borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
        cursor: 'pointer',
        backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
        transition: 'background-color var(--transition-fast)',
        position: 'relative',
    };

    const rowStatus = item.single?.status ?? item.bulk?.status ?? '';
    const isRunning = rowStatus === 'running' || rowStatus === 'queued' || rowStatus === 'initializing' || rowStatus === 'cancelling';

    const deleteBtn = (type: 'bulk' | 'single' = 'single') => (
        <button
            disabled={deleting}
            onClick={e => { e.stopPropagation(); setShowConfirm(true); setDeleteType(type); }}
            style={{
                padding: 5, background: 'none',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xs)', cursor: 'pointer',
                color: 'var(--text-muted)', display: 'flex',
                opacity: deleting ? 0.4 : 1,
                transition: 'color var(--transition-fast), background-color var(--transition-fast)',
            }}
            onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--status-error)';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--status-error-bg)';
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--danger-border)';
            }}
            onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)';
            }}
        >
            <Trash2 size={13} />
        </button>
    );

    // ── BULK SCAN row ─────────────────────────────────────────────────────────
    if (isBulk && item.bulk) {
        const b        = item.bulk;
        const tools    = b.tools ?? [];
        const findings = b.total_findings ?? 0;

        return (
            <>
                {/* Mobile card view (< 768px) */}
                <div className="flex md:hidden scan-mobile-card flex-col gap-1.5 px-4 py-3" onClick={() => isSelectionMode ? onToggleSelect?.(item.key) : router.push(href)}
                    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
                    style={{
                        ...rowBase,
                        backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.08)' : hovered ? 'var(--bg-elevated)' : 'transparent',
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        {isSelectionMode && (
                            <div onClick={e => e.stopPropagation()} style={{ marginRight: 6, display: 'flex', alignItems: 'center' }}>
                                <ScanCheckbox
                                    checked={Boolean(isSelected)}
                                    label={`Select ${target}`}
                                    onChange={() => onToggleSelect?.(item.key)}
                                />
                            </div>
                        )}
                        <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0, ...mono }}>
                            {target}
                        </span>
                        <CategoryBadge category={item.category} />
                        <StatusBadge status={b.status} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {tools.slice(0, 2).map(t => <ToolPill key={t} name={t} />)}
                            {tools.length > 2 && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>+{tools.length - 2}</span>}
                        </div>
                        <FindingsPills
                            count={findings}
                            status={b.status}
                            isBulk
                            totalTargets={b.total_targets}
                            completedTargets={b.completed_targets}
                            compact
                        />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                        <span>{relativeTime(b.started_at ?? b.created_at)}</span>
                        <span>{b.completed_targets}/{b.total_targets} targets</span>
                    </div>
                </div>

                {/* Desktop grid view (>= 768px) */}
                <div className="hidden md:grid scan-row-grid items-center gap-4 px-5 py-4" onClick={() => isSelectionMode ? onToggleSelect?.(item.key) : router.push(href)}
                    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
                    style={{
                        ...rowBase,
                        gridTemplateColumns: isSelectionMode ? TABLE_SELECT_COLS : TABLE_COLS,
                        borderLeft: isSelected ? '2px solid var(--accent-primary)' : isRunning ? '2px solid var(--accent-primary)' : '2px solid transparent',
                        backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.08)' : hovered ? 'var(--bg-elevated)' : 'transparent',
                    }}>
                    {isSelectionMode && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={e => e.stopPropagation()}>
                            <ScanCheckbox
                                checked={Boolean(isSelected)}
                                label={`Select ${target}`}
                                onChange={() => onToggleSelect?.(item.key)}
                            />
                        </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', ...mono }}>
                                {target}
                            </span>
                            <PresetBadge preset={b.preset} tools={tools} />
                        </div>
                        {isScheduledBulk && b.schedule_label && (
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                                {b.total_targets} Targets · Scheduled
                            </div>
                        )}
                    </div>
                    <div><CategoryBadge category={item.category} /></div>
                    <div><StatusBadge status={b.status} /></div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {tools.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                        {tools.length > 3 && <span style={{ fontSize: 11, color: 'var(--text-muted)', alignSelf: 'center' }}>+{tools.length - 3}</span>}
                    </div>
                    <div>
                        <FindingsPills
                            count={findings}
                            status={b.status}
                            isBulk
                            totalTargets={b.total_targets}
                            completedTargets={b.completed_targets}
                        />
                    </div>
                    <div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{relativeTime(b.started_at ?? b.created_at)}</div>
                        <div style={{ marginTop: 2 }}>
                            <BulkProgressBar completed={b.completed_targets} total={b.total_targets} status={b.status} />
                        </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }} onClick={e => e.stopPropagation()}>
                        {!isSelectionMode && hovered && deleteBtn('bulk')}
                        <div
                            style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}
                            onClick={() => router.push(href)}
                            title="View bulk scan details"
                        >
                            <ArrowRight size={15} />
                        </div>
                    </div>
                </div>

                {deleteType === 'bulk' && createPortal(
                    <ActionConfirmModal
                        open={showConfirm}
                        intent="danger"
                        title="Delete bulk scan"
                        description={<>Delete the bulk scan on <strong>{target}</strong> and all {b.total_targets} child scans? All findings will be deleted. This cannot be undone.</>}
                        consequences={[
                            { icon: 'lose', text: 'The bulk scan record and all child scan findings will be removed' },
                            { icon: 'lose', text: 'All associated reports will be deleted' },
                            { icon: 'neutral', text: 'This action cannot be undone' },
                        ]}
                        confirmLabel="Delete bulk scan"
                        cancelLabel="Cancel"
                        error={deleteError}
                        loading={deleting}
                        onConfirm={handleDeleteConfirmed}
                        onAfterClose={handleDeleted}
                        onCancel={() => { setShowConfirm(false); setDeleteError(null); setDeleteType(null); }}
                        onOpenChange={(open) => { setShowConfirm(open); if (!open) setDeleteType(null); }}
                    />,
                    document.body,
                )}
            </>
        );
    }

    // ── SINGLE / SCHEDULED row ────────────────────────────────────────────────
    const s        = item.single!;
    const tools    = s.tools ?? [];
    const findings = s.findings_count ?? 0;
    const bySev    = s.findings_by_severity ?? undefined;
    const execSummary  = deriveExecutionSummary(s.status, s.tool_statuses, tools);
    const coverageLabel = coverageCompactLabel(execSummary);
    const coverageBadge = coverageLabel ? (
        <span
            title={`Execution coverage: ${execSummary.successful} of ${execSummary.total} modules completed`}
            style={{
                display:         'inline-block',
                fontSize:        10,
                padding:         '2px 6px',
                borderRadius:    'var(--radius-sm)',
                fontWeight:      600,
                fontFamily:      'var(--font-sans)',
                backgroundColor: execSummary.coverage === 'no_success' ? 'var(--status-error-bg)' : 'var(--warning-dim)',
                color:           execSummary.coverage === 'no_success' ? 'var(--danger)'          : 'var(--status-warning)',
                border:          `1px solid ${execSummary.coverage === 'no_success' ? 'var(--danger-border)' : 'var(--warning-border)'}`,
                whiteSpace:      'nowrap',
            }}>
            {coverageLabel}
        </span>
    ) : null;

    return (
        <>
            {/* Mobile card view (< 768px) */}
            <div className="flex md:hidden scan-mobile-card flex-col gap-1.5 px-4 py-3" onClick={() => isSelectionMode ? onToggleSelect?.(item.key) : router.push(href)}
                onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
                style={{
                    ...rowBase,
                    backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.08)' : hovered ? 'var(--bg-elevated)' : 'transparent',
                }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                    {isSelectionMode && (
                        <div onClick={e => e.stopPropagation()} style={{ marginRight: 6, display: 'flex', alignItems: 'center' }}>
                            <ScanCheckbox
                                checked={Boolean(isSelected)}
                                label={`Select ${s.target}`}
                                onChange={() => onToggleSelect?.(item.key)}
                            />
                        </div>
                    )}
                    <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1, minWidth: 0, ...mono }}>
                        {s.target}
                    </span>
                    <CategoryBadge category={item.category} />
                    {Boolean(s.ai_insights) && <AiBadge />}
                    <StatusBadge status={s.status} />
                    {!isSelectionMode && (
                        <button onClick={e => { e.stopPropagation(); setShowConfirm(true); }} disabled={deleting}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex' }}>
                            <Trash2 size={13} />
                        </button>
                    )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <FindingsPills
                        count={findings}
                        bySev={bySev}
                        status={s.status}
                        findingsPreview={s.findings_preview}
                        aiInsights={s.ai_insights}
                        compact
                    />
                    {coverageBadge}
                    <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>·</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>{calcDuration(s.started_at, s.completed_at)}</span>
                    <span style={{ color: 'var(--border-strong)', fontSize: 10 }}>·</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', ...mono }}>{relativeTime(s.completed_at ?? s.started_at)}</span>
                    {tools.slice(0, 2).map(t => <ToolPill key={t} name={t} />)}
                    {tools.length > 2 && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>+{tools.length - 2}</span>}
                </div>
            </div>

            {/* Desktop grid view (>= 768px) */}
            <div className="hidden md:grid scan-row-grid items-center gap-4 px-6 py-4" onClick={() => isSelectionMode ? onToggleSelect?.(item.key) : router.push(href)}
                onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
                style={{
                    ...rowBase,
                    gridTemplateColumns: isSelectionMode ? TABLE_SELECT_COLS : TABLE_COLS,
                    borderLeft: isSelected ? '2px solid var(--accent-primary)' : isRunning ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.08)' : hovered ? 'var(--bg-elevated)' : 'transparent',
                }}>

                {isSelectionMode && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={e => e.stopPropagation()}>
                        <ScanCheckbox
                            checked={Boolean(isSelected)}
                            label={`Select ${s.target}`}
                            onChange={() => onToggleSelect?.(item.key)}
                        />
                    </div>
                )}

                {/* TARGET */}
                <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', ...mono }}>
                            {s.target}
                        </span>
                        <PresetBadge preset={s.preset} tools={tools} />
                        {Boolean(s.ai_insights) && <AiBadge />}
                    </div>
                </div>

                {/* TYPE */}
                <div><CategoryBadge category={item.category} /></div>

                {/* STATUS + optional execution coverage */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                    <StatusBadge status={s.status} />
                    {coverageBadge}
                </div>

                {/* TOOLS */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {tools.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                    {tools.length > 3 && <span style={{ fontSize: 11, color: 'var(--text-muted)', alignSelf: 'center' }}>+{tools.length - 3}</span>}
                    {tools.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                </div>

                {/* FINDINGS — meaningful posture badge + mini-bar + readable breakdown */}
                <div>
                    <FindingsPills
                        count={findings}
                        bySev={bySev}
                        status={s.status}
                        findingsPreview={s.findings_preview}
                        aiInsights={s.ai_insights}
                    />
                </div>

                {/* STARTED */}
                <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{relativeTime(s.completed_at ?? s.started_at)}</div>
                    {s.started_at && s.completed_at && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                            took {calcDuration(s.started_at, s.completed_at)}
                        </div>
                    )}
                </div>

                {/* ACTIONS */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }} onClick={e => e.stopPropagation()}>
                    {!isSelectionMode && hovered && deleteBtn()}
                    <div
                        style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-primary)' }}
                        onClick={() => router.push(href)}
                        title="View scan details"
                    >
                        <ArrowRight size={15} />
                    </div>
                </div>
            </div>

            <style>{`
                @media (max-width: 399px) { .scan-mobile-card { padding: 10px 12px !important; } }
            `}</style>

            {deleteType === 'single' && createPortal(
                <ActionConfirmModal
                    open={showConfirm}
                    intent="danger"
                    title="Delete scan"
                    description={
                        <span>
                            Delete the scan on <strong>{s.target}</strong>? All findings from this scan will also be deleted. This cannot be undone.
                        </span>
                    }
                    consequences={[
                        { icon: 'lose' as const, text: 'The scan record and all associated findings will be removed' },
                        { icon: 'lose' as const, text: 'Historical reports referencing this scan will no longer display its data' },
                        { icon: 'neutral' as const, text: 'This action cannot be undone' },
                    ]}
                    footnote="This action is logged for audit and security purposes."
                    confirmLabel="Delete scan"
                    cancelLabel="Cancel"
                    error={deleteError}
                    loading={deleting}
                    onConfirm={handleDeleteConfirmed}
                    onAfterClose={handleDeleted}
                    onCancel={() => { setShowConfirm(false); setDeleteError(null); setDeleteType(null); }}
                    onOpenChange={(open) => { setShowConfirm(open); if (!open) setDeleteType(null); }}
                />,
                document.body,
            )}
        </>
    );
}
