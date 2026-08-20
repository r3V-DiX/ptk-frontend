'use client';
// src/app/dashboard/reports/reports-row.tsx

import React, { useState, useRef, useEffect } from 'react';
import {
    ArrowRight,
    MoreHorizontal,
    FileText,
    FileCode,
    Table,
    Download,
    ExternalLink,
    Copy,
    Check,
    RefreshCw,
    AlertCircle,
    CheckCircle2,
    Clock,
} from 'lucide-react';
import { relativeTime } from '@/lib/utils/time';
export { relativeTime } from '@/lib/utils/time';
import {
    getScanId,
    TYPE_BADGE,
    getAssessmentTitle,
    formatReportDate,
    type Scan,
    type BulkScan,
} from './shared';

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
            padding: '2px 7px', fontSize: 10, fontWeight: 600,
            letterSpacing: '0.04em', textTransform: 'capitalize',
            color: cfg.color, backgroundColor: cfg.bg,
            border: `1px solid ${cfg.border}`,
            borderRadius: 6, flexShrink: 0,
            fontFamily: 'var(--font-sans)',
        }}>
            {cfg.label}
        </span>
    );
}

export function StatusBadge({ status }: { status: string }) {
    const s = (status || '').toLowerCase();
    if (s === 'completed' || s === 'ready') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[rgba(34,197,94,0.25)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-success)]" />
                Completed
            </span>
        );
    }
    if (s === 'running' || s === 'in_progress') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--status-info-bg)] text-[var(--status-info)] border border-[rgba(59,130,246,0.25)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-info)] animate-pulse" />
                Running
            </span>
        );
    }
    if (s === 'failed' || s === 'error') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sev-critical-dot)]" />
                Failed
            </span>
        );
    }
    if (s === 'queued' || s === 'pending') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--warning-dim)] text-[var(--warning-text)] border border-[var(--warning-border)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--warning-text)]" />
                Queued
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)]" />
            {status}
        </span>
    );
}

interface ActionMenuProps {
    scanId: string;
    isBulk: boolean;
    onDownload: (e: React.MouseEvent, scanId: string, format: 'html' | 'pdf' | 'docx' | 'csv' | 'json') => void;
    downloading: Record<string, boolean>;
    scanLink?: string;
    onView: () => void;
}

export function ReportActionMenu({ scanId, isBulk, onDownload, downloading, scanLink, onView }: ActionMenuProps) {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    const handleCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (typeof window !== 'undefined') {
            const url = `${window.location.origin}/dashboard/reports/${isBulk ? `bulk/${scanId}` : scanId}`;
            navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const EXPORT_OPTIONS: { key: 'pdf' | 'html' | 'docx' | 'csv' | 'json'; label: string; icon: React.ReactNode }[] = [
        { key: 'pdf',  label: 'Download PDF',  icon: <FileText size={13} className="text-[#B45309]" /> },
        { key: 'html', label: 'Download HTML', icon: <FileCode size={13} className="text-[#6366F1]" /> },
        { key: 'docx', label: 'Download Word (DOCX)', icon: <FileText size={13} className="text-[#2563EB]" /> },
        { key: 'csv',  label: 'Export CSV Data', icon: <Table size={13} className="text-[#047857]" /> },
        { key: 'json', label: 'Export JSON Payload', icon: <FileCode size={13} className="text-[#8B5CF6]" /> },
    ];

    return (
        <div ref={menuRef} className="relative inline-block text-left" onClick={e => e.stopPropagation()}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                aria-label="More report actions"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
                <MoreHorizontal size={15} />
            </button>

            {open && (
                <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl z-50 py-1.5 animate-fadeUp">
                    <button
                        type="button"
                        onClick={() => { setOpen(false); onView(); }}
                        className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 transition-colors cursor-pointer border-none bg-transparent"
                    >
                        <ArrowRight size={13} className="text-[var(--accent-primary)]" />
                        <span>View Full Report</span>
                    </button>

                    <div className="my-1 border-t border-[var(--border-subtle)]" />

                    {!isBulk && EXPORT_OPTIONS.map(({ key, label, icon }) => {
                        const busy = !!downloading[`${scanId}-${key}`];
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={e => {
                                    onDownload(e, scanId, key);
                                    setOpen(false);
                                }}
                                disabled={busy}
                                className="w-full px-3.5 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 transition-colors cursor-pointer border-none bg-transparent"
                            >
                                <div className="flex items-center gap-2.5">
                                    {icon}
                                    <span>{label}</span>
                                </div>
                                {busy && <RefreshCw size={11} className="animate-spin text-[var(--accent-primary)]" />}
                            </button>
                        );
                    })}

                    <div className="my-1 border-t border-[var(--border-subtle)]" />

                    <button
                        type="button"
                        onClick={handleCopy}
                        className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 transition-colors cursor-pointer border-none bg-transparent"
                    >
                        {copied ? <Check size={13} className="text-[var(--status-success)]" /> : <Copy size={13} />}
                        <span>{copied ? 'Link Copied!' : 'Copy Report Link'}</span>
                    </button>

                    {scanLink && (
                        <a
                            href={scanLink}
                            className="w-full px-3.5 py-2 text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center gap-2.5 transition-colors no-underline block"
                        >
                            <ExternalLink size={13} />
                            <span>View Scan Telemetry</span>
                        </a>
                    )}
                </div>
            )}
        </div>
    );
}

export function SkeletonRow({ idx }: { idx: number }) {
    return (
        <div
            style={{ opacity: 1 - idx * 0.14 }}
            className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
            <div className="space-y-2 flex-1">
                <div className="ptk-skeleton h-4 w-48 rounded-md" />
                <div className="ptk-skeleton h-3 w-64 rounded-md" />
                <div className="ptk-skeleton h-2.5 w-36 rounded-md" />
            </div>
            <div className="space-y-2 w-48">
                <div className="ptk-skeleton h-3.5 w-24 rounded-md" />
                <div className="ptk-skeleton h-2.5 w-40 rounded-md" />
            </div>
            <div className="flex items-center gap-2">
                <div className="ptk-skeleton h-8 w-24 rounded-lg" />
                <div className="ptk-skeleton h-8 w-8 rounded-lg" />
            </div>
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

export function ReportRow({ report, downloading, onDownload, onClick, isLast }: RowProps) {
    const isBulk  = report.type === 'bulk' && report.bulk;
    const target  = isBulk ? (report.bulk!.parent_target ?? `${report.bulk!.total_targets} Targets`) : report.scan!.target;
    const id      = isBulk ? report.bulk!.id : getScanId(report.scan!);
    const status  = isBulk ? report.bulk!.status : (report.scan!.status || 'completed');
    const dateIso = isBulk
        ? (report.bulk!.completed_at ?? report.bulk!.created_at)
        : (report.scan!.completed_at ?? report.scan!.started_at);

    const tools = isBulk ? (report.bulk!.tools ?? []) : (report.scan!.tools ?? report.scan!.tools_used ?? []);
    const preset = isBulk ? report.bulk!.preset : report.scan!.preset;
    const assessmentTitle = getAssessmentTitle(preset, tools, Boolean(isBulk));
    const dateInfo = formatReportDate(dateIso);

    const totalFindings = isBulk
        ? (report.bulk!.total_findings ?? 0)
        : (report.scan!.findings_count ?? 0);

    const bySev = report.scan?.findings_by_severity || null;
    const criticalCount = bySev?.critical ?? 0;
    const highCount = bySev?.high ?? 0;
    const medCount = bySev?.medium ?? 0;
    const lowCount = bySev?.low ?? 0;

    return (
        <div
            onClick={onClick}
            className={`p-4 sm:p-5 hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer group flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                isLast ? '' : 'border-b border-[var(--border-subtle)]'
            }`}
        >
            {/* Left Column: Target + Assessment Type + Metadata */}
            <div className="flex-1 min-w-0 pr-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono font-bold text-sm sm:text-base text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate max-w-md">
                        {target}
                    </span>
                    <StatusBadge status={status} />
                    <TypeBadge type={report.type} />
                </div>
                <div className="text-xs font-semibold text-[var(--text-secondary)] mt-1">
                    {assessmentTitle}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-1 flex items-center gap-1.5 flex-wrap font-sans">
                    <span>{dateInfo.dateStr}</span>
                    <span>·</span>
                    <span>{relativeTime(dateIso)}</span>
                    {isBulk && <span>· {report.bulk!.total_targets} assets</span>}
                </div>
            </div>

            {/* Middle Column: Findings Summary */}
            <div className="md:w-56 lg:w-64 flex-shrink-0">
                <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <span>{totalFindings} {totalFindings === 1 ? 'finding' : 'findings'}</span>
                </div>
                {totalFindings > 0 ? (
                    <div className="flex items-center gap-2.5 text-[11px] mt-1.5 flex-wrap">
                        {criticalCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--sev-critical-text)] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[var(--sev-critical-dot)]" />
                                {criticalCount} Critical
                            </span>
                        )}
                        {highCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--sev-high-text)] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[var(--sev-high-dot)]" />
                                {highCount} High
                            </span>
                        )}
                        {medCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--sev-medium-text)] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[var(--sev-medium-dot)]" />
                                {medCount} Med
                            </span>
                        )}
                        {lowCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--sev-low-text)] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[var(--sev-low-dot)]" />
                                {lowCount} Low
                            </span>
                        )}
                    </div>
                ) : (
                    <span className="text-[11px] text-[var(--text-muted)] mt-1 block">Clean assessment</span>
                )}
            </div>

            {/* Right Column: Actions */}
            <div className="flex items-center gap-2 flex-shrink-0" onClick={e => e.stopPropagation()}>
                <button
                    type="button"
                    onClick={onClick}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-bold bg-[var(--accent-subtle)] hover:bg-[var(--accent-primary)] text-[var(--accent-primary-text)] hover:text-white border border-[var(--accent-border)] transition-all cursor-pointer shadow-2xs"
                >
                    <span>View Report</span>
                    <ArrowRight size={12} />
                </button>

                <ReportActionMenu
                    scanId={id}
                    isBulk={Boolean(isBulk)}
                    onDownload={onDownload}
                    downloading={downloading}
                    scanLink={report.scan ? `/dashboard/scans/${getScanId(report.scan)}` : undefined}
                    onView={onClick}
                />
            </div>
        </div>
    );
}
