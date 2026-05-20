'use client';
// src/components/findings/FindingsFiltersBar.tsx

import React from 'react';
import { Search, X } from 'lucide-react';
import type { Finding } from '@/lib/types/index';

export type ViewMode    = 'by-severity' | 'by-issue' | 'by-target' | 'by-domain';
export type StatusFilter = 'all' | 'open' | 'fixed' | 'accepted_risk' | 'false_positive';
export type SeverityFilter = 'all' | 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface FindingsFilterState {
    status:   StatusFilter;
    severity: SeverityFilter;
    tool:     string;
    target:   string;
    search:   string;
    owasp:    string;
}

interface Props {
    filters:          FindingsFilterState;
    onFilterChange:   (f: Partial<FindingsFilterState>) => void;
    viewMode:         ViewMode;
    onViewMode:       (v: ViewMode) => void;
    allExpanded:      boolean;
    onToggleExpand:   () => void;
    findings:         Finding[];
    totalPages?:      number;
    currentPage?:     number;
    onPageChange?:    (page: number) => void;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
    { value: 'all',           label: 'All'           },
    { value: 'open',          label: 'Open'          },
    { value: 'fixed',         label: 'Fixed'         },
    { value: 'accepted_risk', label: 'Accepted Risk' },
    { value: 'false_positive',label: 'False Positive'},
];

const SEV_OPTIONS: { value: SeverityFilter; label: string }[] = [
    { value: 'all',      label: 'All Severities' },
    { value: 'critical', label: 'Critical'       },
    { value: 'high',     label: 'High'           },
    { value: 'medium',   label: 'Medium'         },
    { value: 'low',      label: 'Low'            },
    { value: 'info',     label: 'Info'           },
];

const VIEW_OPTS: { value: ViewMode; label: string }[] = [
    { value: 'by-severity', label: 'Severity' },
    { value: 'by-domain',   label: 'Domain'   },
    { value: 'by-issue',    label: 'Issue'     },
    { value: 'by-target',   label: 'Target'    },
];

const dropStyle: React.CSSProperties = {
    height:          32,
    padding:         '0 10px',
    borderRadius:    'var(--radius-sm)',
    border:          '1px solid var(--border-default)',
    backgroundColor: 'var(--bg-card)',
    color:           'var(--text-secondary)',
    fontSize:        12,
    fontFamily:      'var(--font-sans)',
    cursor:          'pointer',
    outline:         'none',
    appearance:      'none' as React.CSSProperties['appearance'],
};

export default function FindingsFiltersBar({
    filters, onFilterChange,
    viewMode, onViewMode,
    allExpanded, onToggleExpand,
    findings,
    totalPages = 1, currentPage = 0, onPageChange,
}: Props) {
    const tools   = Array.from(new Set(findings.map(f => f.tool).filter(Boolean)));
    const targets = Array.from(new Set(findings.map(f => f.scan_info?.target || f.target || '').filter(Boolean)));
    const owasps  = Array.from(new Set(findings.map(f => f.owasp_category).filter(Boolean))) as string[];

    const hasActive =
        filters.severity !== 'all' ||
        filters.tool     !== ''    ||
        filters.target   !== ''    ||
        filters.owasp    !== ''    ||
        filters.search.trim() !== '';

    const handleClear = () => onFilterChange({ status: 'open', severity: 'all', tool: '', target: '', search: '', owasp: '' });

    return (
        <div style={{
            height:          52,
            flexShrink:      0,
            display:         'flex',
            alignItems:      'center',
            justifyContent:  'space-between',
            padding:         '0 24px',
            backgroundColor: 'var(--bg-card)',
            borderBottom:    '1px solid var(--border-default)',
            gap:             12,
        }}>
            {/* Left — dropdowns + search */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0, flexWrap: 'wrap' }}>
                <select
                    value={filters.status}
                    onChange={e => onFilterChange({ status: e.target.value as StatusFilter })}
                    style={dropStyle}
                >
                    {STATUS_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </select>

                <select
                    value={filters.severity}
                    onChange={e => onFilterChange({ severity: e.target.value as SeverityFilter })}
                    style={dropStyle}
                >
                    {SEV_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                </select>

                {tools.length > 0 && (
                    <select
                        value={filters.tool}
                        onChange={e => onFilterChange({ tool: e.target.value })}
                        style={dropStyle}
                    >
                        <option value="">All Tools</option>
                        {tools.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                )}

                {targets.length > 0 && (
                    <select
                        value={filters.target}
                        onChange={e => onFilterChange({ target: e.target.value })}
                        style={dropStyle}
                    >
                        <option value="">All Targets</option>
                        {targets.map(t => (
                            <option key={t} value={t}>{t.length > 30 ? t.slice(0, 30) + '…' : t}</option>
                        ))}
                    </select>
                )}

                {owasps.length > 0 && (
                    <select
                        value={filters.owasp}
                        onChange={e => onFilterChange({ owasp: e.target.value })}
                        style={dropStyle}
                    >
                        <option value="">All OWASP</option>
                        {owasps.map(o => (
                            <option key={o} value={o}>{o}</option>
                        ))}
                    </select>
                )}

                {/* Search */}
                <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Search size={12} style={{
                        position:      'absolute',
                        left:          8,
                        top:           '50%',
                        transform:     'translateY(-50%)',
                        pointerEvents: 'none',
                        color:         'var(--text-muted)',
                    }} />
                    <input
                        type="text"
                        placeholder="Search findings…"
                        value={filters.search}
                        onChange={e => onFilterChange({ search: e.target.value })}
                        style={{
                            width:           200,
                            height:          32,
                            paddingLeft:     28,
                            paddingRight:    filters.search ? 28 : 10,
                            borderRadius:    'var(--radius-sm)',
                            border:          '1px solid var(--border-default)',
                            backgroundColor: 'var(--bg-card)',
                            color:           'var(--text-primary)',
                            fontSize:        12,
                            fontFamily:      'var(--font-sans)',
                            outline:         'none',
                        }}
                        onFocus={e => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                        onBlur={e  => { e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                    />
                    {filters.search && (
                        <button
                            onClick={() => onFilterChange({ search: '' })}
                            style={{
                                position:   'absolute',
                                right:      6,
                                top:        '50%',
                                transform:  'translateY(-50%)',
                                background: 'none',
                                border:     'none',
                                cursor:     'pointer',
                                color:      'var(--text-muted)',
                                display:    'flex',
                                padding:    0,
                            }}
                        >
                            <X size={12} />
                        </button>
                    )}
                </div>

                {hasActive && (
                    <button
                        onClick={handleClear}
                        style={{
                            height:       32,
                            padding:      '0 10px',
                            borderRadius: 'var(--radius-sm)',
                            border:       '1px solid var(--border-default)',
                            background:   'transparent',
                            color:        'var(--accent-primary)',
                            fontSize:     12,
                            fontFamily:   'var(--font-sans)',
                            cursor:       'pointer',
                        }}
                    >
                        Clear filters
                    </button>
                )}
            </div>

            {/* Right — view toggle + expand */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                <div style={{
                    display:      'flex',
                    borderRadius: 'var(--radius-sm)',
                    border:       '1px solid var(--border-default)',
                    overflow:     'hidden',
                }}>
                    {VIEW_OPTS.map(v => (
                        <button
                            key={v.value}
                            onClick={() => onViewMode(v.value)}
                            style={{
                                height:          28,
                                padding:         '0 12px',
                                border:          'none',
                                borderRight:     v.value !== 'by-target' ? '1px solid var(--border-default)' : 'none',
                            whiteSpace:      'nowrap',
                                backgroundColor: viewMode === v.value ? 'var(--accent-primary)' : 'transparent',
                                color:           viewMode === v.value ? 'var(--text-inverse)' : 'var(--text-secondary)',
                                fontSize:        12,
                                fontFamily:      'var(--font-sans)',
                                cursor:          'pointer',
                                transition:      'all var(--transition-fast)',
                                borderRadius:    0,
                            }}
                        >
                            {v.label}
                        </button>
                    ))}
                </div>

                <button
                    onClick={onToggleExpand}
                    style={{
                        background:  'none',
                        border:      'none',
                        cursor:      'pointer',
                        fontSize:    12,
                        color:       'var(--text-muted)',
                        fontFamily:  'var(--font-sans)',
                        padding:     0,
                    }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}
                >
                    {allExpanded ? 'Collapse All' : 'Expand All'}
                </button>

                {/* Pagination */}
                {totalPages > 1 && onPageChange && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 4 }}>
                        <button
                            onClick={() => onPageChange(currentPage - 1)}
                            disabled={currentPage === 0}
                            style={{
                                width: 26, height: 26, borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-default)', background: 'transparent',
                                color: currentPage === 0 ? 'var(--text-muted)' : 'var(--text-secondary)',
                                cursor: currentPage === 0 ? 'default' : 'pointer',
                                fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                opacity: currentPage === 0 ? 0.4 : 1,
                            }}
                        >‹</button>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap' }}>
                            {currentPage + 1} / {totalPages}
                        </span>
                        <button
                            onClick={() => onPageChange(currentPage + 1)}
                            disabled={currentPage >= totalPages - 1}
                            style={{
                                width: 26, height: 26, borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border-default)', background: 'transparent',
                                color: currentPage >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
                                cursor: currentPage >= totalPages - 1 ? 'default' : 'pointer',
                                fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                opacity: currentPage >= totalPages - 1 ? 0.4 : 1,
                            }}
                        >›</button>
                    </div>
                )}
            </div>
        </div>
    );
}
