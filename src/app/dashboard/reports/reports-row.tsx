'use client';
// src/app/dashboard/reports/reports-row.tsx

import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { relativeTime } from '@/lib/utils/time';
export { relativeTime } from '@/lib/utils/time';

const SEV: { key: string; dot: string }[] = [
    { key: 'critical', dot: 'var(--sev-critical-dot)' },
    { key: 'high',     dot: 'var(--sev-high-dot)'     },
    { key: 'medium',   dot: 'var(--sev-medium-dot)'   },
    { key: 'low',      dot: 'var(--sev-low-dot)'      },
    { key: 'info',     dot: 'var(--sev-info-dot)'     },
];

function SeverityMiniBar({ bySev }: { bySev: Record<string, number> | null | undefined }) {
    if (!bySev) return null;
    const nonZero = SEV.filter(s => (bySev[s.key] ?? 0) > 0);
    if (nonZero.length === 0) return null;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 5 }}>
            <div style={{ display: 'flex', height: 2, borderRadius: 2, overflow: 'hidden', gap: 1 }}>
                {nonZero.map(s => (
                    <div key={s.key} style={{ flex: bySev[s.key], backgroundColor: s.dot, opacity: 0.75 }} />
                ))}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {nonZero.map(s => (
                    <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10, fontWeight: 500, color: 'var(--text-muted)' }}>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: s.dot, opacity: 0.75 }} />
                        {bySev[s.key]}
                    </span>
                ))}
            </div>
        </div>
    );
}

import ReportsExportButtons from './ReportsExportButtons';
import { getScanId, TYPE_BADGE, REPORT_TABLE_GRID, type Scan, type BulkScan } from './shared';

export type ReportType = 'single' | 'scheduled' | 'bulk';

export interface UnifiedReport {
    key: string;
    type: ReportType;
    sortDate: string;
    scan?: Scan;
    bulk?: BulkScan;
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
            padding: '2px 8px', fontSize: 9, fontWeight: 600,
            letterSpacing: '0.06em', textTransform: 'uppercase',
            color: cfg.color, backgroundColor: cfg.bg,
            border: `1px solid ${cfg.border}`,
            borderRadius: 20, flexShrink: 0,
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
            borderRadius: 10, fontSize: 12, fontWeight: 500,
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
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
            gridTemplateColumns: REPORT_TABLE_GRID,
            alignItems: 'center',
            gap: 16,
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-subtle)',
            opacity: 1 - idx * 0.13,
        }}>
            <div>
                <div className="ptk-skeleton" style={{ height: 13, width: '65%', borderRadius: 6, marginBottom: 6 }} />
                <div className="ptk-skeleton" style={{ height: 10, width: '40%', borderRadius: 6 }} />
            </div>
            <div className="ptk-skeleton" style={{ height: 20, width: 56, borderRadius: 20 }} />
            <div className="ptk-skeleton" style={{ height: 14, width: 64, borderRadius: 6 }} />
            <div className="ptk-skeleton" style={{ height: 13, width: 60, borderRadius: 6 }} />
            <div className="ptk-skeleton" style={{ height: 26, width: '100%', borderRadius: 6 }} />
            <div className="ptk-skeleton" style={{ height: 28, width: 72, borderRadius: 8 }} />
        </div>
    );
}

interface RowProps {
    report: UnifiedReport;
    downloading: Record<string, boolean>;
    generating: Record<string, boolean>;
    onDownload: (e: React.MouseEvent, scanId: string, format: 'html' | 'pdf' | 'docx' | 'csv' | 'json') => void;
    onClick: () => void;
    isLast: boolean;
    isMobile: boolean;
}

export function ReportRow({ report, downloading, generating, onDownload, onClick, isLast, isMobile }: RowProps) {
    const [hovered, setHovered] = useState(false);

    const isBulk  = report.type === 'bulk' && report.bulk;
    const target  = isBulk ? (report.bulk!.parent_target ?? `${report.bulk!.total_targets} targets`) : report.scan!.target;
    const id      = isBulk ? report.bulk!.id : getScanId(report.scan!);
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
                    display: 'flex', flexDirection: 'column', gap: 9,
                    backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
                    transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1.3 }}>{target}</span>
                    <TypeBadge type={report.type} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>…{id.slice(-8)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>·</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{relativeTime(dateIso)}</span>
                </div>
                {!isBulk ? (() => {
                    const scanId = getScanId(report.scan!);
                    return (
                        <div onClick={e => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <ReportsExportButtons scanId={scanId} downloading={downloading} onDownload={onDownload} vertical />
                        </div>
                    );
                })() : (
                    <span style={{ color: 'var(--accent-primary)', fontSize: 12, fontWeight: 500 }}>View bulk report</span>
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
                gridTemplateColumns: REPORT_TABLE_GRID,
                alignItems: 'center',
                gap: 16,
                padding: '14px 20px',
                borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
                transition: 'background-color 0.15s ease',
            }}
        >
            {/* TARGET */}
            <div style={{ minWidth: 0, paddingRight: 8 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.4 }}>
                    {target}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', marginTop: 2, lineHeight: 1.45 }}>
                    <span>{isBulk ? `${report.bulk!.total_targets} targets` : 'Single Scan'}</span>
                    <span>·</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>…{id.slice(-8)}</span>
                </div>
            </div>

            {/* TYPE */}
            <div>
                <TypeBadge type={report.type} />
            </div>

            {/* FINDINGS */}
            {isBulk ? (
                <div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: report.bulk!.total_findings ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1 }}>
                        {report.bulk!.total_findings ?? 0}
                    </span>
                    <p style={{ margin: '2px 0 0', fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        across {report.bulk!.total_targets} targets
                    </p>
                </div>
            ) : (
                <div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: report.scan!.findings_count ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1 }}>
                        {report.scan!.findings_count ?? 0}
                    </span>
                    <SeverityMiniBar bySev={report.scan!.findings_by_severity} />
                </div>
            )}

            {/* GENERATED */}
            <div title={formatDate(dateIso)}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1, whiteSpace: 'nowrap' }}>
                    {relativeTime(dateIso)}
                </span>
            </div>

            {/* EXPORT */}
            {!isBulk ? (() => {
                const scanId = getScanId(report.scan!);
                return (
                    <div onClick={e => e.stopPropagation()} style={{ minWidth: 0 }}>
                        <ReportsExportButtons scanId={scanId} downloading={downloading} onDownload={onDownload} />
                    </div>
                );
            })() : (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>
            )}

            {/* VIEW BUTTON */}
            <div>
                <button
                    onClick={e => { e.stopPropagation(); onClick(); }}
                    style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                        width: 72, height: 28,
                        fontSize: 11.5, fontWeight: 500,
                        color: hovered ? 'var(--accent-primary)' : 'var(--text-muted)',
                        backgroundColor: hovered ? 'var(--accent-subtle)' : 'transparent',
                        border: `1px solid ${hovered ? 'var(--accent-border)' : 'var(--border-default)'}`,
                        borderRadius: 6,
                        cursor: 'pointer',
                        fontFamily: 'var(--font-sans)',
                        transition: 'all 0.15s ease',
                        flexShrink: 0,
                    }}
                >
                    View <ArrowRight size={11} />
                </button>
            </div>
        </div>
    );
}
