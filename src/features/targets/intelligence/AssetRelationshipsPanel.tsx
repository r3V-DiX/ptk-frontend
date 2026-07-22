'use client';
// AssetRelationshipsPanel.tsx — Phase 8: Asset Relationships
// Shows parent asset, children, siblings with activity indicators and recent scan count.

import React from 'react';
import Link from 'next/link';
import { Network, ChevronRight } from 'lucide-react';
import type { AssetIntelligenceProfile, AssetRelationship } from './types';

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
};

// ── Relationship link row ─────────────────────────────────────────────────────

function RelationLink({ rel, variant = 'default' }: { rel: AssetRelationship; variant?: 'parent' | 'default' }) {
    const isParent = variant === 'parent';
    return (
        <Link
            href={`/dashboard/targets/${rel.id}`}
            style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
                borderRadius: 'var(--radius-sm)', textDecoration: 'none',
                border: '1px solid var(--border-default)',
                backgroundColor: isParent ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                transition: 'all 0.12s',
            }}
            onMouseEnter={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = 'var(--accent-primary)';
                el.style.backgroundColor = 'var(--accent-subtle)';
            }}
            onMouseLeave={e => {
                const el = e.currentTarget as HTMLElement;
                el.style.borderColor = 'var(--border-default)';
                el.style.backgroundColor = isParent ? 'var(--accent-subtle)' : 'var(--bg-elevated)';
            }}>
            {isParent && (
                <span style={{ fontSize: 10, color: 'var(--accent-primary)', flexShrink: 0 }}>⊕</span>
            )}
            <span style={{ flex: 1, fontSize: 12, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {rel.name ?? rel.host}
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
            <ChevronRight size={10} color="var(--text-faint)" style={{ flexShrink: 0 }} />
        </Link>
    );
}

// ── Section ───────────────────────────────────────────────────────────────────

function RelSection({ label, count, children }: { label: string; count?: number; children: React.ReactNode }) {
    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7 }}>
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                    {label}
                </span>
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

// ── Recent scans summary ──────────────────────────────────────────────────────

function RecentScansChips({ intel }: { intel: AssetIntelligenceProfile }) {
    const recent = intel.recent_scans.slice(0, 5);
    if (!recent.length) return null;

    const STATUS_COLOR: Record<string, string> = {
        completed: 'var(--status-success)',
        failed:    'var(--sev-critical-text)',
        running:   'var(--accent-primary)',
        queued:    'var(--text-muted)',
        cancelled: 'var(--text-muted)',
    };

    return (
        <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7 }}>
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                    Recent Scans
                </span>
                <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    {intel.total_scans} total
                </span>
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {recent.map(s => (
                    <Link key={s.id} href={`/dashboard/scans/${s.id}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '3px 8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', textDecoration: 'none', transition: 'border-color 0.12s' }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)')}>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: STATUS_COLOR[s.status] ?? 'var(--text-muted)', flexShrink: 0 }} />
                        <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            {s.tools.slice(0, 2).join(', ')}{s.tools.length > 2 ? ` +${s.tools.length - 2}` : ''}
                        </span>
                        {s.findings_count > 0 && (
                            <span style={{ fontSize: 9, color: 'var(--sev-high-text)', fontWeight: 700 }}>{s.findings_count}</span>
                        )}
                    </Link>
                ))}
            </div>
        </div>
    );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface Props {
    intel: AssetIntelligenceProfile;
}

export function AssetRelationshipsPanel({ intel }: Props) {
    const { relationships } = intel;
    const hasRelations = relationships.parent ||
        relationships.children.length > 0 ||
        relationships.siblings.length > 0;

    if (!hasRelations && intel.recent_scans.length === 0) return null;

    const totalRelations = (relationships.parent ? 1 : 0) + relationships.children.length + relationships.siblings.length;

    return (
        <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                <Network size={12} color="var(--accent-primary)" />
                <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                    Relationships
                </span>
                {totalRelations > 0 && (
                    <span style={{ fontSize: 9, padding: '1px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-primary-muted)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)' }}>
                        {totalRelations}
                    </span>
                )}
            </div>

            <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>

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
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {relationships.siblings.slice(0, 8).map(s => (
                                <Link key={s.id} href={`/dashboard/targets/${s.id}`}
                                    style={{ fontSize: 11, padding: '3px 9px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', textDecoration: 'none', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', transition: 'border-color 0.12s' }}
                                    onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)')}
                                    onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)')}>
                                    {s.host}
                                </Link>
                            ))}
                            {relationships.siblings.length > 8 && (
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '3px 4px' }}>+{relationships.siblings.length - 8} more</span>
                            )}
                        </div>
                    </RelSection>
                )}

                {intel.recent_scans.length > 0 && (
                    <RecentScansChips intel={intel} />
                )}

            </div>
        </div>
    );
}
