'use client';
// src/features/scans/components/ScansFilterBar.tsx

import type { ScanCategory } from './scans-shared';

interface Props {
    search:   string;
    filter:   'all' | ScanCategory;
    counts:   { single: number; scheduled: number; bulk: number };
    total:    number;
    onSearch: (v: string) => void;
    onFilter: (v: 'all' | ScanCategory) => void;
}

const pill = (active: boolean): React.CSSProperties => ({
    padding: '5px 12px',
    fontSize: 12,
    fontWeight: active ? 600 : 500,
    color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-elevated)',
    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
    borderRadius: 'var(--radius-sm)',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
    transition: 'all var(--transition-fast)',
    lineHeight: 1,
});

type FilterKey = 'all' | ScanCategory;

export default function ScansFilterBar({ search, filter, counts, total, onSearch, onFilter }: Props) {
    const typeFilters: { key: FilterKey; label: string; count: number }[] = [
        { key: 'all',       label: 'All',       count: total           },
        { key: 'single',    label: 'Single',    count: counts.single    },
        { key: 'bulk',      label: 'Bulk',      count: counts.bulk      },
        { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
    ];

    return (
        <div style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
        }}>
            {/* Row 1: Search + type pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {/* Search */}
                <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 160 }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }}>
                        <circle cx="11" cy="11" r="8" />
                        <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
                    </svg>
                    <input
                        id="scans-search-input"
                        name="scansSearch"
                        type="text"
                        value={search}
                        onChange={e => onSearch(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape') onSearch(''); }}
                        placeholder="Search by target or scan ID..."
                        aria-label="Search by target or scan ID"
                        style={{
                            width: '100%',
                            padding: '7px 32px 7px 34px',
                            backgroundColor: 'var(--bg-input)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 13,
                            color: 'var(--text-primary)',
                            outline: 'none',
                            transition: 'border-color var(--transition-fast)',
                        }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'var(--border-focus)')}
                        onBlur={e  => (e.currentTarget.style.borderColor = 'var(--border-default)')}
                    />
                    {search && (
                        <button onClick={() => onSearch('')}
                            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16, padding: '0 2px', lineHeight: 1, display: 'flex', alignItems: 'center' }}>
                            ×
                        </button>
                    )}
                </div>

                {/* Type filter pills */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
                    {typeFilters.map(f => (
                        <button key={f.key} onClick={() => onFilter(f.key)} style={pill(filter === f.key)}>
                            {f.label}
                            <span style={{ marginLeft: 5, opacity: 0.65, fontSize: 11 }}>{f.count}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
