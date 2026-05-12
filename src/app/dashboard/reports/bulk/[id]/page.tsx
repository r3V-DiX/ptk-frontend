'use client';
// src/app/dashboard/reports/bulk/[id]/page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getBulkReport, exportBulkScan } from '@/features/reports/services/reports.service';
import type { BulkScanReport, Finding, FindingSeverity } from '@/lib/types';

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
};

const SEVERITY_ORDER: FindingSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];

const SEVERITY_CFG: Record<FindingSeverity, { color: string; bg: string; border: string; label: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)', label: 'CRITICAL' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)',     label: 'HIGH'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)',   label: 'MEDIUM'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)',      label: 'LOW'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)',     label: 'INFO'     },
};

const EXPORT_FORMATS: { key: 'csv' | 'json' | 'html'; label: string; color: string; bg: string; border: string }[] = [
    { key: 'csv',  label: 'CSV',  color: 'var(--status-success)',  bg: 'var(--status-success-bg)', border: 'rgba(34, 197, 94, 0.30)'  },
    { key: 'json', label: 'JSON', color: 'var(--sev-medium-text)', bg: 'var(--sev-medium-bg)',     border: 'var(--sev-medium-border)' },
    { key: 'html', label: 'HTML', color: 'var(--sev-low-text)',    bg: 'var(--sev-low-bg)',        border: 'var(--sev-low-border)'    },
];

function SeverityBadge({ severity }: { severity: string }) {
    const cfg = SEVERITY_CFG[severity as FindingSeverity] ?? SEVERITY_CFG.info;
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '2px 6px', borderRadius: 'var(--radius-sm)',
            fontSize: 9, fontWeight: 700, letterSpacing: '0.05em',
            color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`,
            fontFamily: 'var(--font-sans)',
        }}>
            {cfg.label}
        </span>
    );
}

function fmtDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false,
    });
}

type TabKey = 'overview' | 'by-target' | 'all-findings';

export default function BulkReportPage() {
    const params = useParams();
    const router = useRouter();
    const bulkId = params.id as string;

    const [report, setReport] = useState<BulkScanReport | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<TabKey>('overview');
    const [sevFilter, setSevFilter] = useState<string>('all');
    const [targetFilter, setTargetFilter] = useState<string>('all');
    const [expandedFind, setExpandedFind] = useState<string | null>(null);
    const [exportLoading, setExportLoading] = useState<string | null>(null);
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchReport = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            setReport(await getBulkReport(bulkId));
        } catch (err: any) {
            const status = err?.error?.statusCode || err?.response?.status;
            setError(
                status === 404 ? 'Bulk scan not found.' :
                status === 409 ? 'Report not available yet — scan may still be running.' :
                status === 403 ? 'Not authorized.' :
                'Failed to load bulk report.'
            );
        } finally {
            setLoading(false);
        }
    }, [bulkId]);

    useEffect(() => { fetchReport(); }, [fetchReport]);

    const handleExport = async (format: 'csv' | 'json' | 'html') => {
        setExportLoading(format);
        try {
            await exportBulkScan(bulkId, format);
            showToast(`${format.toUpperCase()} export ready`);
        } catch {
            showToast(`Failed to export ${format.toUpperCase()}`, 'error');
        } finally {
            setExportLoading(null);
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '128px 24px', gap: 12, fontFamily: 'var(--font-sans)' }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loading bulk report...</span>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (error || !report) return (
        <div style={{ padding: 24, fontFamily: 'var(--font-sans)' }}>
            <button onClick={() => router.push('/dashboard/reports')} style={{
                display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 24,
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', fontSize: 13, fontFamily: 'var(--font-sans)',
            }}>
                <ArrowLeft size={14} /> Back to Reports
            </button>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}>
                <div style={{
                    width: 48, height: 48, borderRadius: 'var(--radius-md)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    backgroundColor: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)',
                    color: 'var(--sev-critical-text)', fontSize: 18, marginBottom: 16,
                }}>!</div>
                <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--sev-critical-text)', marginBottom: 4 }}>{error ?? 'Report unavailable'}</p>
                <button onClick={() => router.push('/dashboard/reports')} style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: 'var(--accent-primary)', fontSize: 13, marginTop: 12, fontFamily: 'var(--font-sans)',
                }}>
                    Back to Reports
                </button>
            </div>
        </div>
    );

    const {
        parent_target,
        tools,
        total_findings,
        severity_summary,
        targets,
        findings_by_target,
        findings_flat,
        completed_at,
        generated_at,
    } = report;

    const totalTargets = targets?.length ?? 0;

    const visibleFindings = findings_flat.filter(f => {
        const sevOk = sevFilter === 'all' || f.severity === sevFilter;
        const tgtOk = targetFilter === 'all' || f.scan_info?.target === targetFilter;
        return sevOk && tgtOk;
    });

    const TABS: { key: TabKey; label: string }[] = [
        { key: 'overview', label: 'Overview' },
        { key: 'by-target', label: `By Target (${totalTargets})` },
        { key: 'all-findings', label: `All Findings (${total_findings})` },
    ];

    return (
        <div style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 16, fontFamily: 'var(--font-sans)' }}>

            {/* Back */}
            <button onClick={() => router.push('/dashboard/reports')} style={{
                display: 'inline-flex', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', fontSize: 13, fontFamily: 'var(--font-sans)', padding: 0,
            }}
                onMouseEnter={e => { e.currentTarget.style.color = 'var(--accent-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}>
                <ArrowLeft size={14} /> Back to Reports
            </button>

            {/* Header card */}
            <div style={{ ...card, padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                    <div>
                        <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px', fontFamily: 'var(--font-mono)' }}>
                            {parent_target ?? 'Bulk Scan Report'}
                        </h1>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)' }}>{bulkId}</p>
                    </div>

                    {/* Export buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {EXPORT_FORMATS.map(({ key, label, color, bg, border }) => (
                            <button key={key}
                                onClick={() => handleExport(key)}
                                disabled={!!exportLoading}
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    padding: '6px 12px', borderRadius: 'var(--radius-sm)',
                                    fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)',
                                    color, backgroundColor: bg, border: `1px solid ${border}`,
                                    cursor: exportLoading ? 'not-allowed' : 'pointer',
                                    opacity: exportLoading ? 0.5 : 1,
                                    transition: 'opacity 0.12s',
                                }}
                                onMouseEnter={e => { if (!exportLoading) e.currentTarget.style.opacity = '0.75'; }}
                                onMouseLeave={e => { if (!exportLoading) e.currentTarget.style.opacity = '1'; }}>
                                {exportLoading === key ? (
                                    <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', border: `1.5px solid ${color}`, borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
                                ) : (
                                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M5 1v6M2 7l3 2 3-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                                )}
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Meta grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: 16, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-default)' }}>
                    {[
                        { label: 'Total Targets',  value: String(totalTargets), color: 'var(--text-primary)' },
                        { label: 'Total Findings', value: String(total_findings), color: total_findings > 0 ? 'var(--sev-medium-text)' : 'var(--text-muted)' },
                        { label: 'Critical',       value: String(severity_summary.critical), color: 'var(--sev-critical-text)' },
                        { label: 'High',           value: String(severity_summary.high), color: 'var(--sev-high-text)' },
                        { label: 'Tools',          value: (tools ?? []).join(', ') || '—', color: 'var(--text-muted)', small: true },
                    ].map(s => (
                        <div key={s.label}>
                            <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>{s.label}</p>
                            <p style={{ fontSize: 'small' in s && s.small ? 12 : 20, fontWeight: 700, color: s.color, margin: 0, fontFamily: 'small' in s && s.small ? 'var(--font-mono)' : 'var(--font-sans)' }}>{s.value}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Severity strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                {SEVERITY_ORDER.map(sev => {
                    const count = severity_summary[sev] ?? 0;
                    const cfg = SEVERITY_CFG[sev];
                    const active = sevFilter === sev;
                    return (
                        <button key={sev}
                            onClick={() => { setSevFilter(active ? 'all' : sev); setActiveTab('all-findings'); }}
                            style={{
                                padding: '12px 8px', textAlign: 'center',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: active ? cfg.bg : 'var(--bg-card)',
                                border: `1px solid ${active ? cfg.color : 'var(--border-default)'}`,
                                cursor: 'pointer', transition: 'all 0.12s',
                            }}
                            onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = cfg.color; }}
                            onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                        >
                            <div style={{ fontSize: 24, fontWeight: 700, color: count > 0 ? cfg.color : 'var(--text-muted)' }}>{count}</div>
                            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginTop: 2 }}>{sev}</div>
                        </button>
                    );
                })}
            </div>

            {/* Tabs */}
            <div style={{ borderBottom: '1px solid var(--border-default)' }}>
                <div style={{ display: 'flex', gap: 0 }}>
                    {TABS.map(({ key, label }) => {
                        const active = activeTab === key;
                        return (
                            <button key={key} onClick={() => setActiveTab(key)}
                                style={{
                                    padding: '10px 16px', fontSize: 12, fontWeight: 600,
                                    textTransform: 'uppercase', letterSpacing: '0.04em',
                                    color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                                    borderBottom: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                    marginBottom: -1, background: 'none', border: 'none',
                                    borderBottomStyle: 'solid', cursor: 'pointer',
                                    fontFamily: 'var(--font-sans)', transition: 'color 0.12s',
                                }}>
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Tab: Overview */}
            {activeTab === 'overview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {total_findings > 0 && (
                        <div style={{ ...card, padding: 20 }}>
                            <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>Severity Distribution</p>
                            <div style={{ display: 'flex', borderRadius: 'var(--radius-sm)', overflow: 'hidden', height: 12, backgroundColor: 'var(--bg-elevated)', marginBottom: 12 }}>
                                {SEVERITY_ORDER.map(sev => {
                                    const count = severity_summary[sev] ?? 0;
                                    const pct = total_findings > 0 ? (count / total_findings) * 100 : 0;
                                    return pct === 0 ? null : <div key={sev} style={{ width: `${pct}%`, backgroundColor: SEVERITY_CFG[sev].color }} title={`${sev}: ${count}`} />;
                                })}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                                {SEVERITY_ORDER.map(sev => {
                                    const count = severity_summary[sev] ?? 0;
                                    const cfg = SEVERITY_CFG[sev];
                                    return (
                                        <div key={sev} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cfg.color }} />
                                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                {sev}: <span style={{ fontWeight: 600, color: count > 0 ? cfg.color : 'var(--text-muted)' }}>{count}</span>
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div style={{ ...card, padding: 20 }}>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>Findings by Target</p>
                        {targets.length === 0 ? (
                            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No targets</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {targets.slice(0, 15).map(target => {
                                    const count = findings_by_target[target]?.length ?? 0;
                                    const pct = total_findings > 0 ? (count / total_findings) * 100 : 0;
                                    return (
                                        <div key={target}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                                                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }}>{target}</span>
                                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{count} finding{count !== 1 ? 's' : ''}</span>
                                            </div>
                                            <div style={{ width: '100%', height: 4, borderRadius: 'var(--radius-sm)', overflow: 'hidden', backgroundColor: 'var(--bg-elevated)' }}>
                                                <div style={{ width: `${pct}%`, height: '100%', borderRadius: 'var(--radius-sm)', backgroundColor: count === 0 ? 'var(--border-default)' : 'var(--accent-primary)', transition: 'width 0.5s ease' }} />
                                            </div>
                                        </div>
                                    );
                                })}
                                {targets.length > 15 && (
                                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>+{targets.length - 15} more targets</p>
                                )}
                            </div>
                        )}
                    </div>

                    <div style={{ ...card, padding: 20 }}>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>Scan Details</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
                            {[
                                { label: 'Bulk Scan ID', value: bulkId },
                                { label: 'Parent Domain', value: parent_target ?? '—' },
                                { label: 'Tools', value: (tools ?? []).join(', ') || '—' },
                                { label: 'Total Targets', value: String(totalTargets) },
                                { label: 'Total Findings', value: String(total_findings) },
                                { label: 'Completed', value: fmtDate(completed_at) },
                                { label: 'Generated', value: fmtDate(generated_at) },
                            ].map(({ label, value }) => (
                                <div key={label} style={{
                                    display: 'flex', alignItems: 'baseline', gap: 10,
                                    padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                                    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                                }}>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', minWidth: 90, flexShrink: 0 }}>{label}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', wordBreak: 'break-all', fontFamily: (label === 'Bulk Scan ID' || label === 'Parent Domain') ? 'var(--font-mono)' : 'var(--font-sans)' }}>{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Tab: By Target */}
            {activeTab === 'by-target' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {targets.length === 0 ? (
                        <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}>
                            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No targets</p>
                        </div>
                    ) : targets.map(target => {
                        const tFindings = findings_by_target[target] ?? [];
                        const bySev = SEVERITY_ORDER.reduce((acc, s) => {
                            acc[s] = tFindings.filter(f => f.severity === s).length;
                            return acc;
                        }, {} as Record<FindingSeverity, number>);

                        return (
                            <div key={target} style={{ ...card, overflow: 'hidden' }}>
                                <div style={{
                                    padding: '12px 16px',
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
                                    borderBottom: '1px solid var(--border-default)',
                                    backgroundColor: 'var(--bg-elevated)',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{target}</span>
                                        <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                                            {tFindings.length} finding{tFindings.length !== 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {SEVERITY_ORDER.map(sev => {
                                            const count = bySev[sev];
                                            if (!count) return null;
                                            const cfg = SEVERITY_CFG[sev];
                                            return <span key={sev} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', fontWeight: 700, color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}>{count} {sev}</span>;
                                        })}
                                    </div>
                                </div>

                                {tFindings.length === 0 ? (
                                    <div style={{ padding: '16px' }}>
                                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>No findings for this target</p>
                                    </div>
                                ) : (
                                    tFindings.map((finding, idx) => {
                                        const cfg = SEVERITY_CFG[finding.severity as FindingSeverity] ?? SEVERITY_CFG.info;
                                        const isExpanded = expandedFind === finding.id;
                                        return (
                                            <div key={finding.id} style={{ borderBottom: idx < tFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                                <div
                                                    onClick={() => setExpandedFind(isExpanded ? null : finding.id)}
                                                    style={{ padding: '10px 16px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 10, transition: 'background-color 0.1s' }}
                                                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                                                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cfg.color, marginTop: 4, flexShrink: 0 }} />
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                            <SeverityBadge severity={finding.severity} />
                                                            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{finding.title}</span>
                                                        </div>
                                                        {finding.description && <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{finding.description}</p>}
                                                    </div>
                                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', transform: isExpanded ? 'rotate(180deg)' : 'none', display: 'inline-block', transition: 'transform .15s', flexShrink: 0 }}>▾</span>
                                                </div>
                                                {isExpanded && (
                                                    <div style={{ padding: '0 16px 16px 34px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: `1px solid ${cfg.border}`, backgroundColor: cfg.bg }}>
                                                        {finding.description && (
                                                            <div style={{ paddingTop: 12 }}>
                                                                <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Description</p>
                                                                <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text-secondary)', margin: 0 }}>{finding.description}</p>
                                                            </div>
                                                        )}
                                                        {finding.evidence && (
                                                            <div>
                                                                <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Evidence</p>
                                                                <pre style={{ fontSize: 11, padding: 12, borderRadius: 'var(--radius-sm)', overflow: 'auto', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0, fontFamily: 'var(--font-mono)' }}>{finding.evidence}</pre>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Tab: All Findings */}
            {activeTab === 'all-findings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Filters */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Severity:</span>
                        {(['all', ...SEVERITY_ORDER] as const).map(sev => {
                            const active = sevFilter === sev;
                            const cfg = sev !== 'all' ? SEVERITY_CFG[sev] : null;
                            const count = sev === 'all' ? total_findings : (severity_summary[sev] ?? 0);
                            return (
                                <button key={sev} onClick={() => setSevFilter(sev)}
                                    style={{
                                        padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                                        fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-sans)',
                                        color: active ? (cfg?.color ?? 'var(--accent-primary)') : 'var(--text-muted)',
                                        backgroundColor: active ? (cfg?.bg ?? 'var(--accent-subtle)') : 'var(--bg-card)',
                                        border: `1px solid ${active ? (cfg?.border ?? 'var(--accent-border)') : 'var(--border-default)'}`,
                                        cursor: 'pointer', transition: 'all 0.12s',
                                    }}>
                                    {sev === 'all' ? 'All' : sev} ({count})
                                </button>
                            );
                        })}

                        {targets.length > 1 && (
                            <>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 8 }}>Target:</span>
                                <select
                                    value={targetFilter}
                                    onChange={e => setTargetFilter(e.target.value)}
                                    style={{
                                        padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                                        fontSize: 11, fontFamily: 'var(--font-sans)',
                                        backgroundColor: 'var(--bg-elevated)',
                                        border: '1px solid var(--border-default)',
                                        color: 'var(--text-primary)',
                                    }}>
                                    <option value="all">All Targets</option>
                                    {targets.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </>
                        )}

                        {(sevFilter !== 'all' || targetFilter !== 'all') && (
                            <button
                                onClick={() => { setSevFilter('all'); setTargetFilter('all'); }}
                                style={{
                                    padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                                    fontSize: 11, fontFamily: 'var(--font-sans)',
                                    color: 'var(--text-muted)', backgroundColor: 'transparent',
                                    border: '1px solid var(--border-default)',
                                    cursor: 'pointer',
                                }}>
                                Clear
                            </button>
                        )}
                    </div>

                    {/* Findings list */}
                    <div style={{ ...card, overflow: 'hidden' }}>
                        {visibleFindings.length === 0 ? (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 24px' }}>
                                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No findings match the current filters</p>
                            </div>
                        ) : (
                            visibleFindings.map((finding, idx) => {
                                const cfg = SEVERITY_CFG[finding.severity as FindingSeverity] ?? SEVERITY_CFG.info;
                                const isExpanded = expandedFind === finding.id;
                                const fTarget = finding.scan_info?.target ?? finding.target ?? '—';
                                return (
                                    <div key={finding.id} style={{ borderBottom: idx < visibleFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                        <div
                                            onClick={() => setExpandedFind(isExpanded ? null : finding.id)}
                                            style={{ padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 10, transition: 'background-color 0.1s' }}
                                            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                                            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cfg.color, marginTop: 4, flexShrink: 0 }} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
                                                    <SeverityBadge severity={finding.severity} />
                                                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{finding.title}</span>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: 'var(--text-muted)' }}>
                                                    <span>target: <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{fTarget}</span></span>
                                                    <span>tool: <span style={{ color: 'var(--accent-primary)' }}>{finding.tool}</span></span>
                                                    {finding.is_false_positive && <span style={{ color: 'var(--sev-medium-text)' }}>false positive</span>}
                                                </div>
                                            </div>
                                            <span style={{ fontSize: 11, color: 'var(--text-muted)', transform: isExpanded ? 'rotate(180deg)' : 'none', display: 'inline-block', transition: 'transform .15s', flexShrink: 0 }}>▾</span>
                                        </div>
                                        {isExpanded && (
                                            <div style={{ padding: '0 16px 16px 34px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: `1px solid ${cfg.border}`, backgroundColor: cfg.bg }}>
                                                {finding.description && (
                                                    <div style={{ paddingTop: 12 }}>
                                                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Description</p>
                                                        <p style={{ fontSize: 12, lineHeight: 1.6, color: 'var(--text-secondary)', margin: 0 }}>{finding.description}</p>
                                                    </div>
                                                )}
                                                {finding.evidence && (
                                                    <div>
                                                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Evidence</p>
                                                        <pre style={{ fontSize: 11, padding: 12, borderRadius: 'var(--radius-sm)', overflow: 'auto', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0, fontFamily: 'var(--font-mono)' }}>{finding.evidence}</pre>
                                                    </div>
                                                )}
                                                {finding.notes && (
                                                    <div>
                                                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Notes</p>
                                                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>{finding.notes}</p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div style={{
                    position: 'fixed', bottom: 24, right: 24, zIndex: 50,
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '10px 18px',
                    backgroundColor: toast.type === 'success' ? 'var(--accent-subtle)' : 'var(--sev-critical-bg)',
                    border: `1px solid ${toast.type === 'success' ? 'var(--accent-border)' : 'var(--sev-critical-border)'}`,
                    color: toast.type === 'success' ? 'var(--accent-primary)' : 'var(--sev-critical-text)',
                    borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 500,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                    fontFamily: 'var(--font-sans)',
                }}>
                    {toast.msg}
                </div>
            )}

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
