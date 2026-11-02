'use client';
// src/features/targets/components/TargetHeader.tsx

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
    Pencil, Trash2, LayoutDashboard, ShieldAlert, Globe, Activity, Sparkles, KeyRound, Bot, FileText, Network, Clock, Radar,
} from 'lucide-react';
import { ScanButton } from '@/app/dashboard/targets/[id]/ScanButton';
import StatusBadge from '@/components/ui/StatusBadge';
import TagPill from '@/components/ui/TagPill';
import TypeBadge from '@/components/targets/TypeBadge';
import { timeAgo } from '@/lib/utils/time';
import { useCountUp } from '@/features/targets/intelligence/useIntelMotion';
import type { Tab, VisibleTab } from './target-tabs';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: 'var(--status-success)',    bg: 'var(--bg-elevated)' };
    if (score >= 65) return { grade: 'B', color: 'var(--sev-low-text)',      bg: 'var(--bg-elevated)' };
    if (score >= 45) return { grade: 'C', color: 'var(--sev-medium-text)',   bg: 'var(--bg-elevated)' };
    if (score >= 20) return { grade: 'D', color: 'var(--sev-high-text)',     bg: 'var(--bg-elevated)' };
    return { grade: 'F', color: 'var(--sev-critical-text)', bg: 'var(--bg-elevated)' };
}

export type { Tab, VisibleTab };

export interface TabDef {
    key: VisibleTab;
    label: string;
    badge?: number;
}

export interface TargetHeaderProps {
    target: {
        id: string;
        host: string;
        name: string | null;
        tags: string[];
        is_group: boolean;
        is_verified?: boolean;
        type?: string;
        parent_id: string | null;
        parent?: { id: string; host: string; name: string | null } | null;
        created_at: string;
        last_scanned_at: string | null;
        default_preset?: string | null;
        children?: { host: string }[];
        score_history?: { score: number; recorded_at: string }[];
        stats?: {
            score: number;
            last_scan_status: string | null;
            child_count?: number;
        };
    };
    tabs: TabDef[];
    activeTab: Tab;
    onTabChange: (tab: Tab) => void;
    onDeleteClick: () => void;
    onEditClick?: () => void;
    onPresetSaved: (preset: string) => void;
}

function ScoreSparkline({ data, color }: { data: { score: number; recorded_at: string }[]; color: string }) {
    if (!data || data.length < 2) return null;
    const W = 80, H = 28, PAD = 2;
    const scores = data.map(d => d.score);
    const min = Math.max(0, Math.min(...scores) - 5);
    const max = Math.min(100, Math.max(...scores) + 5);
    const range = max - min || 1;
    const xOf = (i: number) => PAD + (i / (data.length - 1)) * (W - PAD * 2);
    const yOf = (v: number) => PAD + (1 - (v - min) / range) * (H - PAD * 2);
    const pts = data.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.score).toFixed(1)}`).join(' L ');
    const last = data[data.length - 1];
    const prev = data[data.length - 2];
    const trend = last.score > prev.score ? '↑' : last.score < prev.score ? '↓' : '→';
    const trendColor = last.score > prev.score ? '#22C55E' : last.score < prev.score ? '#EF4444' : 'var(--text-muted)';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, flexShrink: 0 }}>
            <svg width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
                <defs>
                    <linearGradient id="sparkline-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.15" />
                        <stop offset="100%" stopColor={color} stopOpacity="0.01" />
                    </linearGradient>
                </defs>
                <path
                    d={`M ${pts} L ${xOf(data.length - 1).toFixed(1)},${H - PAD} L ${xOf(0).toFixed(1)},${H - PAD} Z`}
                    fill="url(#sparkline-fill)" />
                <path d={`M ${pts}`} fill="none" stroke={color} strokeWidth="1.5"
                    strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={xOf(data.length - 1)} cy={yOf(last.score)} r="2.5"
                    fill={color} stroke="var(--bg-card)" strokeWidth="1" />
            </svg>
            <span style={{ fontSize: 9, fontWeight: 600, color: trendColor, fontFamily: 'var(--font-sans)' }}>
                {trend} {Math.abs(last.score - prev.score) > 0 ? Math.abs(last.score - prev.score) : ''}
            </span>
        </div>
    );
}

// ─── Score ring ───────────────────────────────────────────────────────────────

const GRADE_LABEL: Record<string, string> = {
    A: 'Secure', B: 'Moderate risk', C: 'High risk', D: 'Critical risk', F: 'Severe',
};

/** "Score 100/100 · Secure" — neutral chip, status shown by a small colour dot. */
function ScorePill({ grade, score, color }: { grade: string; score: number | null; color: string }) {
    const shown = useCountUp(score ?? 0, 900);
    const base = `${META_CHIP} gap-2`;
    if (score == null) {
        return <span className={`${base} text-[var(--text-muted)]`}>Not assessed yet</span>;
    }
    return (
        <span className={`${base} text-[var(--text-secondary)]`}>
            <span aria-hidden="true" className="size-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
            <span>
                Score{' '}
                <b className="font-mono font-semibold tabular-nums text-[var(--text-primary)]" aria-hidden="true">{shown}/100</b>
                <span className="sr-only">{score} out of 100</span>
            </span>
            <span aria-hidden="true" className="text-[var(--text-faint)]">·</span>
            <span style={{ color }}>{GRADE_LABEL[grade] ?? ''}</span>
        </span>
    );
}

/** Shared look for every secondary item in the header row (score, added, scanned). */
const META_CHIP = 'inline-flex items-center gap-1.5 h-7 px-3 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[11px] font-medium whitespace-nowrap';

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TAB_ICONS: Record<VisibleTab, React.ComponentType<{ size?: number; className?: string }>> = {
    overview:     LayoutDashboard,
    subdomains:   Network,
    scans:        Activity,
    'ai-pentest': Bot,
    findings:     ShieldAlert,
    surface:      Globe,
    intelligence: Sparkles,
    access:       KeyRound,
    reports:      FileText,
};

const ACTION_BTN = 'inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-all duration-200 cursor-pointer shadow-2xs hover:-translate-y-0.5 hover:shadow-sm motion-reduce:hover:translate-y-0 active:scale-95';

export function TargetHeader({
    target,
    tabs,
    activeTab,
    onTabChange,
    onDeleteClick,
    onEditClick,
    onPresetSaved,
}: TargetHeaderProps) {
    const rawScore = target.stats?.score;
    const score    = rawScore != null ? Math.round(rawScore) : null;
    const isGroup = target.is_group;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor } = gradeInfo ?? { grade: '—', color: 'var(--text-muted)' };

    // Sliding underline: measured from the active tab, animated via left/width transitions.
    const navRef = useRef<HTMLDivElement>(null);
    const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

    const measure = useCallback(() => {
        const nav = navRef.current;
        const el = nav?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
        if (!nav || !el) { setIndicator(null); return; }
        setIndicator({ left: el.offsetLeft + 16, width: Math.max(0, el.offsetWidth - 32) });
    }, []);

    useEffect(() => {
        const schedule = () => requestAnimationFrame(measure);
        const raf = schedule();
        window.addEventListener('resize', schedule);
        const ro = typeof ResizeObserver !== 'undefined' && navRef.current ? new ResizeObserver(schedule) : null;
        if (ro && navRef.current) ro.observe(navRef.current);
        return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', schedule); ro?.disconnect(); };
    }, [measure, activeTab, tabs]);

    const onTabKeyDown = (e: React.KeyboardEvent) => {
        const i = tabs.findIndex(t => t.key === activeTab);
        if (i < 0) return;
        let next = -1;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next < 0) return;
        e.preventDefault();
        onTabChange(tabs[next].key);
        requestAnimationFrame(() => navRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus());
    };

    return (
        <div className="w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            {/* Header Body */}
            <div className="relative p-6 sm:p-7 flex flex-col gap-5"
                style={{ background: 'linear-gradient(180deg, color-mix(in srgb, var(--accent-primary) 5%, var(--bg-card)) 0%, var(--bg-card) 70%)' }}>
                {/* Upper Row: Host Info + Grade Badge + Action CTAs */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    {/* Left: Host Info */}
                    <div className="flex items-center gap-5 min-w-0">
                        <div className="min-w-0 flex-1">
                            {/* One wrapping row, one centre line: identity | status chips */}
                            <div className="flex items-center flex-wrap gap-x-3 gap-y-2.5 min-w-0">
                                {isGroup && <span className="text-[var(--accent-primary)] font-bold text-sm">⊕</span>}
                                <h1 className="text-lg sm:text-[26px] leading-none font-black font-mono tracking-tight text-[var(--text-primary)] m-0 max-w-full truncate">
                                    {target.host}
                                </h1>
                                {isGroup ? (
                                    <span className="px-2.5 py-0.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-xs font-mono font-bold">
                                        GROUP
                                    </span>
                                ) : (
                                    target.type && <TypeBadge type={target.type} size="md" />
                                )}

                                <span aria-hidden="true" className="hidden md:block h-6 w-px mx-1 bg-[var(--border-default)]" />

                                <ScorePill grade={grade} score={score} color={gradeColor} />
                                {target.parent && (
                                    <Link
                                        href={`/dashboard/targets/${target.parent.id}`}
                                        className={`${META_CHIP} font-mono text-[var(--text-secondary)] no-underline transition-colors hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary)]`}
                                    >
                                        ⊕ {target.parent.name ?? target.parent.host}
                                    </Link>
                                )}
                                <span className={`${META_CHIP} text-[var(--text-secondary)]`}>
                                    <Clock size={12} aria-hidden="true" className="text-[var(--text-muted)]" />
                                    Added {timeAgo(target.created_at)}
                                </span>
                                {target.last_scanned_at && (
                                    <span className={`${META_CHIP} text-[var(--text-secondary)]`}>
                                        <Radar size={12} aria-hidden="true" className="text-[var(--text-muted)]" />
                                        Scanned {timeAgo(target.last_scanned_at)}
                                    </span>
                                )}
                                {target.stats?.last_scan_status && !isGroup && (
                                    <StatusBadge status={target.stats.last_scan_status} />
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Actions Group */}
                    <div className="flex items-center gap-2.5 flex-nowrap self-start lg:self-center">
                        <ScanButton
                            targetHost={target.host}
                            targetId={target.id}
                            isGroup={isGroup}
                            isVerified={target.is_verified ?? false}
                            childHosts={(target.children ?? []).map(c => c.host)}
                            childCount={target.children?.length ?? target.stats?.child_count ?? 0}
                            defaultPreset={target.default_preset ?? null}
                            onPresetSaved={onPresetSaved}
                        />
                        {onEditClick && (
                            <button
                                type="button"
                                onClick={onEditClick}
                                title="Edit Target Info"
                                aria-label="Edit target info"
                                className={`${ACTION_BTN} bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-default)]`}
                            >
                                <Pencil size={15} />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onDeleteClick}
                            title="Delete Target"
                            aria-label="Delete target"
                            className={`${ACTION_BTN} bg-[var(--sev-critical-bg)] hover:bg-[var(--sev-critical)] text-[var(--sev-critical-text)] hover:text-white border-[var(--sev-critical-border)]`}
                        >
                            <Trash2 size={15} />
                        </button>
                    </div>
                </div>

                {/* Target Tags (if any) */}
                {target.tags.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--border-subtle)]">
                        {target.tags.map(t => <TagPill key={t} tag={t} />)}
                    </div>
                )}
            </div>

            {/* Tab navigation */}
            <div
                ref={navRef}
                role="tablist"
                aria-label="Target sections"
                onKeyDown={onTabKeyDown}
                className="relative flex items-stretch overflow-x-auto scrollbar-none px-2 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]"
            >
                {tabs.map(t => {
                    const isActive = activeTab === t.key;
                    const Icon = TAB_ICONS[t.key];
                    return (
                        <button
                            key={t.key}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            tabIndex={isActive ? 0 : -1}
                            onClick={() => onTabChange(t.key)}
                            className={`group relative flex-1 inline-flex items-center justify-center gap-2 min-w-[132px] px-4 py-3.5 cursor-pointer border-0 bg-transparent whitespace-nowrap rounded-t-xl transition-colors duration-200 ${
                                isActive
                                    ? 'text-[var(--accent-primary)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
                            }`}
                        >
                            {Icon && (
                                <Icon size={15} className={`shrink-0 transition-transform duration-200 ${
                                    isActive ? '' : 'group-hover:scale-110 group-hover:-translate-y-px motion-reduce:group-hover:transform-none'
                                }`} />
                            )}
                            <span className="truncate text-[13px] font-semibold tracking-tight">{t.label}</span>

                            {t.badge !== undefined && t.badge > 0 && (
                                <span className={`shrink-0 min-w-[20px] text-center px-1.5 py-px rounded-full text-[10px] font-bold font-mono leading-tight tabular-nums transition-colors duration-200 ${
                                    isActive
                                        ? 'bg-[var(--accent-primary)] text-white'
                                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)] group-hover:text-[var(--accent-primary)]'
                                }`}>
                                    {t.badge}
                                </span>
                            )}
                        </button>
                    );
                })}

                {/* Sliding underline */}
                {indicator && (
                    <span aria-hidden="true" className="absolute bottom-0 h-[3px] rounded-t-full bg-[var(--accent-primary)]"
                        style={{
                            left: indicator.left, width: indicator.width,
                            transition: 'left 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), width 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)',
                        }} />
                )}
            </div>
        </div>
    );
}

// ─── Breadcrumb ───────────────────────────────────────────────────────────────

export interface BreadcrumbProps {
    target: {
        host: string;
        is_group: boolean;
        parent?: { id: string; host: string; name: string | null } | null;
    };
}

export function TargetBreadcrumb({ target }: BreadcrumbProps) {
    return (
        <div style={{
            display: 'flex', alignItems: 'center',
            gap: 6, fontSize: 12,
            color: 'var(--text-faint)',
            flexWrap: 'wrap', fontFamily: 'var(--font-sans)',
        }}>
            <Link href="/dashboard/targets"
                style={{ color: 'var(--text-muted)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                Targets
            </Link>

            {target.parent && (
                <>
                    <span>›</span>
                    <Link href={`/dashboard/targets/${target.parent.id}`}
                        style={{ color: 'var(--text-muted)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                        {target.parent.name ?? target.parent.host}
                    </Link>
                </>
            )}

            <span>›</span>
            <span style={{
                color: 'var(--text-secondary)',
                display: 'flex', alignItems: 'center', gap: 4,
                wordBreak: 'break-all',
                fontFamily: 'var(--font-mono)',
            }}>
                {target.is_group && <span style={{ fontSize: 9, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>⊕</span>}
                {target.host}
            </span>
        </div>
    );
}