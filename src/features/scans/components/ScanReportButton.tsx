'use client';
// src/features/scans/components/ScanReportButton.tsx
// Unified Pentoolkit V2 Asynchronous Report Action (FE-V2-REPORTS-1)

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { FileText, Loader2, Download, ChevronDown, Table, Lock, AlertCircle, RefreshCw, FileCode, Sliders, Share2 } from 'lucide-react';
import { useReportStatus } from '@/features/reports/hooks/use-report-status';
import { useReportProgress } from '@/features/reports/hooks/use-report-progress';
import { useGenerateReport } from '@/features/reports/hooks/use-generate-report';
import { downloadReport } from '@/features/reports/services/reports.service';
import type { ReportFormat } from '@/features/reports/types';
import { useEntitlement, useQuota } from '@/features/entitlements/hooks/use-organization-policy';
import { GenerateReportModal } from '@/features/reports/components/GenerateReportModal';
import { ShareReportModal } from '@/features/reports/components/ShareReportModal';

interface ScanReportButtonProps {
    scanId:      string;
    compact?:    boolean;
    isAiPentest?: boolean;
}

export function ScanReportButton({ scanId, compact = false, isAiPentest = false }: ScanReportButtonProps) {
    const [selectedFormat, setSelectedFormat] = useState<ReportFormat>('html');
    const [downloading, setDownloading]       = useState(false);
    const [actionError, setActionError]       = useState<string | null>(null);
    const [dropdownOpen, setDropdownOpen]     = useState(false);
    const [modalOpen, setModalOpen]           = useState(false);
    const [shareModalOpen, setShareModalOpen] = useState(false);
    const dropdownRef                         = useRef<HTMLDivElement>(null);

    // V2 Authoritative Lifecycle Polling & Mutation
    const {
        isQueued,
        isRunning,
        isReady,
        isFailed,
        isBlocked,
        isProcessing,
        reportUrl,
    } = useReportStatus(scanId);

    // Real-time progress stream — active while job is QUEUED or RUNNING
    const {
        percent: progressPercent,
        message: progressMessage,
        isStreaming,
    } = useReportProgress(scanId, isProcessing);

    const generateMutation = useGenerateReport();

    // UX-only Entitlements and Quotas
    const entitleGenerate = useEntitlement('reports.generate');
    const entitlePdf      = useEntitlement('reports.export_pdf');
    const entitleCsv      = useEntitlement('reports.export_csv');
    const { quota }       = useQuota('reports_per_month');

    const isQuotaExhausted = Boolean(
        quota && quota.limit !== null && quota.remaining !== null && quota.remaining <= 0
    );

    useEffect(() => {
        if (!dropdownOpen) return;
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [dropdownOpen]);

    const handleSelectAndGenerate = async (format: ReportFormat) => {
        setDropdownOpen(false);
        setActionError(null);
        setSelectedFormat(format);
        setDownloading(true);

        try {
            await downloadReport(scanId, format, isReady ? reportUrl : null);
        } catch (err: unknown) {
            const e = err as { message?: string };
            setActionError(e?.message ?? `Failed to download ${format.toUpperCase()} report`);
        } finally {
            setDownloading(false);
        }
    };

    const handleMainClick = () => {
        if (isProcessing) return;
        handleSelectAndGenerate(selectedFormat);
    };

    const h  = 36;
    const fs = 12;
    const px = compact ? 12 : 14;

    const busy = isProcessing || generateMutation.isPending || downloading;

    const formats: {
        key: ReportFormat;
        label: string;
        icon: React.ReactNode;
        isEntitled: boolean;
        lockReason?: string;
    }[] = [
        {
            key: 'html',
            label: 'HTML Report',
            icon: <FileText size={12} />,
            isEntitled: entitleGenerate.isEntitled,
            lockReason: 'Requires report generation entitlement',
        },
        {
            key: 'pdf',
            label: 'PDF Document',
            icon: <Download size={12} />,
            isEntitled: entitleGenerate.isEntitled && entitlePdf.isEntitled,
            lockReason: 'Requires Pro/Enterprise PDF export',
        },
        ...(isAiPentest
            ? []
            : [
                  {
                      key: 'docx' as ReportFormat,
                      label: 'Word Document (DOCX)',
                      icon: <FileText size={12} />,
                      isEntitled: entitleGenerate.isEntitled && entitlePdf.isEntitled,
                      lockReason: 'Requires Pro/Enterprise DOCX export',
                  },
                  {
                      key: 'csv' as ReportFormat,
                      label: 'CSV Data Export',
                      icon: <Table size={12} />,
                      isEntitled: entitleGenerate.isEntitled && entitleCsv.isEntitled,
                      lockReason: 'Requires CSV export entitlement',
                  },
              ]),
        {
            key: 'json',
            label: 'JSON Payload',
            icon: <FileCode size={12} />,
            isEntitled: entitleGenerate.isEntitled,
            lockReason: 'Requires report generation entitlement',
        },
    ];

    // Label for main button based on lifecycle
    let buttonLabel = 'Download Report';
    let buttonIcon  = <Download size={13} />;

    if (downloading) {
        buttonLabel = `Downloading ${selectedFormat.toUpperCase()}...`;
        buttonIcon  = <Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} />;
    } else if (generateMutation.isPending || isQueued) {
        buttonLabel = 'Report queued...';
        buttonIcon  = <Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} />;
    } else if (isRunning) {
        buttonLabel = 'Generating report...';
        buttonIcon  = <Loader2 size={13} style={{ animation: 'sd-spin 0.7s linear infinite' }} />;
    } else if (isReady) {
        buttonLabel = 'Download Report';
        buttonIcon  = <Download size={13} />;
    } else if (isFailed) {
        buttonLabel = 'Retry Report';
        buttonIcon  = <RefreshCw size={13} />;
    } else if (isBlocked) {
        buttonLabel = 'Report Unavailable';
        buttonIcon  = <AlertCircle size={13} />;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 0 : 4 }}>
            <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-flex' }}>

                {/* Main Action Button */}
                <button
                    disabled={busy || isBlocked || (!isReady && isQuotaExhausted)}
                    onClick={handleMainClick}
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        height: h, padding: `0 ${px}px`,
                        fontSize: fs, fontWeight: 500, fontFamily: 'var(--font-sans)',
                        backgroundColor: isFailed ? 'var(--sev-high-bg)' : 'var(--bg-elevated)',
                        color: isFailed ? 'var(--sev-high-text)' : 'var(--accent-primary)',
                        border: `1px solid ${isFailed ? 'var(--sev-high-border)' : 'var(--accent-border)'}`,
                        borderRight: 'none',
                        borderRadius: 'var(--radius-sm) 0 0 var(--radius-sm)',
                        cursor: (busy || isBlocked || (!isReady && isQuotaExhausted)) ? 'not-allowed' : 'pointer',
                        opacity: (busy && !isProcessing && !downloading) ? 0.7 : 1,
                        transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => {
                        if (!busy && !isBlocked) {
                            (e.currentTarget as HTMLElement).style.backgroundColor = isFailed
                                ? 'var(--sev-high-bg)'
                                : 'var(--accent-subtle)';
                        }
                    }}
                    onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.backgroundColor = isFailed
                            ? 'var(--sev-high-bg)'
                            : 'var(--bg-elevated)';
                    }}
                >
                    {buttonIcon}
                    <span>{buttonLabel}</span>
                </button>

                {/* Dropdown Toggle */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        if (!busy && !isBlocked) setDropdownOpen((o) => !o);
                    }}
                    disabled={busy || isBlocked}
                    style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        height: h, width: h,
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--accent-primary)',
                        border: '1px solid var(--accent-border)',
                        borderLeft: '1px solid var(--accent-border)',
                        borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                        cursor: (busy || isBlocked) ? 'not-allowed' : 'pointer',
                        transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => {
                        if (!busy && !isBlocked) (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)';
                    }}
                    onMouseLeave={(e) => {
                        (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
                    }}
                    aria-label="Select report format"
                >
                    <ChevronDown
                        size={13}
                        style={{
                            transform: dropdownOpen ? 'rotate(180deg)' : 'none',
                            transition: 'transform 0.15s',
                        }}
                    />
                </button>

                {/* Format Menu */}
                {dropdownOpen && (
                    <div
                        style={{
                            position: 'absolute', top: '100%', right: 0, marginTop: 4, zIndex: 50,
                            backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)', boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                            minWidth: 210, overflow: 'hidden',
                        }}
                    >
                        {/* Interactive Report View (classic scans only) */}
                        {!isAiPentest && (
                        <Link
                            href={`/dashboard/reports/${scanId}`}
                            onClick={() => setDropdownOpen(false)}
                            style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '9px 14px',
                                fontSize: 12,
                                fontFamily: 'var(--font-sans)',
                                color: 'var(--text-primary)',
                                textDecoration: 'none',
                                backgroundColor: 'transparent',
                                borderBottom: '1px solid var(--border-subtle)',
                                fontWeight: 600,
                            }}
                            onMouseEnter={(e) => {
                                (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
                            }}
                            onMouseLeave={(e) => {
                                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <FileText size={12} color="var(--accent-primary)" />
                                <span>View Interactive Report</span>
                            </div>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>↗</span>
                        </Link>
                        )}

                        {/* Quota Banner if present */}
                        {quota && quota.limit !== null && (
                            <div
                                style={{
                                    padding: '6px 12px',
                                    fontSize: 10,
                                    color: isQuotaExhausted ? 'var(--sev-high-text)' : 'var(--text-muted)',
                                    backgroundColor: isQuotaExhausted ? 'var(--sev-high-bg)' : 'var(--bg-subtle)',
                                    borderBottom: '1px solid var(--border-subtle)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    fontFamily: 'var(--font-sans)',
                                }}
                            >
                                <span>Monthly Reports:</span>
                                <span style={{ fontWeight: 600 }}>
                                    {quota.used} / {quota.limit} ({quota.remaining} left)
                                </span>
                            </div>
                        )}

                        {formats.map((f, i) => {
                            const disabled = !f.isEntitled || isQuotaExhausted;
                            return (
                                <button
                                    key={f.key}
                                    onClick={() => !disabled && handleSelectAndGenerate(f.key)}
                                    disabled={disabled || busy}
                                    style={{
                                        width: '100%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: '9px 14px',
                                        fontSize: 12,
                                        fontFamily: 'var(--font-sans)',
                                        color: disabled ? 'var(--text-faint)' : 'var(--text-secondary)',
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        borderBottom: i < formats.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                        cursor: (disabled || busy) ? 'not-allowed' : 'pointer',
                                        textAlign: 'left',
                                        opacity: disabled ? 0.6 : 1,
                                    }}
                                    title={!f.isEntitled ? f.lockReason : isQuotaExhausted ? 'Report quota reached' : undefined}
                                    onMouseEnter={(e) => {
                                        if (!disabled && !busy) {
                                            const el = e.currentTarget as HTMLElement;
                                            el.style.backgroundColor = 'var(--bg-elevated)';
                                            el.style.color = 'var(--text-primary)';
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        const el = e.currentTarget as HTMLElement;
                                        el.style.backgroundColor = 'transparent';
                                        el.style.color = disabled ? 'var(--text-faint)' : 'var(--text-secondary)';
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        {f.icon}
                                        <span>{f.label}</span>
                                    </div>
                                    {!f.isEntitled && (
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 10, color: 'var(--accent-primary)' }}>
                                            <Lock size={10} /> Upgrade
                                        </span>
                                    )}
                                </button>
                            );
                        })}

                        {/* Customize & Advanced Options trigger */}
                        <div style={{ padding: '4px', borderTop: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-subtle)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <button
                                onClick={() => {
                                    setDropdownOpen(false);
                                    setShareModalOpen(true);
                                }}
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                    padding: '6px 10px',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    fontFamily: 'var(--font-sans)',
                                    color: 'var(--text-primary)',
                                    backgroundColor: 'transparent',
                                    border: '1px solid var(--border-default)',
                                    borderRadius: 'var(--radius-xs)',
                                    cursor: 'pointer',
                                    transition: 'all var(--transition-fast)',
                                }}
                                onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-surface)';
                                }}
                                onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                                }}
                            >
                                <Share2 size={12} color="var(--accent-primary)" />
                                <span>Share Short Link...</span>
                            </button>

                            <button
                                onClick={() => {
                                    setDropdownOpen(false);
                                    setModalOpen(true);
                                }}
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 6,
                                    padding: '6px 10px',
                                    fontSize: 11,
                                    fontWeight: 600,
                                    fontFamily: 'var(--font-sans)',
                                    color: 'var(--accent-primary)',
                                    backgroundColor: 'transparent',
                                    border: '1px dashed var(--accent-border)',
                                    borderRadius: 'var(--radius-xs)',
                                    cursor: 'pointer',
                                    transition: 'all var(--transition-fast)',
                                }}
                                onMouseEnter={(e) => {
                                    (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)';
                                }}
                                onMouseLeave={(e) => {
                                    (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                                }}
                            >
                                <Sliders size={12} />
                                <span>Customize Report...</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Share Report Modal */}
            {shareModalOpen && (
                <ShareReportModal
                    isOpen={shareModalOpen}
                    scanId={scanId}
                    onClose={() => setShareModalOpen(false)}
                />
            )}

            {/* Generate Report Modal with pre-selected scan */}
            {modalOpen && (
                <GenerateReportModal
                    isOpen={modalOpen}
                    initialScanId={scanId}
                    initialFormat={selectedFormat}
                    onClose={() => setModalOpen(false)}
                    onSuccess={() => setModalOpen(false)}
                />
            )}

            {/* Real-time progress bar — shown while job is processing */}
            {isProcessing && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {/* Track */}
                    <div
                        style={{
                            height: 4,
                            width: '100%',
                            backgroundColor: 'var(--border-subtle)',
                            borderRadius: 2,
                            overflow: 'hidden',
                        }}
                    >
                        {/* Fill */}
                        <div
                            style={{
                                height: '100%',
                                width: `${isStreaming && progressPercent > 0 ? progressPercent : (isQueued ? 5 : 15)}%`,
                                backgroundColor: 'var(--accent-primary)',
                                borderRadius: 2,
                                transition: 'width 0.5s ease',
                            }}
                        />
                    </div>
                    {/* Stage label */}
                    <span
                        style={{
                            fontSize: 10,
                            color: 'var(--text-muted)',
                            fontFamily: 'var(--font-sans)',
                            letterSpacing: '0.01em',
                        }}
                    >
                        {isStreaming && progressMessage
                            ? progressMessage
                            : isQueued
                            ? 'Waiting for report worker...'
                            : 'Generating report...'}
                        {isStreaming && progressPercent > 0 && (
                            <span style={{ marginLeft: 6, color: 'var(--accent-primary)', fontWeight: 600 }}>
                                {progressPercent}%
                            </span>
                        )}
                    </span>
                </div>
            )}

            {/* Action error */}
            {actionError && (
                <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    {actionError}
                </span>
            )}
        </div>
    );
}
