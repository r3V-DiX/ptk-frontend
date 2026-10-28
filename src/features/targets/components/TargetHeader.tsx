'use client';
// src/features/targets/components/TargetHeader.tsx

import React from 'react';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';
import { ScanButton } from '@/app/dashboard/targets/[id]/ScanButton';
import StatusBadge from '@/components/ui/StatusBadge';
import TagPill from '@/components/ui/TagPill';
import TypeBadge from '@/components/targets/TypeBadge';
import { timeAgo } from '@/lib/utils/time';
import type { Tab, VisibleTab } from './target-tabs';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: '#22C55E', bg: 'rgba(34,197,94,0.10)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59,130,246,0.10)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245,158,11,0.10)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234,88,12,0.10)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220,38,38,0.10)' };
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

// PATCH — src/features/targets/components/TargetHeader.tsx
// Replace the entire TargetHeader function (not the file, just the component)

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
    const { grade, color: gradeColor, bg: gradeBg } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            {/* Header Body */}
            <div className="p-6 sm:p-7 flex flex-col gap-5">
                {/* Upper Row: Host Info + Grade Badge + Action CTAs */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    {/* Left: Grade Badge + Host Info */}
                    <div className="flex items-center gap-4 min-w-0">
                        <div
                            className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl border shadow-2xs flex-shrink-0"
                            style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40` }}
                        >
                            <span className="text-2xl font-black leading-none" style={{ color: gradeColor }}>
                                {grade}
                            </span>
                            <span className="text-[10px] font-mono font-bold mt-1 opacity-80" style={{ color: gradeColor }}>
                                {score ?? '—'}
                            </span>
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                {isGroup && <span className="text-[var(--accent-primary)] font-bold text-sm">⊕</span>}
                                <h1 className="text-lg sm:text-2xl font-black font-mono tracking-tight text-[var(--text-primary)] m-0 truncate">
                                    {target.host}
                                </h1>
                                {isGroup ? (
                                    <span className="px-2.5 py-0.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-xs font-mono font-bold">
                                        GROUP
                                    </span>
                                ) : (
                                    target.type && <TypeBadge type={target.type} size="md" />
                                )}
                            </div>

                            {/* Meta subline */}
                            <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-[var(--text-muted)]">
                                {target.parent && (
                                    <Link
                                        href={`/dashboard/targets/${target.parent.id}`}
                                        className="hover:text-[var(--accent-primary)] transition-colors flex items-center gap-1 font-mono"
                                    >
                                        <span>⊕ {target.parent.name ?? target.parent.host}</span>
                                        <span>·</span>
                                    </Link>
                                )}
                                <span>Added {timeAgo(target.created_at)}</span>
                                {target.last_scanned_at && (
                                    <>
                                        <span>·</span>
                                        <span>Scanned {timeAgo(target.last_scanned_at)}</span>
                                    </>
                                )}
                                {target.stats?.last_scan_status && !isGroup && (
                                    <>
                                        <span>·</span>
                                        <StatusBadge status={target.stats.last_scan_status} />
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Actions Group */}
                    <div className="flex items-center gap-2.5 flex-wrap self-start lg:self-center">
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
                                className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                            >
                                <Pencil size={15} />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onDeleteClick}
                            title="Delete Target"
                            className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[var(--sev-critical-bg)] hover:bg-[var(--sev-critical)] text-[var(--sev-critical-text)] hover:text-white border border-[var(--sev-critical-border)] transition-all cursor-pointer shadow-2xs"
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

            {/* Premium Tab Navigation */}
            <div className="border-t border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 overflow-x-auto scrollbar-none flex items-end gap-0.5">
                <style>{`
                    @media (prefers-reduced-motion: no-preference) {
                        .ptk-tab-indicator {
                            transition: width 0.2s cubic-bezier(0.4,0,0.2,1), opacity 0.2s ease;
                        }
                    }
                    .ptk-tab-btn {
                        transition: color 0.15s ease, background-color 0.15s ease;
                    }
                    .ptk-tab-btn:hover .ptk-tab-label {
                        opacity: 1;
                    }
                `}</style>
                {tabs.map(t => {
                    const isActive = activeTab === t.key;
                    return (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => onTabChange(t.key)}
                            className={`ptk-tab-btn flex-1 relative inline-flex items-center justify-center gap-1.5 min-w-0 px-2 pt-2.5 pb-2 cursor-pointer border-0 bg-transparent group ${
                                isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                            }`}
                        >
                            {/* Label */}
                            <span className={`truncate text-[11px] font-bold tracking-wide whitespace-nowrap ${isActive ? '' : 'group-hover:text-[var(--text-primary)]'}`}>
                                {t.label}
                            </span>

                            {/* Badge */}
                            {t.badge !== undefined && t.badge > 0 && (
                                <span className={`shrink-0 min-w-[18px] text-center px-1 py-px rounded-full text-[9px] font-black font-mono leading-tight ${
                                    isActive
                                        ? 'bg-[var(--accent-primary)] text-white'
                                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)] group-hover:border-[var(--border-strong)] group-hover:text-[var(--text-primary)]'
                                }`}>
                                    {t.badge}
                                </span>
                            )}

                            {/* Active underline indicator */}
                            <span
                                className="ptk-tab-indicator absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 rounded-t-full bg-[var(--accent-primary)]"
                                style={{ width: isActive ? '70%' : '0%', opacity: isActive ? 1 : 0 }}
                            />
                        </button>
                    );
                })}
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