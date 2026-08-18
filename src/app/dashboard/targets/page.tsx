'use client';

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { Search, Plus, Upload, Play, Trash2, ChevronDown, ChevronRight, X, AlertTriangle, Crosshair, Globe, Sparkles, Layers, FileSpreadsheet, ArrowRight } from 'lucide-react';
import type { ApiTarget } from './shared';
import { riskMeta, timeAgo } from './shared';
import TypeBadge from '@/components/targets/TypeBadge';
import BulkImportModal from '@/components/targets/BulkImportModal';
import AddInventoryModal from '@/components/targets/AddInventoryModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { PersonalEmptyState } from '@/components/shell/PersonalEmptyState';

type TabKey = 'all' | 'groups';
type SortKey = 'host' | 'risk' | 'findings' | 'lastScanned';
type SortDir = 'asc' | 'desc';

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: '#22C55E', bg: 'rgba(34,197,94,0.10)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59,130,246,0.10)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245,158,11,0.10)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234,88,12,0.10)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220,38,38,0.10)' };
}

function StatsStrip({ targets }: { targets: ApiTarget[] }) {
    const real = targets.filter(t => !t.is_group);
    const totalAssets = real.length;
    const atRisk = real.filter(t => t.stats?.score != null && t.stats.score < 65).length;
    const critHigh = real.reduce((s, t) =>
        s + (t.stats?.open_by_severity?.critical ?? 0) + (t.stats?.open_by_severity?.high ?? 0), 0);
    const scanned = real.filter(t => t.stats?.score != null);
    const avgScore = scanned.length > 0
        ? Math.round(scanned.reduce((s, t) => s + t.stats!.score!, 0) / scanned.length)
        : null;
    const gradeInfo = avgScore != null ? scoreToGrade(avgScore) : null;

    const cards = [
        { label: 'Total Assets', value: String(totalAssets), color: 'var(--text-primary)', sub: `${targets.filter(t => t.is_group).length} groups` },
        { label: 'At Risk', value: String(atRisk), color: atRisk > 0 ? 'var(--sev-high)' : 'var(--text-muted)', sub: 'grade C or below' },
        { label: 'Critical + High', value: String(critHigh), color: critHigh > 0 ? 'var(--sev-critical)' : 'var(--text-muted)', sub: 'open findings' },
        { label: 'Portfolio Grade', value: gradeInfo?.grade ?? '—', color: gradeInfo?.color ?? 'var(--text-muted)', sub: avgScore != null ? `avg score ${avgScore}` : 'no scans yet' },
    ];

    return (
        <div className="tgt-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, padding: '14px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            {cards.map(c => (
                <div key={c.label} style={{
                    padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                }}>
                    <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '0 0 4px', fontFamily: 'var(--font-sans)' }}>{c.label}</p>
                    <p style={{ fontSize: 22, fontWeight: 700, color: c.color, margin: 0, fontFamily: 'var(--font-sans)', lineHeight: 1 }}>{c.value}</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '3px 0 0', fontFamily: 'var(--font-sans)' }}>{c.sub}</p>
                </div>
            ))}
        </div>
    );
}

function FilterBar({
    search, onSearch, typeFilter, onTypeFilter, riskFilter, onRiskFilter,
}: {
    search: string; onSearch: (v: string) => void;
    typeFilter: string; onTypeFilter: (v: string) => void;
    riskFilter: string; onRiskFilter: (v: string) => void;
}) {
    const [focused, setFocused] = useState(false);

    return (
        <div className="tgt-filterbar" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0' }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input
                    id="tgt-search-input"
                    name="targetSearch"
                    value={search}
                    onChange={e => onSearch(e.target.value)}
                    placeholder="Search targets..."
                    aria-label="Search targets"
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    style={{
                        width: '100%', height: 34, padding: '0 32px 0 32px',
                        backgroundColor: 'var(--bg-elevated)',
                        border: `1px solid ${focused ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                        borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                        fontSize: 12, outline: 'none', transition: 'border-color 0.15s',
                        fontFamily: 'var(--font-sans)',
                    }}
                />
                {search && (
                    <button onClick={() => onSearch('')} aria-label="Clear search" style={{
                        position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex',
                    }}>
                        <X size={12} />
                    </button>
                )}
            </div>

            <label htmlFor="tgt-filter-type" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap' }}>Filter by type</label>
            <select id="tgt-filter-type" value={typeFilter} onChange={e => onTypeFilter(e.target.value)} style={{
                height: 34, padding: '0 10px', fontSize: 12, fontFamily: 'var(--font-sans)',
                backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', cursor: 'pointer', outline: 'none',
            }}>
                <option value="">All Types</option>
                <option value="domain">Domain</option>
                <option value="subdomain">Subdomain</option>
                <option value="ip">IP</option>
                <option value="url">URL</option>
                <option value="cidr">CIDR</option>
            </select>

            <label htmlFor="tgt-filter-risk" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap' }}>Filter by risk</label>
            <select id="tgt-filter-risk" value={riskFilter} onChange={e => onRiskFilter(e.target.value)} style={{
                height: 34, padding: '0 10px', fontSize: 12, fontFamily: 'var(--font-sans)',
                backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', cursor: 'pointer', outline: 'none',
            }}>
                <option value="">All Risk</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
                <option value="clean">Clean</option>
            </select>
        </div>
    );
}

function MultiSelectBar({
    count, onDelete, onClear,
}: {
    count: number; onDelete: () => void; onClear: () => void;
}) {
    if (count === 0) return null;
    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '8px 14px', marginBottom: 8,
            backgroundColor: 'var(--accent-primary-muted)',
            border: '1px solid var(--accent-primary)',
            borderRadius: 'var(--radius-sm)',
        }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                {count} selected
            </span>
            <button onClick={onDelete} style={{
                display: 'flex', alignItems: 'center', gap: 4,
                padding: '4px 10px', fontSize: 11, fontWeight: 500,
                color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)',
                border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)',
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
            }}>
                <Trash2 size={11} /> Delete
            </button>
            <button onClick={onClear} style={{
                padding: '4px 10px', fontSize: 11, fontWeight: 500,
                color: 'var(--text-muted)', backgroundColor: 'transparent',
                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
            }}>
                Clear
            </button>
        </div>
    );
}

function SortHeader({
    label, sortKey, currentSort, currentDir, onSort,
}: {
    label: string; sortKey: SortKey; currentSort: SortKey; currentDir: SortDir; onSort: (k: SortKey) => void;
}) {
    const active = currentSort === sortKey;
    return (
        <button onClick={() => onSort(sortKey)} style={{
            display: 'flex', alignItems: 'center', gap: 3,
            background: 'none', border: 'none', cursor: 'pointer', padding: 0,
            color: active ? 'var(--text-primary)' : 'var(--text-muted)',
            fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em',
            fontFamily: 'var(--font-sans)',
        }}>
            {label}
            {active && (
                <span style={{ fontSize: 8 }}>{currentDir === 'asc' ? '▲' : '▼'}</span>
            )}
        </button>
    );
}

function SeverityBar({ crit, high, med, low }: { crit: number; high: number; med: number; low: number }) {
    const total = crit + high + med + low;
    if (total === 0) return <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>;
    const segs = [
        { val: crit, color: 'var(--sev-critical)' },
        { val: high, color: 'var(--sev-high)' },
        { val: med,  color: 'var(--sev-medium)' },
        { val: low,  color: 'var(--sev-low)' },
    ].filter(s => s.val > 0);
    return (
        <div title={`C${crit} H${high} M${med} L${low}`} style={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
            <div style={{ display: 'flex', height: 5, borderRadius: 3, overflow: 'hidden', gap: 1 }}>
                {segs.map((s, i) => (
                    <div key={i} style={{ flex: s.val / total, backgroundColor: s.color, minWidth: 3 }} />
                ))}
            </div>
            <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{total} open</span>
        </div>
    );
}

function TargetRow({
    target, selected, onSelect, onClick, onDelete,
}: {
    target: ApiTarget; selected: boolean; onSelect: (id: string) => void; onClick: (id: string) => void; onDelete: (id: string) => void;
}) {
    const [hover, setHover] = useState(false);
    const rawScore = target.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const crit = target.stats?.open_by_severity?.critical ?? 0;
    const high = target.stats?.open_by_severity?.high ?? 0;
    const med  = target.stats?.open_by_severity?.medium ?? 0;
    const low  = target.stats?.open_by_severity?.low ?? 0;

    return (
        <div
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onClick={() => onClick(target.id)}
            className="tgt-tbl-row"
            style={{
                display: 'grid',
                gridTemplateColumns: '32px 1fr 70px 110px 120px 80px',
                alignItems: 'center',
                gap: 8,
                padding: '9px 14px 9px 11px',
                cursor: 'pointer',
                backgroundColor: selected ? 'var(--accent-primary-muted)' : hover ? 'var(--bg-elevated)' : 'transparent',
                borderBottom: '1px solid var(--border-subtle)',
                borderLeft: `3px solid ${accentColor}`,
                transition: 'background 0.1s',
            }}>
            {/* Checkbox */}
            <div onClick={e => { e.stopPropagation(); onSelect(target.id); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{
                    width: 16, height: 16, borderRadius: 'var(--radius-sm)',
                    border: `1.5px solid ${selected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                    backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.12s', cursor: 'pointer',
                }}>
                    {selected && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5l2.5 2.5L8 3" stroke="var(--text-inverse)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    )}
                </div>
            </div>

            {/* Host + type */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, overflow: 'hidden' }}>
                <span style={{
                    fontSize: 12, fontWeight: 500, color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)', overflow: 'hidden',
                    textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {target.host}
                </span>
                {target.type && <TypeBadge type={target.type} size="sm" />}
                {target.name && (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>
                        {target.name}
                    </span>
                )}
            </div>

            {/* Grade box */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                width: 46, height: 40, borderRadius: 'var(--radius-sm)',
                backgroundColor: gradeBg, border: `1px solid ${gradeColor}40` }}>
                <span style={{ fontSize: 20, fontWeight: 800, color: gradeColor, lineHeight: 1, fontFamily: 'var(--font-sans)' }}>{grade}</span>
                <span style={{ fontSize: 9, color: gradeColor, opacity: 0.7, fontFamily: 'var(--font-sans)' }}>{score ?? '—'}</span>
            </div>

            {/* Severity bar */}
            <div className="tgt-col-findings"><SeverityBar crit={crit} high={high} med={med} low={low} /></div>

            {/* Last scanned */}
            <span className="tgt-col-lastscan" style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                {timeAgo(target.last_scanned_at)}
            </span>

            {/* Scans count / delete action */}
            <div className="tgt-col-scans" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                {hover ? (
                    <button
                        onClick={e => { e.stopPropagation(); onDelete(target.id); }}
                        title={`Delete ${target.host}`}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 'var(--radius-sm)', background: 'none', border: '1px solid var(--border-default)', cursor: 'pointer', color: 'var(--danger)', transition: 'all 0.1s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--danger-dim)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--danger-border)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}
                    >
                        <Trash2 size={12} />
                    </button>
                ) : (
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {target.stats?.total_scans ?? 0} scan{(target.stats?.total_scans ?? 0) !== 1 ? 's' : ''}
                    </span>
                )}
            </div>
        </div>
    );
}

function GroupRow({
    group, items, expanded, onToggle, selected, onSelect, onClick, onSelectChild, selectedIds, onDeleteChild,
}: {
    group: ApiTarget; items: ApiTarget[]; expanded: boolean;
    onToggle: () => void; selected: boolean; onSelect: (id: string) => void;
    onClick: (id: string) => void; onSelectChild: (id: string) => void; selectedIds: Set<string>;
    onDeleteChild?: (id: string) => void;
}) {
    const [hover, setHover] = useState(false);
    const rawScore = group.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const childCount = items.length || group.stats?.child_count || 0;
    const crit = group.stats?.open_by_severity?.critical ?? 0;
    const high = group.stats?.open_by_severity?.high ?? 0;
    const med  = group.stats?.open_by_severity?.medium ?? 0;
    const low  = group.stats?.open_by_severity?.low ?? 0;

    return (
        <>
            <div
                onMouseEnter={() => setHover(true)}
                onMouseLeave={() => setHover(false)}
                className="tgt-tbl-row"
                style={{
                    display: 'grid',
                    gridTemplateColumns: '32px 1fr 70px 110px 120px 80px',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 14px 9px 11px',
                    cursor: 'pointer',
                    backgroundColor: selected ? 'var(--accent-primary-muted)' : hover ? 'var(--bg-elevated)' : 'transparent',
                    borderBottom: '1px solid var(--border-subtle)',
                    borderLeft: `3px solid ${accentColor}`,
                    transition: 'background 0.1s',
                }}>
                {/* Checkbox */}
                <div onClick={e => { e.stopPropagation(); onSelect(group.id); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{
                        width: 16, height: 16, borderRadius: 'var(--radius-sm)',
                        border: `1.5px solid ${selected ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                        backgroundColor: selected ? 'var(--accent-primary)' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all 0.12s', cursor: 'pointer',
                    }}>
                        {selected && (
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                <path d="M2 5l2.5 2.5L8 3" stroke="var(--text-inverse)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                    </div>
                </div>

                {/* Group host + expand */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }} onClick={() => onClick(group.id)}>
                    <button onClick={e => { e.stopPropagation(); onToggle(); }} style={{
                        background: 'none', border: 'none', cursor: 'pointer', padding: 2, display: 'flex',
                        color: 'var(--text-muted)',
                    }}>
                        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <span style={{
                        fontSize: 12, fontWeight: 600, color: 'var(--text-primary)',
                        fontFamily: 'var(--font-mono)', overflow: 'hidden',
                        textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                        {group.host}
                    </span>
                    <span style={{
                        fontSize: 9, fontWeight: 600, padding: '2px 6px', borderRadius: 'var(--radius-sm)',
                        color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
                        border: '1px solid var(--accent-primary)', fontFamily: 'var(--font-sans)', flexShrink: 0,
                    }}>
                        GROUP
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>
                        {childCount} asset{childCount !== 1 ? 's' : ''}
                    </span>
                </div>

                {/* Grade box */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    width: 46, height: 40, borderRadius: 'var(--radius-sm)',
                    backgroundColor: gradeBg, border: `1px solid ${gradeColor}40` }}>
                    <span style={{ fontSize: 20, fontWeight: 800, color: gradeColor, lineHeight: 1, fontFamily: 'var(--font-sans)' }}>{grade}</span>
                    <span style={{ fontSize: 9, color: gradeColor, opacity: 0.7, fontFamily: 'var(--font-sans)' }}>{score ?? '—'}</span>
                </div>

                {/* Severity bar */}
                <div className="tgt-col-findings"><SeverityBar crit={crit} high={high} med={med} low={low} /></div>

                {/* Last scanned */}
                <span className="tgt-col-lastscan" style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {timeAgo(group.last_scanned_at)}
                </span>

                {/* Scans */}
                <span className="tgt-col-scans" style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', textAlign: 'right' }}>
                    {group.stats?.total_scans ?? 0} scan{(group.stats?.total_scans ?? 0) !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Expanded children */}
            {expanded && items.map(child => (
                <div key={child.id} style={{ paddingLeft: 20 }}>
                    <TargetRow
                        target={child}
                        selected={selectedIds.has(child.id)}
                        onSelect={onSelectChild}
                        onClick={onClick}
                        onDelete={onDeleteChild ?? (() => {})}
                    />
                </div>
            ))}
        </>
    );
}

function ZeroState({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
    return (
        <div className="flex-1 w-full max-w-5xl mx-auto py-10 px-4 flex flex-col items-center justify-center">
            {/* Center Hero Banner */}
            <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-8 shadow-xs text-center relative overflow-hidden mb-8">
                <div className="relative z-10 max-w-xl mx-auto flex flex-col items-center">
                    <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-5 shadow-2xs">
                        <Crosshair size={30} strokeWidth={2.2} />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3 shadow-2xs">
                        <Sparkles size={12} className="text-[var(--accent-primary-text)]" />
                        <span>Attack Surface Inventory</span>
                    </div>
                    <h2 className="text-2xl font-black text-[var(--text-primary)] m-0 tracking-tight">
                        No Target Assets Configured
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2 mb-6 leading-relaxed">
                        Catalog your external assets, root domains, CIDR network subnets, and host endpoints to enable automated vulnerability scanning and perimeter tracking.
                    </p>
                    <div className="flex items-center justify-center flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={onAdd}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
                        >
                            <Plus size={14} strokeWidth={2.5} />
                            <span>Add Single Target</span>
                        </button>
                        <button
                            type="button"
                            onClick={onImport}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-xs"
                        >
                            <Upload size={14} />
                            <span>Bulk CSV/Text Import</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 3 Guidance Cards */}
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
                <div
                    onClick={onAdd}
                    className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-3 group-hover:scale-105 transition-transform">
                            <Globe size={18} />
                        </div>
                        <h3 className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            Root Domains &amp; Web Apps
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-relaxed m-0">
                            Track apex domains and web applications for sub-domain enumeration, DNS records, and SSL/TLS checks.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-primary-text)] mt-4">
                        Add Domain <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>

                <div
                    onClick={onAdd}
                    className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-3 group-hover:scale-105 transition-transform">
                            <Layers size={18} />
                        </div>
                        <h3 className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            CIDR IP Ranges &amp; Subnets
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-relaxed m-0">
                            Define network subnets (e.g. <span className="font-mono text-[var(--text-secondary)]">192.168.1.0/24</span>) to automatically discover and audit responsive hosts.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-primary-text)] mt-4">
                        Define Subnet <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>

                <div
                    onClick={onImport}
                    className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-9 h-9 rounded-lg bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-3 group-hover:scale-105 transition-transform">
                            <FileSpreadsheet size={18} />
                        </div>
                        <h3 className="text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            Bulk Asset Upload
                        </h3>
                        <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-relaxed m-0">
                            Paste hundreds of target hostnames, IP addresses, or upload raw discovery files in seconds.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-primary-text)] mt-4">
                        Import List <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>
            </div>
        </div>
    );
}

export default function TargetsPage() {
    const router = useRouter();
    const { success: toastSuccess, warning: toastWarning, error: toastError } = useToast();
    const { isPersonal } = usePersonalContext();

    const [apiTargets, setApiTargets] = useState<ApiTarget[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [tab, setTab] = useState<TabKey>('all');
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [riskFilter, setRiskFilter] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('risk');
    const [sortDir, setSortDir] = useState<SortDir>('asc');

    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [singleDeleteId, setSingleDeleteId] = useState<string | null>(null);
    const [singleDeleting, setSingleDeleting] = useState(false);
    const [singleDeleteError, setSingleDeleteError] = useState<string | null>(null);

    const [showInventory, setShowInventory] = useState(false);
    const [showBulk, setShowBulk] = useState(false);
    const [bulkInitialText, setBulkInitialText] = useState('');

    const [quickAddHost, setQuickAddHost] = useState('');
    const [quickAdding, setQuickAdding] = useState(false);
    const [quickAddError, setQuickAddError] = useState('');

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const fetchAll = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setError('');
        try {
            const res = await ptkClient.get('/api/v2/targets', { params: { limit: 200 } });
            const raw = res.data?.data ?? res.data;
            const items: ApiTarget[] = Array.isArray(raw) ? raw : (raw?.items ?? []);
            setApiTargets(items);
        } catch {
            setError('Failed to load targets');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
        intervalRef.current = setInterval(() => fetchAll(true), 60_000);
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [fetchAll]);

    // Expand all groups initially
    useEffect(() => {
        const groupIds = apiTargets.filter(t => t.is_group).map(t => t.id);
        if (groupIds.length > 0 && expandedGroups.size === 0) {
            setExpandedGroups(new Set(groupIds));
        }
    }, [apiTargets]);

    const groups = useMemo(() => apiTargets.filter(t => t.is_group), [apiTargets]);

    const childrenByGroup = useMemo(() => {
        const map: Record<string, ApiTarget[]> = {};
        apiTargets.forEach(t => {
            if (!t.is_group && t.parent_id) {
                if (!map[t.parent_id]) map[t.parent_id] = [];
                map[t.parent_id].push(t);
            }
        });
        return map;
    }, [apiTargets]);

    const filteredTargets = useMemo(() => {
        let list: ApiTarget[];

        if (tab === 'groups') {
            list = apiTargets.filter(t => t.is_group);
        } else {
            list = apiTargets;
        }

        const q = search.trim().toLowerCase();
        if (q) {
            list = list.filter(t =>
                t.host.toLowerCase().includes(q) ||
                t.name?.toLowerCase().includes(q) ||
                t.tags?.some(tag => tag.toLowerCase().includes(q))
            );
        }

        if (typeFilter) {
            list = list.filter(t => t.type === typeFilter || t.is_group);
        }

        if (riskFilter) {
            list = list.filter(t => {
                if (t.stats?.score == null) return false;
                const { label } = riskMeta(t.stats.score);
                return label.toLowerCase() === riskFilter;
            });
        }

        return list;
    }, [apiTargets, tab, search, typeFilter, riskFilter]);

    const sortedTargets = useMemo(() => {
        const sorted = [...filteredTargets];
        sorted.sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case 'host': cmp = a.host.localeCompare(b.host); break;
                case 'risk': cmp = (a.stats?.score ?? -1) - (b.stats?.score ?? -1); break;
                case 'findings': cmp = (b.stats?.open_findings ?? 0) - (a.stats?.open_findings ?? 0); break;
                case 'lastScanned': {
                    const aTime = a.last_scanned_at ? new Date(a.last_scanned_at).getTime() : 0;
                    const bTime = b.last_scanned_at ? new Date(b.last_scanned_at).getTime() : 0;
                    cmp = bTime - aTime;
                    break;
                }
            }
            return sortDir === 'desc' ? -cmp : cmp;
        });
        return sorted;
    }, [filteredTargets, sortKey, sortDir]);

    const handleSort = useCallback((key: SortKey) => {
        if (sortKey === key) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDir('asc');
        }
    }, [sortKey]);

    const toggleSelect = useCallback((id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    const toggleGroup = useCallback((id: string) => {
        setExpandedGroups(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    const handleCreated = useCallback((t: ApiTarget | ApiTarget[]) => {
        const targets = Array.isArray(t) ? t : [t];
        setApiTargets(prev => [...targets, ...prev]);
        if (targets.length === 1) {
            toastSuccess('Target added', `${targets[0].host} added to your inventory.`);
        } else {
            toastSuccess('Targets added', `${targets.length} targets added to your inventory.`);
        }
    }, [toastSuccess]);

    const handleDeleted = useCallback((ids: string[]) => {
        setApiTargets(prev => prev.filter(t => !ids.includes(t.id)));
        setSelectedIds(new Set());
    }, []);

    const handleBulkDelete = async () => {
        setBulkDeleting(true);
        try {
            const ids = Array.from(selectedIds);
            const results = await Promise.allSettled(ids.map(id => ptkClient.delete(`/api/v2/targets/${id}`)));
            const succeeded = ids.filter((_, i) => results[i].status === 'fulfilled');
            const failCount = ids.length - succeeded.length;
            if (succeeded.length > 0) handleDeleted(succeeded);
            if (failCount > 0) {
                fetchAll(true);
                if (succeeded.length === 0) {
                    toastError('Delete failed', `Failed to delete ${failCount} target${failCount !== 1 ? 's' : ''}.`);
                } else {
                    toastWarning('Partial delete', `${succeeded.length} deleted, ${failCount} failed to delete.`);
                }
            } else if (succeeded.length > 0) {
                toastSuccess('Targets deleted', `${succeeded.length} target${succeeded.length !== 1 ? 's' : ''} removed.`);
            }
        } finally {
            setBulkDeleting(false);
            setBulkDeleteConfirm(false);
        }
    };

    const handleSingleDelete = async () => {
        if (!singleDeleteId || singleDeleting) return;
        setSingleDeleteError(null);
        setSingleDeleting(true);
        try {
            await ptkClient.delete(`/api/v2/targets/${singleDeleteId}`);
            handleDeleted([singleDeleteId]);
            setSingleDeleteId(null);
        } catch (err: unknown) {
            setSingleDeleteError(extractApiError(err, 'Failed to delete target.'));
        } finally {
            setSingleDeleting(false);
        }
    };

    const handleBulkPaste = useCallback((text: string) => {
        setBulkInitialText(text);
        setShowBulk(true);
    }, []);

    const handleQuickAdd = useCallback(async () => {
        const host = quickAddHost.trim();
        if (!host) return;
        setQuickAdding(true);
        setQuickAddError('');
        try {
            const res = await ptkClient.post('/api/v2/targets/quick-add', { host });
            const data = res.data;
            if (data?.target) {
                setApiTargets(prev => [data.target, ...prev]);
                setQuickAddHost('');
                toastSuccess('Target added', `${data.target.host} added to your inventory.`);
            }
        } catch (err: unknown) {
            setQuickAddError(extractApiError(err, 'Failed to add target'));
            setTimeout(() => setQuickAddError(''), 3000);
        } finally {
            setQuickAdding(false);
        }
    }, [quickAddHost, toastSuccess]);

    const handleRowClick = useCallback((id: string) => {
        router.push(`/dashboard/targets/${id}`);
    }, [router]);

    // Separate groups and standalone targets for "all" tab rendering
    const renderRows = useMemo(() => {
        if (tab === 'groups') {
            return sortedTargets.filter(t => t.is_group);
        }
        // "all" tab: show groups with their children, then standalone
        const groupIds = new Set(sortedTargets.filter(t => t.is_group).map(t => t.id));
        const standalone = sortedTargets.filter(t => !t.is_group && !t.parent_id);
        const childIds = new Set(sortedTargets.filter(t => !t.is_group && t.parent_id).map(t => t.id));
        return { groupIds, standalone, childIds };
    }, [sortedTargets, tab]);

    return (
        <div style={{
            display: 'flex', flexDirection: 'column',
            height: 'calc(100vh - var(--topnav-height))', overflow: 'hidden',
            backgroundColor: 'var(--bg-primary)',
        }}>
            {/* Header bar */}
            <div style={{
                padding: '16px 24px 0',
                backgroundColor: 'var(--bg-card)',
                borderBottom: '1px solid var(--border-default)',
                flexShrink: 0,
            }}>
                {/* Title + actions */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em', fontFamily: 'var(--font-sans)' }}>
                        Targets
                    </h1>
                    {apiTargets.length > 0 && (
                        <div style={{ display: 'flex', gap: 6 }}>
                            <button onClick={() => setShowBulk(true)} style={{
                                display: 'flex', alignItems: 'center', gap: 5,
                                padding: '7px 12px', fontSize: 12, fontWeight: 500,
                                color: 'var(--text-secondary)', backgroundColor: 'transparent',
                                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
                            }}
                                onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = 'var(--accent-primary)'; el.style.color = 'var(--accent-primary)'; }}
                                onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = 'var(--border-default)'; el.style.color = 'var(--text-secondary)'; }}>
                                <Upload size={13} /> <span className="tgt-btn-label">Import</span>
                            </button>
                            <button onClick={() => setShowInventory(true)} style={{
                                display: 'flex', alignItems: 'center', gap: 5,
                                padding: '7px 12px', fontSize: 12, fontWeight: 500,
                                color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
                            }}
                                onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = 'var(--accent-primary)'; el.style.color = 'var(--accent-primary)'; }}
                                onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = 'var(--border-default)'; el.style.color = 'var(--text-secondary)'; }}>
                                <Plus size={13} /> <span className="tgt-btn-label">Add</span>
                            </button>
                            <button onClick={() => router.push('/dashboard/scans/new')} style={{
                                display: 'flex', alignItems: 'center', gap: 5,
                                padding: '7px 14px', fontSize: 12, fontWeight: 600,
                                color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
                                border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)',
                                cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'opacity 0.12s',
                            }}
                                onMouseEnter={e => { e.currentTarget.style.opacity = '0.85'; }}
                                onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}>
                                <Play size={12} /> <span className="tgt-btn-label">Scan</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Quick-add bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
                        <input
                            id="tgt-quick-add-input"
                            name="quickAddHost"
                            value={quickAddHost}
                            onChange={e => setQuickAddHost(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleQuickAdd(); }}
                            aria-label="Quick-add target host"
                            placeholder="Quick-add: example.com or 192.168.1.1"
                            style={{
                                width: '100%', height: 32, padding: '0 12px',
                                fontSize: 12, fontFamily: 'var(--font-mono)',
                                backgroundColor: 'var(--bg-elevated)',
                                border: `1px solid ${quickAddError ? 'var(--danger)' : 'var(--border-default)'}`,
                                borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)',
                                outline: 'none', transition: 'border-color 0.15s',
                                boxSizing: 'border-box',
                            }}
                            onFocus={e => { if (!quickAddError) e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = quickAddError ? 'var(--danger)' : 'var(--border-default)'; }}
                        />
                    </div>
                    <button
                        onClick={handleQuickAdd}
                        disabled={quickAdding || !quickAddHost.trim()}
                        style={{
                            height: 32, padding: '0 14px', fontSize: 12, fontWeight: 500,
                            color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
                            border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)',
                            cursor: quickAdding || !quickAddHost.trim() ? 'not-allowed' : 'pointer',
                            opacity: quickAdding || !quickAddHost.trim() ? 0.5 : 1,
                            fontFamily: 'var(--font-sans)', transition: 'opacity 0.12s', whiteSpace: 'nowrap',
                        }}
                    >
                        {quickAdding ? 'Adding…' : '+ Add'}
                    </button>
                    {quickAddError && (
                        <span style={{ fontSize: 11, color: 'var(--danger)', fontFamily: 'var(--font-sans)' }}>{quickAddError}</span>
                    )}
                </div>

                {/* Tab bar */}
                <div style={{ display: 'flex', gap: 0 }}>
                    {([
                        { key: 'all' as TabKey, label: 'All Targets', count: apiTargets.length },
                        { key: 'groups' as TabKey, label: 'Groups', count: groups.length },
                    ]).map(t => (
                        <button key={t.key} onClick={() => setTab(t.key)} style={{
                            padding: '10px 16px', fontSize: 12, fontWeight: tab === t.key ? 600 : 500,
                            color: tab === t.key ? 'var(--accent-primary)' : 'var(--text-muted)',
                            backgroundColor: 'transparent', border: 'none',
                            borderBottom: `2px solid ${tab === t.key ? 'var(--accent-primary)' : 'transparent'}`,
                            cursor: 'pointer', fontFamily: 'var(--font-sans)',
                            display: 'flex', alignItems: 'center', gap: 6,
                            transition: 'all 0.12s',
                        }}>
                            {t.label}
                            <span style={{
                                fontSize: 10, fontWeight: 600, padding: '1px 6px',
                                borderRadius: 'var(--radius-pill)',
                                color: tab === t.key ? 'var(--accent-primary)' : 'var(--text-muted)',
                                backgroundColor: tab === t.key ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
                                border: `1px solid ${tab === t.key ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                                fontFamily: 'var(--font-sans)',
                            }}>
                                {t.count}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Body */}
            <div className="tgt-body" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '0 24px' }}>

                {/* Stats + Filter */}
                {!loading && apiTargets.length > 0 && (
                    <>
                        <StatsStrip targets={apiTargets} />
                        <FilterBar
                            search={search} onSearch={setSearch}
                            typeFilter={typeFilter} onTypeFilter={setTypeFilter}
                            riskFilter={riskFilter} onRiskFilter={setRiskFilter}
                        />
                    </>
                )}

                {/* Error */}
                {error && (
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '10px 14px', margin: '10px 0',
                        backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)',
                        borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)',
                    }}>
                        <AlertTriangle size={14} />
                        <span>{error}</span>
                        <button onClick={() => fetchAll()} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-primary)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                            Retry
                        </button>
                    </div>
                )}

                {/* Loading */}
                {loading && apiTargets.length === 0 && (
                    <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {[0, 1, 2, 3, 4].map(i => (
                            <div key={i} className="ptk-skeleton" style={{ height: 44, borderRadius: 'var(--radius-sm)', opacity: 1 - i * 0.15 }} />
                        ))}
                    </div>
                )}

                {/* Zero state */}
                {!loading && apiTargets.length === 0 && !error && (
                    <ZeroState onAdd={() => setShowInventory(true)} onImport={() => setShowBulk(true)} />
                )}

                {/* Table */}
                {!loading && apiTargets.length > 0 && (
                    <>
                        <MultiSelectBar
                            count={selectedIds.size}
                            onDelete={() => setBulkDeleteConfirm(true)}
                            onClear={() => setSelectedIds(new Set())}
                        />

                        {/* Table header */}
                        <div className="tgt-tbl-hdr" style={{
                            display: 'grid',
                            gridTemplateColumns: '32px 1fr 70px 110px 120px 80px',
                            alignItems: 'center',
                            gap: 8,
                            padding: '8px 14px 8px 11px',
                            borderBottom: '1px solid var(--border-default)',
                            backgroundColor: 'var(--bg-elevated)',
                            borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                            flexShrink: 0,
                            borderLeft: '3px solid transparent',
                        }}>
                            <div />
                            <SortHeader label="Target" sortKey="host" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                            <SortHeader label="Grade" sortKey="risk" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                            <div className="tgt-col-findings"><SortHeader label="Findings" sortKey="findings" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} /></div>
                            <div className="tgt-col-lastscan"><SortHeader label="Last Scan" sortKey="lastScanned" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} /></div>
                            <span className="tgt-col-scans" style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)', textAlign: 'right' }}>Scans</span>
                        </div>

                        {/* Table body */}
                        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', minHeight: 0 }}>
                            {tab === 'groups' ? (
                                sortedTargets.filter(t => t.is_group).map(group => (
                                    <GroupRow
                                        key={group.id}
                                        group={group}
                                        items={childrenByGroup[group.id] ?? []}
                                        expanded={expandedGroups.has(group.id)}
                                        onToggle={() => toggleGroup(group.id)}
                                        selected={selectedIds.has(group.id)}
                                        onSelect={toggleSelect}
                                        onClick={handleRowClick}
                                        onSelectChild={toggleSelect}
                                        selectedIds={selectedIds}
                                        onDeleteChild={id => setSingleDeleteId(id)}
                                    />
                                ))
                            ) : (
                                <>
                                    {/* Groups first */}
                                    {sortedTargets.filter(t => t.is_group).map(group => (
                                        <GroupRow
                                            key={group.id}
                                            group={group}
                                            items={childrenByGroup[group.id] ?? []}
                                            expanded={expandedGroups.has(group.id)}
                                            onToggle={() => toggleGroup(group.id)}
                                            selected={selectedIds.has(group.id)}
                                            onSelect={toggleSelect}
                                            onClick={handleRowClick}
                                            onSelectChild={toggleSelect}
                                            selectedIds={selectedIds}
                                            onDeleteChild={id => setSingleDeleteId(id)}
                                        />
                                    ))}
                                    {/* Standalone targets */}
                                    {sortedTargets.filter(t => !t.is_group && !t.parent_id).map(target => (
                                        <TargetRow
                                            key={target.id}
                                            target={target}
                                            selected={selectedIds.has(target.id)}
                                            onSelect={toggleSelect}
                                            onClick={handleRowClick}
                                            onDelete={id => setSingleDeleteId(id)}
                                        />
                                    ))}
                                </>
                            )}

                            {/* No results */}
                            {sortedTargets.length === 0 && (search || typeFilter || riskFilter) && (
                                <div style={{ padding: '40px 0', textAlign: 'center' }}>
                                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                                        No targets match your filters
                                    </p>
                                    <button onClick={() => { setSearch(''); setTypeFilter(''); setRiskFilter(''); }} style={{
                                        background: 'none', border: 'none', cursor: 'pointer',
                                        color: 'var(--accent-primary)', fontSize: 12, marginTop: 8, fontFamily: 'var(--font-sans)',
                                    }}>
                                        Clear filters
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* Modals */}
            {showInventory && (
                <AddInventoryModal
                    groups={groups}
                    initialMode="asset"
                    preselectedGroup={null}
                    onClose={() => setShowInventory(false)}
                    onCreated={(t: ApiTarget) => handleCreated(t)}
                />
            )}

            {showBulk && (
                <BulkImportModal
                    groups={groups}
                    initialText={bulkInitialText}
                    onClose={() => { setShowBulk(false); setBulkInitialText(''); }}
                    onCreated={newTargets => {
                        handleCreated(newTargets);
                        setShowBulk(false);
                        setBulkInitialText('');
                    }}
                />
            )}

            <ConfirmDialog
                open={bulkDeleteConfirm}
                title="Delete targets"
                message={`Delete ${selectedIds.size} selected target${selectedIds.size !== 1 ? 's' : ''}? This will remove them and all associated data.`}
                confirmLabel="Delete"
                variant="danger"
                loading={bulkDeleting}
                onConfirm={handleBulkDelete}
                onCancel={() => setBulkDeleteConfirm(false)}
            />

            <ConfirmDialog
                open={!!singleDeleteId}
                title="Delete target"
                message={`Remove "${apiTargets.find(t => t.id === singleDeleteId)?.host ?? singleDeleteId}" from your inventory? Scans and findings are preserved.`}
                detail={singleDeleteError ?? undefined}
                confirmLabel={singleDeleting ? 'Deleting…' : 'Delete'}
                variant="danger"
                onConfirm={handleSingleDelete}
                onCancel={() => { setSingleDeleteId(null); setSingleDeleteError(null); }}
            />

            <style>{`
                /* Stats strip: 4-col → 2-col on mobile */
                @media (max-width: 599px) {
                    .tgt-stats     { grid-template-columns: repeat(2, 1fr) !important; }
                    .tgt-body      { padding: 0 12px !important; }
                    .tgt-filterbar { flex-wrap: wrap !important; }
                    .tgt-btn-label { display: none; }
                }

                /* Table: hide Last Scan + Scans at ≤767px */
                @media (max-width: 767px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px 110px !important; }
                    .tgt-tbl-row { grid-template-columns: 32px 1fr 70px 110px !important; }
                    .tgt-col-lastscan { display: none !important; }
                    .tgt-col-scans    { display: none !important; }
                }

                /* Table: hide Findings bar at ≤479px */
                @media (max-width: 479px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px !important; }
                    .tgt-tbl-row { grid-template-columns: 32px 1fr 70px !important; }
                    .tgt-col-findings { display: none !important; }
                }

                /* Header padding reduce */
                @media (max-width: 599px) {
                    .tgt-tbl-hdr { padding-left: 8px !important; padding-right: 8px !important; }
                    .tgt-tbl-row { padding-left: 8px !important; padding-right: 8px !important; }
                }
            `}</style>
        </div>
    );
}
