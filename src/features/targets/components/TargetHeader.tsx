'use client';
// src/features/targets/components/TargetHeader.tsx

import React from 'react';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { ScanButton } from '@/app/dashboard/targets/[id]/ScanButton';
import StatusBadge from '@/components/ui/StatusBadge';
import TagPill from '@/components/ui/TagPill';
import TypeBadge from '@/components/targets/TypeBadge';
import { timeAgo } from '@/lib/utils/time';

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

export type Tab = 'overview' | 'subdomains' | 'findings' | 'scans' | 'surface' | 'intelligence' | 'risk' | 'timeline' | 'ai-summary';

export interface TabDef {
    key: Tab;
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
        <div style={card({ position: 'relative' })}>
            {/* ── Header body ── */}
            <div style={{ padding: '12px 16px 10px', display: 'flex', flexDirection: 'column', gap: 8 }}>

                {/* Row 1: host + grade badge + actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {/* Grade badge + sparkline */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                        <div style={{
                            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                            width: 48, height: 48, borderRadius: 'var(--radius-sm)',
                            backgroundColor: gradeBg, border: `1.5px solid ${gradeColor}50`,
                        }}>
                            <span style={{ fontSize: 22, fontWeight: 800, color: gradeColor, lineHeight: 1, fontFamily: 'var(--font-sans)' }}>{grade}</span>
                            <span style={{ fontSize: 9, color: gradeColor, opacity: 0.75, fontFamily: 'var(--font-sans)' }}>{score ?? '—'}</span>
                        </div>
                        {target.score_history && target.score_history.length >= 2 && (
                            <ScoreSparkline data={target.score_history} color={gradeColor} />
                        )}
                    </div>

                    {/* Host name — fills available space, truncates */}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                        {isGroup && <span style={{ color: 'var(--accent-primary)', fontSize: 12, flexShrink: 0 }}>⊕</span>}
                        <h1 style={{
                            fontSize: 15, fontWeight: 700,
                            color: 'var(--text-primary)', margin: 0,
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            letterSpacing: '-0.02em', fontFamily: 'var(--font-mono)',
                        }}>
                            {target.host}
                        </h1>
                        {isGroup && (
                            <span style={{ fontSize: 9, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
                                GROUP
                            </span>
                        )}
                        {target.type && !isGroup && <TypeBadge type={target.type} size="sm" />}
                    </div>

                    {/* Action buttons — always right, never wrap */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        <ScanButton
                            targetHost={target.host}
                            targetId={target.id}
                            isGroup={isGroup}
                            childHosts={(target.children ?? []).map(c => c.host)}
                            childCount={target.children?.length ?? target.stats?.child_count ?? 0}
                            defaultPreset={target.default_preset ?? null}
                            onPresetSaved={onPresetSaved}
                        />
                        {onEditClick && (
                            <button
                                onClick={onEditClick}
                                title="Edit"
                                style={{
                                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                    width: 28, height: 28, fontSize: 12,
                                    color: 'var(--text-faint)', backgroundColor: 'transparent',
                                    border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                    cursor: 'pointer', transition: 'all 0.15s', flexShrink: 0,
                                }}
                                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--accent-primary)'; el.style.borderColor = 'var(--accent-primary)'; el.style.backgroundColor = 'var(--accent-primary-muted)'; }}
                                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-faint)'; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'transparent'; }}>
                                <Pencil size={12} />
                            </button>
                        )}
                        <button
                            onClick={onDeleteClick}
                            title="Delete"
                            style={{
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                width: 28, height: 28, fontSize: 12,
                                color: 'var(--text-faint)', backgroundColor: 'transparent',
                                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                cursor: 'pointer', transition: 'all 0.15s', flexShrink: 0, fontFamily: 'var(--font-sans)',
                            }}
                            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--sev-high-text)'; el.style.borderColor = 'var(--sev-high-border)'; el.style.backgroundColor = 'var(--sev-high-bg)'; }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-faint)'; el.style.borderColor = 'var(--border-default)'; el.style.backgroundColor = 'transparent'; }}>
                            ✕
                        </button>
                    </div>
                </div>

                {/* Row 2: tags (if any) */}
                {target.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {target.tags.map(t => <TagPill key={t} tag={t} />)}
                    </div>
                )}

                {/* Row 3: meta — single line, truncates, no wrap */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, overflow: 'hidden' }}>
                    {target.parent && (
                        <>
                            <Link href={`/dashboard/targets/${target.parent.id}`}
                                onClick={e => e.stopPropagation()}
                                style={{ fontSize: 12, color: 'var(--text-muted)', textDecoration: 'none', flexShrink: 0, fontFamily: 'var(--font-sans)' }}
                                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}>
                                ⊕ {target.parent.name ?? target.parent.host}
                            </Link>
                            <span style={{ fontSize: 12, color: 'var(--text-faint)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>·</span>
                        </>
                    )}
                    {/* All meta on one truncating line */}
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>
                        Added {timeAgo(target.created_at)}
                        {target.last_scanned_at && ` · Scanned ${timeAgo(target.last_scanned_at)}`}
                    </span>
                    {target.stats?.last_scan_status && !isGroup && (
                        <div style={{ flexShrink: 0 }}>
                            <StatusBadge status={target.stats.last_scan_status} />
                        </div>
                    )}
                </div>
            </div>

            {/* ── Tab bar — scrollable with fade affordance ── */}
            <div style={{ position: 'relative' }}>
                <div style={{
                    display: 'flex',
                    borderTop: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-card)',
                    overflowX: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none' as React.CSSProperties['msOverflowStyle'],
                }}>
                    {tabs.map(t => (
                        <button
                            key={t.key}
                            onClick={() => onTabChange(t.key)}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                padding: '10px 14px',
                                fontSize: 12,
                                fontWeight: activeTab === t.key ? 600 : 500,
                                color: activeTab === t.key ? 'var(--accent-primary)' : 'var(--text-muted)',
                                backgroundColor: 'transparent',
                                border: 'none',
                                borderBottom: `2px solid ${activeTab === t.key ? 'var(--accent-primary)' : 'transparent'}`,
                                cursor: 'pointer',
                                transition: 'all 0.15s',
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                                minHeight: 40,
                                fontFamily: 'var(--font-sans)',
                            }}
                            onMouseEnter={e => {
                                if (activeTab !== t.key)
                                    (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
                            }}
                            onMouseLeave={e => {
                                if (activeTab !== t.key)
                                    (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
                            }}
                        >
                            {t.label}
                            {t.badge !== undefined && t.badge > 0 && (
                                <span style={{
                                    fontSize: 9,
                                    fontWeight: 600,
                                    padding: '1px 6px',
                                    borderRadius: 'var(--radius-pill)',
                                    color: activeTab === t.key ? 'var(--accent-primary)' : 'var(--text-muted)',
                                    backgroundColor: activeTab === t.key ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
                                    border: `1px solid ${activeTab === t.key ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                                    fontFamily: 'var(--font-sans)',
                                }}>
                                    {t.badge}
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                {/* Fade indicator */}
                <div style={{
                    position: 'absolute',
                    right: 0,
                    top: 0,
                    bottom: 0,
                    width: 28,
                    background: 'linear-gradient(to right, transparent, var(--bg-card))',
                    pointerEvents: 'none',
                }} />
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