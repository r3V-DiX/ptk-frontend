// src/features/scans/components/ScanBadges.tsx
// Small stateless badge/pill components used in scan rows and cards.
'use client';
import { useRef, useEffect } from 'react';
import { mono, isActiveStatus, PRESET_CFG, inferPreset, STATUS_CFG, TABLE_COLS } from './scans-shared';
import type { ScanCategory } from './scans-shared';

// ── ScanCheckbox ─────────────────────────────────────────────────────────────

export function ScanCheckbox({
    checked,
    indeterminate = false,
    label,
    onChange,
}: {
    checked: boolean;
    indeterminate?: boolean;
    label: string;
    onChange: () => void;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    return (
        <label
            className="relative inline-grid size-4.5 sm:size-5 cursor-pointer shrink-0 place-items-center"
            onClick={(e) => e.stopPropagation()}
        >
            <input
                ref={inputRef}
                type="checkbox"
                checked={checked}
                onChange={onChange}
                aria-label={label}
                className="peer absolute inset-0 m-0 opacity-0 cursor-pointer"
            />
            <span
                className={`size-4.5 sm:size-5 rounded-md border grid place-items-center transition-all duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-[var(--accent-primary)] ${
                    checked || indeterminate
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-2xs'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] hover:border-[var(--accent-primary)]'
                }`}
            >
                {indeterminate ? (
                    <span className="h-0.5 w-2 sm:w-2.5 rounded-sm bg-white" />
                ) : checked ? (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                        <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                ) : null}
            </span>
        </label>
    );
}

// ── StatusPill ────────────────────────────────────────────────────────────────

export function StatusPill({ status }: { status: string }) {
    const cfg    = STATUS_CFG[status] ?? STATUS_CFG.queued;
    const active = isActiveStatus(status);
    const label  = status.charAt(0).toUpperCase() + status.slice(1);
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '3px 8px', fontSize: 11, fontWeight: 600,
            color: cfg.color, backgroundColor: cfg.bg,
            border: `1px solid ${cfg.border}`,
            borderRadius: 'var(--radius-sm)', whiteSpace: 'nowrap',
        }}>
            <span style={{
                position: 'relative',
                width: 6, height: 6, flexShrink: 0,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            }}>
                {active && (
                    <span style={{
                        position: 'absolute', inset: 0, borderRadius: '50%',
                        backgroundColor: cfg.dot,
                        animation: 'scans-ping 1.2s ease-out infinite',
                        opacity: 0.5,
                    }} />
                )}
                <span style={{
                    position: 'relative', width: 6, height: 6, borderRadius: '50%',
                    backgroundColor: cfg.dot, flexShrink: 0,
                }} />
            </span>
            {label}
        </span>
    );
}

// ── CategoryBadge ─────────────────────────────────────────────────────────────

export function CategoryBadge({ category }: { category: ScanCategory }) {
    const CFG = {
        single:    { label: 'Single',    color: 'var(--text-secondary)', bg: 'var(--bg-elevated)', border: 'var(--border-default)' },
        scheduled: { label: 'Scheduled', color: 'var(--status-info)',    bg: 'var(--status-info-bg)', border: 'rgba(59, 130, 246, 0.25)' },
        bulk:      { label: 'Bulk',      color: 'var(--accent-primary-text)', bg: 'var(--accent-dim)',  border: 'var(--accent-border)' },
    };
    const cfg = CFG[category];
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '2px 7px', fontSize: 10, fontWeight: 600,
            letterSpacing: '0.03em',
            color: cfg.color, backgroundColor: cfg.bg,
            border: `1px solid ${cfg.border}`,
            borderRadius: 'var(--radius-sm)', whiteSpace: 'nowrap',
        }}>
            {cfg.label}
        </span>
    );
}

// ── PresetBadge ───────────────────────────────────────────────────────────────

export function PresetBadge({ preset, tools }: { preset?: string; tools: string[] }) {
    const key  = preset ?? inferPreset(tools) ?? null;
    if (!key) return null;
    const info = PRESET_CFG[key] ?? PRESET_CFG.custom;
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 3,
            padding: '2px 7px', fontSize: 10, fontWeight: 600,
            color: info.color,
            backgroundColor: 'var(--bg-hover)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)', ...mono,
        }}>
            {info.icon} {info.label}
        </span>
    );
}

// ── AiBadge ───────────────────────────────────────────────────────────────────

export function AiBadge() {
    return (
        <span
            title="AI analysis generated"
            style={{
                display: 'inline-flex', alignItems: 'center', gap: 3,
                padding: '2px 7px', fontSize: 10, fontWeight: 600,
                color: 'var(--accent-primary-text)',
                backgroundColor: 'var(--accent-dim)',
                border: '1px solid var(--accent-border)',
                borderRadius: 'var(--radius-sm)',
            }}>
            ✦ AI
        </span>
    );
}

// ── BulkProgressBar ───────────────────────────────────────────────────────────

export function BulkProgressBar({ completed, total, status }: { completed: number; total: number; status: string }) {
    const pct   = total > 0 ? Math.round((completed / total) * 100) : 0;
    const color = status === 'running' ? 'var(--accent-primary)' : status === 'completed' ? 'var(--status-success)' : 'var(--border-strong)';
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ flex: 1, maxWidth: 64, height: 4, backgroundColor: 'var(--bg-hover)', borderRadius: 'var(--radius-pill)', overflow: 'hidden', flexShrink: 0 }}>
                <div style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: 'var(--radius-pill)', transition: 'width 0.4s ease' }} />
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)', ...mono }}>{completed}/{total}</span>
        </div>
    );
}

// ── SkeletonRow ───────────────────────────────────────────────────────────────

export function SkeletonRow() {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: TABLE_COLS, gap: 16, padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)', alignItems: 'center' }}>
            <div>
                <div className="skeleton rounded-md" style={{ height: 14, width: '65%', marginBottom: 6 }} />
                <div className="skeleton rounded" style={{ height: 11, width: '35%' }} />
            </div>
            {[70, 95, 140, 90, 80, 32].map((w, i) => (
                <div key={i} className="skeleton rounded-md" style={{ height: 22, width: w }} />
            ))}
        </div>
    );
}
