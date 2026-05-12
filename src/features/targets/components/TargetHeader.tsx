'use client';
// src/features/targets/components/TargetHeader.tsx

import React from 'react';
import Link from 'next/link';
import { ScanButton } from '@/app/dashboard/targets/[id]/ScanButton';
import StatusBadge from '@/components/ui/StatusBadge';
import TagPill from '@/components/ui/TagPill';
import TypeBadge from '@/components/targets/TypeBadge';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function scoreColor(s: number): string {
    if (s >= 80) return 'var(--accent-primary)';
    if (s >= 60) return 'var(--sev-medium-text)';
    return 'var(--sev-high-text)';
}

function timeAgo(d: string | null): string {
    if (!d) return '—';
    const diff = Date.now() - new Date(d).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1)  return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
}

export type Tab = 'overview' | 'subdomains' | 'findings' | 'scans' | 'surface';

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
    onPresetSaved: (preset: string) => void;
}

// PATCH — src/features/targets/components/TargetHeader.tsx
// Replace the entire TargetHeader function (not the file, just the component)

export function TargetHeader({
    target,
    tabs,
    activeTab,
    onTabChange,
    onDeleteClick,
    onPresetSaved,
}: TargetHeaderProps) {
    const score   = Math.round(target.stats?.score ?? 100);
    const isGroup = target.is_group;
    const _scoreColor = scoreColor(score);

    return (
        <div style={card({ position: 'relative' })}>
            {/* ── Header body ── */}
            <div style={{ padding: '12px 16px 10px', display: 'flex', flexDirection: 'column', gap: 8 }}>

                {/* Row 1: host + badges + actions — all on one line */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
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
                    msOverflowStyle: 'none' as any,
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