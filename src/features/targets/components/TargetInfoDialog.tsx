'use client';
// src/features/targets/components/TargetInfoDialog.tsx
// Short "Target details" popup opened from the target name. Uses only data the page already loaded.

import { useCallback, useEffect, useId, useRef, useState, type AnimationEvent, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Copy, Gauge, History, Pencil, Play, RefreshCw, ShieldAlert, ShieldCheck, UserRound, X } from 'lucide-react';
import TypeBadge from '@/components/targets/TypeBadge';
import { useToast } from '@/contexts/toast-context';
import { useCountUp } from '@/hooks/use-count-up';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useScrollLock } from '@/hooks/use-scroll-lock';
import { GRADE_COLOR, GRADE_LABEL, gradeFor } from '@/lib/utils/score-grade';
import { normalizeStatus, statusLabel, isCompletedStatus, isUnsuccessfulStatus } from '@/lib/utils/scan-status';
import { formatDateTimeZone, timeAgo } from '@/lib/utils/time';
import { buildRows, formatDuration, initials, type InfoRow, type InfoScan, type InfoTarget } from './target-info';

export interface TargetInfoDialogProps {
    host: string;
    type?: string;
    target: InfoTarget;
    scans: readonly InfoScan[];
    onClose: () => void;
    onEdit?: () => void;
    onRunScan?: () => void;
    onVerify?: () => void;
}

const TILE = 'ptk-ti-tile size-[42px] shrink-0 grid place-items-center rounded-[13px]';
const TILE_NEUTRAL = `${TILE} bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]`;
const LABEL = 'text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]';
const SUB = 'mt-px text-[12.5px] text-[var(--text-secondary)]';
const BTN = 'ptk-press h-11 inline-flex items-center justify-center gap-2 px-[18px] rounded-xl text-[13.5px] font-semibold border cursor-pointer transition-colors';

function Row({ index, tile, label, value, sub, trailing }: {
    index: number; tile: ReactNode; label: string; value: ReactNode; sub?: ReactNode; trailing?: ReactNode;
}) {
    return (
        <div className="ptk-ti-row ptk-td-rise relative flex items-center gap-3.5 px-3 py-3.5 rounded-2xl hover:bg-[var(--bg-hover)] transition-colors"
            style={{ ['--ptk-d' as string]: index }}>
            {tile}
            <div className="min-w-0 flex-1">
                <div className={LABEL}>{label}</div>
                <div className="text-[15px] font-semibold text-[var(--text-primary)] break-words">{value}</div>
                {sub && <div className={`${SUB} break-words`}>{sub}</div>}
            </div>
            {trailing && <div className="shrink-0 text-right">{trailing}</div>}
        </div>
    );
}

function Tile({ index, children, className = TILE_NEUTRAL, style }: {
    index: number; children: ReactNode; className?: string; style?: React.CSSProperties;
}) {
    return <span aria-hidden="true" className={className} style={{ ['--ptk-d' as string]: index, ...style }}>{children}</span>;
}

function ScoreValue({ score }: { score: number }) {
    const shown = useCountUp(score, 900, 400);
    return (
        <>
            <span aria-hidden="true" className="tabular-nums">{shown}</span>
            <span className="sr-only">{score}</span>/100 · Grade {gradeFor(score)}
        </>
    );
}

function ScanRow({ row, index }: { row: Extract<InfoRow, { kind: 'scan' }>; index: number }) {
    const key = normalizeStatus(row.status);
    const tone = isCompletedStatus(key) ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
        : isUnsuccessfulStatus(key) ? 'bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)]'
        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]';
    const meta = [
        row.durationSeconds !== null ? formatDuration(row.durationSeconds) : null,
        row.findings !== null ? `${row.findings} ${row.findings === 1 ? 'finding' : 'findings'}` : null,
    ].filter(Boolean).join(' · ');
    return (
        <Row index={index} label="Last scan" value={timeAgo(row.at)} sub={formatDateTimeZone(row.at)}
            tile={<Tile index={index} className={`${TILE} ${tone}`}><History size={19} /></Tile>}
            trailing={row.status && (
                <>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] font-bold ${tone}`}>
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{statusLabel(row.status)}
                    </span>
                    {meta && <div className={`${SUB} mt-1`}>{meta}</div>}
                </>
            )} />
    );
}

export function TargetInfoDialog({ host, type, target, scans, onClose, onEdit, onRunScan, onVerify }: TargetInfoDialogProps) {
    const reduce = useReducedMotion();
    const toast = useToast();
    const [closing, setClosing] = useState(false);
    const [copied, setCopied] = useState(false);
    const titleId = useId();
    const trapRef = useFocusTrap(true);
    useScrollLock(true);
    const closeRef = useRef<HTMLButtonElement>(null);
    useEffect(() => { closeRef.current?.focus(); }, []);

    const requestClose = useCallback(() => {
        if (reduce) onClose();
        else setClosing(true);
    }, [reduce, onClose]);

    const handleAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
        if (closing && e.target === e.currentTarget) onClose();
    };
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') { e.stopPropagation(); requestClose(); }
    };
    const copyHost = async () => {
        try {
            await navigator.clipboard.writeText(host);
            setCopied(true);
            toast.success('Copied');
        } catch {
            toast.error('Copy is not available here');
        }
    };
    const act = (fn?: () => void) => () => { onClose(); fn?.(); };

    const rows = buildRows(target, scans);
    const score = rows.find((r): r is Extract<InfoRow, { kind: 'score' }> => r.kind === 'score')?.score ?? null;
    const grade = score !== null ? gradeFor(score) : null;
    const accent = grade ? GRADE_COLOR[grade] : 'var(--accent-primary)';

    const renderRow = (row: InfoRow, i: number) => {
        switch (row.kind) {
            case 'added':
                return (
                    <Row key="added" index={i} label={row.name ? 'Added by' : 'Added'}
                        value={row.name ?? timeAgo(row.at)}
                        sub={row.name ? `${formatDateTimeZone(row.at)} · ${timeAgo(row.at)}` : formatDateTimeZone(row.at)}
                        tile={row.name
                            ? <Tile index={i} className={`${TILE} bg-[var(--accent-primary)] text-white text-sm font-bold`}>{initials(row.name)}</Tile>
                            : <Tile index={i}><UserRound size={19} /></Tile>} />
                );
            case 'scan':
                return <ScanRow key="scan" row={row} index={i} />;
            case 'updated':
                return (
                    <Row key="updated" index={i} label="Last updated" value={timeAgo(row.at)} sub={formatDateTimeZone(row.at)}
                        tile={<Tile index={i}><RefreshCw size={19} /></Tile>} />
                );
            case 'ownership': {
                const when = formatDateTimeZone(row.at);
                return (
                    <Row key="ownership" index={i} label="Ownership" value={row.verified ? 'Verified' : 'Not verified'}
                        sub={row.verified
                            ? [row.method && `With ${row.method}`, when].filter(Boolean).join(' · ') || undefined
                            : 'Verify it to unlock deeper scans.'}
                        tile={<Tile index={i} className={`${TILE} ${row.verified ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]' : 'bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)]'}`}>
                            {row.verified ? <ShieldCheck size={19} /> : <ShieldAlert size={19} />}</Tile>}
                        trailing={!row.verified && onVerify && (
                            <button type="button" onClick={act(onVerify)}
                                className="ptk-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer">
                                Verify <ArrowRight size={13} aria-hidden="true" />
                            </button>
                        )} />
                );
            }
            case 'score':
                return (
                    <Row key="score" index={i} label={target.is_group ? 'Average score' : 'Security score'}
                        value={<ScoreValue score={row.score} />} sub={grade ? GRADE_LABEL[grade] : undefined}
                        tile={<Tile index={i} className={`${TILE} bg-[var(--bg-elevated)]`} style={{ color: accent }}><Gauge size={19} /></Tile>}
                        trailing={
                            <div role="img" aria-label={`Score ${row.score} out of 100`} className="w-[84px] h-[7px] rounded-full bg-[var(--border-default)] overflow-hidden">
                                <div className="ptk-ti-bar h-full rounded-full" style={{ width: `${row.score}%`, backgroundColor: accent }} />
                            </div>
                        } />
                );
        }
    };

    return createPortal(
        <div
            data-closing={closing}
            onAnimationEnd={handleAnimationEnd}
            onKeyDown={handleKeyDown}
            onMouseDown={e => { if (e.target === e.currentTarget) requestClose(); }}
            style={{ zIndex: 'var(--z-dialog)' }}
            className="ptk-td-scrim fixed inset-0 grid place-items-end sm:place-items-center sm:p-5 bg-black/40"
        >
            <div
                ref={trapRef as RefObject<HTMLDivElement>}
                role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
                className="ptk-td-panel relative w-full sm:max-w-[460px] max-h-[92vh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl outline-none"
            >
                <i aria-hidden="true" className="ptk-td-accent absolute inset-x-0 top-0 h-1" style={{ backgroundColor: accent }} />
                <div className="flex items-start justify-between gap-3 pt-6 pr-5 pl-7 pb-2">
                    <div className="min-w-0">
                        <small className="block mb-1.5 text-[11px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]">Target details</small>
                        <div className="flex items-center flex-wrap gap-2">
                            <h2 id={titleId} className="m-0 font-mono text-[22px] font-semibold leading-tight tracking-tight text-[var(--text-primary)] break-all">{host}</h2>
                            {target.is_group
                                ? <span className="px-2.5 py-0.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-xs font-mono font-bold">GROUP</span>
                                : type && <TypeBadge type={type} size="md" />}
                            <button type="button" onClick={copyHost} aria-label="Copy host name" title="Copy host name"
                                className="ptk-press size-[30px] grid place-items-center rounded-[9px] text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)] transition-colors cursor-pointer">
                                {copied ? <Check size={15} className="ptk-ti-tick text-[var(--status-success)]" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                            </button>
                        </div>
                    </div>
                    <button type="button" ref={closeRef} onClick={requestClose} aria-label="Close"
                        className="ptk-press size-9 shrink-0 grid place-items-center rounded-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer">
                        <X size={16} aria-hidden="true" />
                    </button>
                </div>
                <div className="px-4 pt-1.5 pb-2">{rows.map(renderRow)}</div>
                {(onEdit || onRunScan) && (
                    <div className="flex gap-2.5 px-6 pt-3 pb-[22px]">
                        {onEdit && (
                            <button type="button" onClick={act(onEdit)}
                                className={`${BTN} bg-[var(--bg-card)] border-[var(--border-strong,var(--border-default))] text-[var(--text-secondary)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)]`}>
                                <Pencil size={15} aria-hidden="true" />Edit target
                            </button>
                        )}
                        {onRunScan && (
                            <button type="button" onClick={act(onRunScan)}
                                className={`${BTN} flex-1 bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white hover:opacity-90`}>
                                <Play size={15} aria-hidden="true" />Run scan
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>,
        document.body,
    );
}
