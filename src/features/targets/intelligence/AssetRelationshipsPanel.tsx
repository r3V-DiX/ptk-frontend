'use client';
// AssetRelationshipsPanel.tsx — Phase 8: Asset Relationships
// Shows parent asset, children, siblings with activity indicators and recent scans.
// Presented as clean link rows with a restrained hover shift.

import React from 'react';
import Link from 'next/link';
import { Network, ChevronRight } from 'lucide-react';
import { safeText } from './safe-text';
import { staggerIn } from '@/lib/animations';
import type { AssetIntelligenceProfile, AssetRelationship } from './types';

const rowBase = 'group flex items-center justify-between gap-3.5 px-4 py-3.5 rounded-2xl no-underline transition-all hover:translate-x-1 motion-reduce:hover:translate-x-0 hover:bg-[var(--accent-subtle)]';

// ── Relationship link row ─────────────────────────────────────────────────────

function RelationLink({ rel, variant = 'default' }: { rel: AssetRelationship; variant?: 'parent' | 'default' }) {
    const isParent = variant === 'parent';
    return (
        <Link
            href={`/dashboard/targets/${rel.id}`}
            className={`${rowBase} ${isParent ? 'bg-[var(--accent-subtle)]' : 'bg-[var(--bg-elevated)]'}`}>
            {isParent && (
                <span aria-hidden="true" style={{ fontSize: 10, color: 'var(--accent-primary)', flexShrink: 0 }}>⊕</span>
            )}
            <span style={{ flex: 1, fontSize: 12, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {safeText(rel.name ?? rel.host)}
            </span>
            {rel.is_active === false && (
                <span style={{ fontSize: 8, fontWeight: 600, padding: '1px 4px', borderRadius: 3, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                    INACTIVE
                </span>
            )}
            {rel.type === 'child' && (
                <span style={{ fontSize: 8, fontWeight: 600, padding: '1px 4px', borderRadius: 3, backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', color: 'var(--accent-primary)' }}>
                    {rel.type.toUpperCase()}
                </span>
            )}
            <ChevronRight size={12} aria-hidden="true" className="shrink-0 text-[var(--text-faint)] transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 group-hover:text-[var(--accent-primary)]" />
        </Link>
    );
}

// ── Section ───────────────────────────────────────────────────────────────────

function RelSection({ label, count, children }: { label: string; count?: number | string; children: React.ReactNode }) {
    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <h4 style={{ margin: 0, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                    {label}
                </h4>
                {count !== undefined && (
                    <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                        {count}
                    </span>
                )}
            </div>
            {children}
        </div>
    );
}

// ── Recent scans (rows) ───────────────────────────────────────────────────────

const STATUS_COLOR: Record<string, string> = {
    completed: 'var(--status-success)',
    failed:    'var(--sev-critical-text)',
    running:   'var(--accent-primary)',
    queued:    'var(--text-muted)',
    cancelled: 'var(--text-muted)',
};

const RECENT_SCAN_ROWS = 5;

function RecentScansRows({ intel, onViewAllScans, wide }: { intel: AssetIntelligenceProfile; onViewAllScans?: () => void; wide: boolean }) {
    const recent = intel.recent_scans.slice(0, RECENT_SCAN_ROWS);
    if (!recent.length) return null;
    const hasMore = intel.total_scans > recent.length;

    return (
        <RelSection label="Recent Scans">
            <ul className={wide ? 'md:grid-cols-2' : ''} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>
                {recent.map((s, i) => {
                    const tools = `${s.tools.slice(0, 2).map(t => safeText(t, 40)).join(', ')}${s.tools.length > 2 ? ` +${s.tools.length - 2}` : ''}`;
                    return (
                        <li key={s.id} style={staggerIn(i, 'slide-up', 50)}>
                            <Link href={`/dashboard/scans/${s.id}`} className={`${rowBase} bg-[var(--bg-elevated)]`}>
                                <span className="flex items-center gap-3 min-w-0">
                                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: STATUS_COLOR[s.status] ?? 'var(--text-muted)', flexShrink: 0 }} />
                                    <span className="sr-only">{safeText(s.status, 20)}</span>
                                    <span title={safeText(s.status, 20)} style={{ minWidth: 0, fontSize: 12.5, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {tools}
                                    </span>
                                </span>
                                <span className="flex items-center gap-2.5 shrink-0">
                                    {s.findings_count > 0
                                        ? <span className="font-mono tabular-nums" style={{ fontSize: 12.5, color: 'var(--sev-high-text)', fontWeight: 700 }}>{s.findings_count}</span>
                                        : <span aria-hidden="true" className="font-mono" style={{ fontSize: 12.5, color: 'var(--text-faint)' }}>–</span>}
                                    <ChevronRight size={14} aria-hidden="true" className="text-[var(--text-faint)] transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 group-hover:text-[var(--accent-primary)]" />
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
            {hasMore && onViewAllScans && (
                <button type="button" onClick={onViewAllScans}
                    className="mt-3 text-[13px] font-semibold cursor-pointer transition-opacity hover:opacity-70"
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                    View all scans →
                </button>
            )}
        </RelSection>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    intel: AssetIntelligenceProfile;
    /** Opens the Scans & Timeline tab (shown as "View all scans →" when more scans exist than are listed). */
    onViewAllScans?: () => void;
}

export function AssetRelationshipsPanel({ intel, onViewAllScans }: Props) {
    const { relationships } = intel;
    const hasRelations = Boolean(relationships.parent) ||
        relationships.children.length > 0 ||
        relationships.siblings.length > 0;

    if (!hasRelations && intel.recent_scans.length === 0) return null;

    const totalRelations = (relationships.parent ? 1 : 0) + relationships.children.length + relationships.siblings.length;

    return (
        <section aria-label="Relationships" className="w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '24px 28px 4px' }}>
                <Network size={13} color="var(--accent-primary)" aria-hidden="true" />
                <h3 style={{ margin: 0, fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                    Relationships
                </h3>
                {totalRelations > 0 && (
                    <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}>
                        {totalRelations}
                    </span>
                )}
            </div>

            <div className={`grid gap-8 items-start ${hasRelations && intel.recent_scans.length > 0 ? 'lg:grid-cols-2' : ''}`}
                style={{ padding: '14px 28px 26px', maxHeight: 440, overflowY: 'auto' }}>

                {hasRelations && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
                        {relationships.parent && (
                            <RelSection label="Parent Group">
                                <RelationLink rel={relationships.parent} variant="parent" />
                            </RelSection>
                        )}

                        {relationships.children.length > 0 && (
                            <RelSection label="Child Assets" count={relationships.children.length}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    {relationships.children.slice(0, 10).map(c => (
                                        <RelationLink key={c.id} rel={c} />
                                    ))}
                                    {relationships.children.length > 10 && (
                                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0', textAlign: 'center' }}>
                                            +{relationships.children.length - 10} more children
                                        </p>
                                    )}
                                </div>
                            </RelSection>
                        )}

                        {relationships.siblings.length > 0 && (
                            <RelSection label="Sibling Assets" count={relationships.siblings.length}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    {relationships.siblings.slice(0, 8).map(s => (
                                        <Link key={s.id} href={`/dashboard/targets/${s.id}`}
                                            className={`${rowBase} bg-[var(--bg-elevated)]`}>
                                            <span style={{ flex: 1, minWidth: 0, fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {safeText(s.host)}
                                            </span>
                                            <ChevronRight size={12} aria-hidden="true" className="shrink-0 text-[var(--text-faint)] transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 group-hover:text-[var(--accent-primary)]" />
                                        </Link>
                                    ))}
                                    {relationships.siblings.length > 8 && (
                                        <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '3px 4px' }}>+{relationships.siblings.length - 8} more</span>
                                    )}
                                </div>
                            </RelSection>
                        )}
                    </div>
                )}

                {intel.recent_scans.length > 0 && (
                    <div style={{ minWidth: 0 }}>
                        <RecentScansRows intel={intel} onViewAllScans={onViewAllScans} wide={!hasRelations} />
                    </div>
                )}

            </div>
        </section>
    );
}
