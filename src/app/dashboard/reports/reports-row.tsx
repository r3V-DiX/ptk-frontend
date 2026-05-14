'use client';
// src/app/dashboard/reports/reports-row.tsx

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import ReportsExportButtons from './ReportsExportButtons';
import { getScanId, TYPE_BADGE, type Scan, type BulkScan } from './shared';
import type { ExportFormat } from '@/features/reports/services/reports.service';

export type ReportType = 'single' | 'scheduled' | 'bulk';

export interface UnifiedReport {
    key: string;
    type: ReportType;
    sortDate: string;
    scan?: Scan;
    bulk?: BulkScan;
}

export function relativeTime(iso: string | undefined): string {
    if (!iso) return '—';
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDate(iso: string | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false,
    });
}

export function TypeBadge({ type }: { type: ReportType }) {
    const cfg = TYPE_BADGE[type];
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '2px 6px', fontSize: 9, fontWeight: 700,
            letterSpacing: '0.07em',
            color: cfg.color, backgroundColor: cfg.bg,
            border: `1px solid ${cfg.border}`,
            borderRadius: 'var(--radius-sm)', flexShrink: 0,
            fontFamily: 'var(--font-sans)',
        }}>
            {cfg.label}
        </span>
    );
}

export function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
    return (
        <div style={{
            position: 'fixed', bottom: 24, right: 24, zIndex: 50,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 18px',
            backgroundColor: type === 'success' ? 'var(--accent-subtle)' : 'var(--sev-critical-bg)',
            border: `1px solid ${type === 'success' ? 'var(--accent-border)' : 'var(--sev-critical-border)'}`,
            color: type === 'success' ? 'var(--accent-primary)' : 'var(--sev-critical-text)',
            borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 500,
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            fontFamily: 'var(--font-sans)',
        }}>
            {msg}
        </div>
    );
}

export function SkeletonRow({ idx }: { idx: number }) {
    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr 80px 120px 100px 180px 100px',
            alignItems: 'center',
            gap: 16,
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            opacity: 1 - idx * 0.15,
        }}>
            <div>
                <div className="ptk-skeleton" style={{ height: 14, width: '60%', borderRadius: 'var(--radius-sm)', marginBottom: 6 }} />
                <div className="ptk-skeleton" style={{ height: 11, width: '35%', borderRadius: 'var(--radius-sm)' }} />
            </div>
            <div className="ptk-skeleton" style={{ height: 20, width: 60, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 16, width: 80, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 14, width: 60, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 24, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 28, width: 90, borderRadius: 'var(--radius-sm)' }} />
        </div>
    );
}

interface RowProps {
    report: UnifiedReport;
    downloading: Record<string, boolean>;
    onExport: (e: React.MouseEvent, scanId: string, format: ExportFormat) => void;
    onViewHTML: (e: React.MouseEvent, scanId: string) => void;
    onClick: () => void;
    isLast: boolean;
    isMobile: boolean;
}

export function ReportRow({ report, downloading, onExport, onViewHTML, onClick, isLast, isMobile }: RowProps) {
    const [hovered, setHovered] = useState(false);

    const isBulk = report.type === 'bulk' && report.bulk;
    const target = isBulk ? (report.bulk!.parent_target ?? `${report.bulk!.total_targets} targets`) : report.scan!.target;
    const id = isBulk ? report.bulk!.id : getScanId(report.scan!);
    const dateIso = isBulk
        ? (report.bulk!.completed_at ?? report.bulk!.created_at)
        : (report.scan!.completed_at ?? report.scan!.started_at);

    if (isMobile) {
        return (
            <div
                onClick={onClick}
                style={{
                    padding: '14px 16px',
                    borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', gap: 10,
                    backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
                    transition: 'background-color 0.12s',
                }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{target}</span>
                    <TypeBadge type={report.type} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>…{id.slice(-10)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>·</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-sans)' }}>{relativeTime(dateIso)}</span>
                </div>
                {!isBulk ? (
                    <div onClick={e => e.stopPropagation()}>
                        <ReportsExportButtons
                            scanId={getScanId(report.scan!)}
                            downloading={downloading}
                            onExport={onExport}
                            onViewHTML={onViewHTML}
                            vertical
                        />
                    </div>
                ) : (
                    <span style={{ color: 'var(--accent-primary)', fontSize: 12, fontFamily: 'var(--font-sans)', fontWeight: 500 }}>View bulk report</span>
                )}
            </div>
        );
    }

    return (
        <div
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: 'grid',
                gridTemplateColumns: '1.5fr 80px 120px 100px 180px 100px',
                alignItems: 'center',
                gap: 16,
                padding: '12px 16px',
                borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
                transition: 'background-color 0.12s',
            }}>
            {/* TARGET */}
            <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {target}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', marginTop: 2 }}>
                    {isBulk
                        ? `${report.bulk!.total_targets} targets · ${relativeTime(dateIso)}`
                        : `Scan from ${relativeTime(dateIso)}`
                    }
                </div>
            </div>

            {/* TYPE */}
            <TypeBadge type={report.type} />

            {/* FINDINGS */}
            {isBulk ? (
                <span style={{ fontSize: 13, fontWeight: 600, color: report.bulk!.total_findings ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {report.bulk!.total_findings ?? 0}
                </span>
            ) : (
                <span style={{ fontSize: 13, fontWeight: 600, color: report.scan!.findings_count ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {report.scan!.findings_count ?? 0}
                </span>
            )}

            {/* GENERATED */}
            <div title={formatDate(dateIso)}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {relativeTime(dateIso)}
                </span>
            </div>

            {/* FORMATS / EXPORT */}
            {!isBulk ? (
                <div onClick={e => e.stopPropagation()}>
                    <ReportsExportButtons scanId={getScanId(report.scan!)} downloading={downloading} onExport={onExport} onViewHTML={onViewHTML} />
                </div>
            ) : (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>
            )}

            {/* ACTIONS */}
            <button
                onClick={onClick}
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '6px 12px', height: 28,
                    fontSize: 12, fontWeight: 500,
                    color: 'var(--text-muted)',
                    backgroundColor: 'transparent',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-sans)',
                    transition: 'all 0.12s',
                    opacity: hovered ? 1 : 0.7,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; e.currentTarget.style.color = 'var(--accent-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
                View <ArrowRight size={12} />
            </button>
        </div>
    );
}
