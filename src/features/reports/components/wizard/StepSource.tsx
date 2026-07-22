'use client';
// src/features/reports/components/wizard/StepSource.tsx
// Step 1 — Select Source (a completed scan).

import React, { useEffect, useState } from 'react';
import { Search, ScanLine, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import type { WizardState } from '../../hooks/useWizard';
import { listScans } from '@/features/scans/services/scans.service';

interface Props {
    state:     WizardState;
    onSelect:  (scanId: string, target: string) => void;
}

interface ScanRow {
    id: string;
    target: string;
    status: string;
    findings_count: number;
    completed_at: string | null;
    tools: string[];
}

const STATUS_COLORS: Record<string, string> = {
    completed: 'var(--status-success)',
    failed:    'var(--status-error)',
    running:   'var(--status-running)',
    queued:    'var(--status-queued)',
    cancelled: 'var(--status-neutral)',
};

export function StepSource({ state, onSelect }: Props) {
    const [scans, setScans]     = useState<ScanRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState<string | null>(null);
    const [search, setSearch]   = useState('');

    useEffect(() => {
        let cancelled = false;
        listScans({ limit: 50, status: 'completed' })
            .then(data => {
                if (cancelled) return;
                const items = (data as { items?: ScanRow[]; scans?: ScanRow[] }).items
                    ?? (data as { items?: ScanRow[]; scans?: ScanRow[] }).scans
                    ?? [];
                setScans(items as ScanRow[]);
            })
            .catch(() => { if (!cancelled) setError('Could not load scans. Please try again.'); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, []);

    const filtered = scans.filter(s =>
        !search.trim() ||
        s.target.toLowerCase().includes(search.toLowerCase()) ||
        s.id.toLowerCase().includes(search.toLowerCase()),
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
                <p style={{ margin: '0 0 4px', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                    Select a completed scan
                </p>
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Choose the scan whose findings you want to report on.
                    Only completed scans are shown.
                </p>
            </div>

            {/* Search */}
            <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search by target or scan ID…"
                    style={{ width: '100%', height: 36, padding: '0 12px 0 32px', fontSize: 12, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box' }}
                />
            </div>

            {/* Scan list */}
            <div style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', maxHeight: 360, overflowY: 'auto' }}>
                {loading && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                        <Loader size={14} style={{ animation: 'ptk-spin 0.7s linear infinite' }} />
                        Loading scans…
                    </div>
                )}
                {!loading && error && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', color: 'var(--sev-high-text)', fontSize: 12 }}>
                        <AlertCircle size={14} /> {error}
                    </div>
                )}
                {!loading && !error && filtered.length === 0 && (
                    <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
                        {search ? 'No scans match your search.' : 'No completed scans found.'}
                    </div>
                )}
                {!loading && !error && filtered.map((scan, idx) => {
                    const isSelected = state.scanId === scan.id;
                    return (
                        <button
                            key={scan.id}
                            onClick={() => onSelect(scan.id, scan.target)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 12, width: '100%',
                                padding: '11px 14px', textAlign: 'left', cursor: 'pointer',
                                backgroundColor: isSelected ? 'var(--accent-subtle)' : 'transparent',
                                border: 'none',
                                borderBottom: idx < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                borderLeft: isSelected ? '3px solid var(--accent-primary)' : '3px solid transparent',
                                fontFamily: 'var(--font-sans)',
                                transition: 'background 80ms ease',
                            }}
                            onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                            onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                        >
                            {/* Icon */}
                            <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', backgroundColor: isSelected ? 'var(--accent-subtle)' : 'var(--bg-elevated)', border: `1px solid ${isSelected ? 'var(--accent-border)' : 'var(--border-default)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <ScanLine size={14} color={isSelected ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                            </div>

                            {/* Info */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {scan.target}
                                </p>
                                <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)' }}>
                                    {scan.tools?.length ?? 0} tools · {scan.findings_count ?? 0} findings
                                    {scan.completed_at && ` · ${new Date(scan.completed_at).toLocaleDateString()}`}
                                </p>
                            </div>

                            {/* Status + check */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: STATUS_COLORS[scan.status?.toLowerCase()] ?? 'var(--text-muted)' }}>
                                    {scan.status}
                                </span>
                                {isSelected && <CheckCircle size={14} color="var(--accent-primary)" />}
                            </div>
                        </button>
                    );
                })}
            </div>

            {state.scanId && (
                <p style={{ margin: 0, fontSize: 11, color: 'var(--status-success)' }}>
                    ✓ Scan selected — {state.scanTarget}
                </p>
            )}
        </div>
    );
}
