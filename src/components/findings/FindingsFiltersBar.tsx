'use client';
// src/components/findings/FindingsFiltersBar.tsx

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { SEV_ORDER, SEV_CFG } from './findings-shared';
import type { SevKey } from './findings-shared';

export type StatusTab      = 'all' | 'open' | 'fixed' | 'accepted_risk' | 'false_positive';
export type SeverityFilter = 'all' | SevKey;

export const STATUS_TABS: { key: StatusTab; label: string }[] = [
    { key: 'all',            label: 'All'            },
    { key: 'open',           label: 'Open'           },
    { key: 'fixed',          label: 'Fixed'          },
    { key: 'accepted_risk',  label: 'Accepted Risk'  },
    { key: 'false_positive', label: 'False Positive' },
];

const sel = (active: boolean): React.CSSProperties => ({
    height: 28, padding: '0 28px 0 10px', borderRadius: 'var(--radius-sm)',
    border: active ? '1px solid var(--accent-primary)' : '1px solid var(--border-default)',
    background: 'var(--bg-elevated)', color: active ? 'var(--accent-primary-text)' : 'var(--text-secondary)',
    fontSize: 12, fontFamily: 'var(--font-sans)', cursor: 'pointer', outline: 'none', appearance: 'none' as const,
});

interface Props {
    activeTab: StatusTab; severity: SeverityFilter; toolFilter: string; targetFilter: string;
    allTools: string[]; allTargets: string[]; hasActiveFilters: boolean;
    activeCount: number; filtersOpen: boolean;
    onTabChange: (t: StatusTab) => void; onSeverityChange: (s: SeverityFilter) => void;
    onToolChange: (t: string) => void; onTargetChange: (t: string) => void; onClearAll: () => void;
}

export default function FindingsFiltersBar({
    activeTab, severity, toolFilter, targetFilter, allTools, allTargets,
    hasActiveFilters, activeCount, filtersOpen,
    onTabChange, onSeverityChange, onToolChange, onTargetChange, onClearAll,
}: Props) {
    return (
        <>
            <div className="findings-tab-bar" style={{ height: 40, display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)', flexShrink: 0, padding: '0 24px', gap: 4, overflowX: 'auto' }}>
                {STATUS_TABS.map(t => {
                    const isActive = activeTab === t.key;
                    return (
                        <button key={t.key} onClick={() => onTabChange(t.key)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 40, padding: '0 14px', fontSize: 12, fontWeight: 500, color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)', background: 'none', border: 'none', borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'color var(--transition-fast)', flexShrink: 0 }}>
                            {t.label}
                            {isActive && activeCount > 0 && (
                                <span style={{ fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-primary)' }}>{activeCount}</span>
                            )}
                        </button>
                    );
                })}
            </div>

            {filtersOpen && (
                <div className="findings-filter-bar" style={{ padding: '8px 24px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)', flexShrink: 0, overflowX: 'auto' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                        <select value={severity} onChange={e => onSeverityChange(e.target.value as SeverityFilter)} style={sel(severity !== 'all')}>
                            <option value="all">All severities</option>
                            {SEV_ORDER.map(s => <option key={s} value={s}>{SEV_CFG[s].label}</option>)}
                        </select>
                        <ChevronDown size={11} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                    </div>
                    {allTools.length > 0 && (
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                            <select value={toolFilter} onChange={e => onToolChange(e.target.value)} style={sel(!!toolFilter)}>
                                <option value="">All tools</option>
                                {allTools.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <ChevronDown size={11} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                        </div>
                    )}
                    {allTargets.length > 0 && (
                        <div style={{ position: 'relative', flexShrink: 0 }}>
                            <select value={targetFilter} onChange={e => onTargetChange(e.target.value)} style={{ ...sel(!!targetFilter), maxWidth: 160 }}>
                                <option value="">All targets</option>
                                {allTargets.map(t => <option key={t} value={t}>{t.length > 28 ? t.slice(0, 28) + '…' : t}</option>)}
                            </select>
                            <ChevronDown size={11} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: 'var(--text-muted)' }} />
                        </div>
                    )}
                    {hasActiveFilters && (
                        <button onClick={onClearAll} style={{ height: 28, padding: '0 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--accent-primary)', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>Clear</button>
                    )}
                </div>
            )}
        </>
    );
}
