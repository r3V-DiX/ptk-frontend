'use client';
// src/app/dashboard/reports/[id]/page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Copy, Check } from 'lucide-react';
import ScanInsightsCard from '@/components/scans/ScanInsightsCard';
import {
    getScanReport,
    exportScan,
    viewHtmlReport,
    type ScanReportData,
    type ReportFinding,
} from '@/features/reports/services/reports.service';
import ReportsExportButtons from '../ReportsExportButtons';
import type { ExportFormat } from '@/features/reports/services/reports.service';

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
};

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
type Severity = typeof SEVERITY_ORDER[number];

const SEVERITY_CFG: Record<Severity, { color: string; bg: string; border: string; label: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)', label: 'CRITICAL' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)',     label: 'HIGH'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)',   label: 'MEDIUM'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)',      label: 'LOW'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--sev-info-border)',     label: 'INFO'     },
};

const TOOL_ACCENT: Record<string, string> = {
    nmap: 'var(--accent-primary)', httpx: 'var(--status-info)', nuclei: 'var(--sev-critical-text)', nikto: 'var(--sev-high-text)',
    wpscan: 'var(--status-success)', subfinder: 'var(--accent-primary-text)', waf: 'var(--sev-high-text)', dmarc: 'var(--status-info)',
    tlsinfo: 'var(--status-success)', headers: 'var(--accent-primary-text)', cors: 'var(--status-info)', dns: 'var(--status-success)',
    takeover: 'var(--sev-critical-text)',
};

function SeverityBadge({ severity }: { severity: string }) {
    const cfg = SEVERITY_CFG[severity as Severity] ?? SEVERITY_CFG.info;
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

function RawOutputViewer({ toolRawOutputs }: { toolRawOutputs: Record<string, string> }) {
    const [activeTool, setActiveTool] = useState<string | null>(null);
    const [copied, setCopied] = useState(false);
    const tools = Object.entries(toolRawOutputs).filter(([, raw]) => raw?.trim());

    useEffect(() => {
        if (tools.length > 0 && !activeTool) setActiveTool(tools[0][0]);
    }, [tools, activeTool]);

    if (tools.length === 0) return (
        <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>No raw output captured for this scan</p>
        </div>
    );

    const activeRaw = activeTool ? (toolRawOutputs[activeTool] ?? '') : '';
    const trimmed = activeRaw.trim();
    const formatLabel = trimmed.startsWith('<') ? 'XML' : (trimmed.startsWith('{') || trimmed.startsWith('[')) ? 'JSON' : 'TEXT';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {tools.map(([tool, raw]) => {
                    const accent = TOOL_ACCENT[tool] ?? 'var(--accent-primary)';
                    const isActive = activeTool === tool;
                    return (
                        <button key={tool} onClick={() => setActiveTool(tool)}
                            style={{
                                padding: '6px 12px', borderRadius: 'var(--radius-sm)',
                                fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)',
                                color: isActive ? 'var(--text-inverse)' : 'var(--text-muted)',
                                backgroundColor: isActive ? accent : 'var(--bg-card)',
                                border: `1px solid ${isActive ? accent : 'var(--border-default)'}`,
                                cursor: 'pointer', transition: 'all 0.12s',
                            }}>
                            {tool}
                            <span style={{ marginLeft: 6, opacity: 0.6, fontSize: 10 }}>{(raw.length / 1024).toFixed(1)}kb</span>
                        </button>
                    );
                })}
            </div>
            {activeTool && (
                <div style={{ ...card, overflow: 'hidden' }}>
                    <div style={{
                        padding: '10px 16px',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-elevated)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: TOOL_ACCENT[activeTool] ?? 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>{activeTool}</span>
                            <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{formatLabel}</span>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{activeRaw.length.toLocaleString()} chars</span>
                        </div>
                        <button onClick={() => { navigator.clipboard.writeText(activeRaw).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                                fontSize: 11, fontFamily: 'var(--font-sans)',
                                color: copied ? 'var(--status-success)' : 'var(--text-muted)',
                                backgroundColor: 'var(--bg-card)',
                                border: `1px solid ${copied ? 'var(--status-success-bg)' : 'var(--border-default)'}`,
                                cursor: 'pointer', transition: 'all 0.12s',
                            }}>
                            {copied ? <Check size={11} /> : <Copy size={11} />}
                            {copied ? 'Copied' : 'Copy'}
                        </button>
                    </div>
                    <pre style={{
                        fontFamily: 'var(--font-mono)', fontSize: 12,
                        backgroundColor: 'var(--bg-primary)',
                        color: 'var(--text-primary)',
                        padding: '16px 20px',
                        maxHeight: '60vh', overflow: 'auto',
                        whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                        lineHeight: 1.7, margin: 0,
                    }}>
                        {activeRaw}
                    </pre>
                </div>
            )}
        </div>
    );
}

function fmtDuration(secs: number | null | undefined): string {
    if (!secs) return '—';
    if (secs < 60) return `${secs}s`;
    const m = Math.floor(secs / 60), s = secs % 60;
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function fmtDate(iso: string | null | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ReportDetailPage() {
    const params = useParams();
    const router = useRouter();
    const scanId = params.id as string;

    const [report, setReport] = useState<ScanReportData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [activeTab, setActiveTab] = useState<'overview' | 'findings' | 'by-tool' | 'raw' | 'ai'>('overview');
    const [severityFilter, setSeverityFilter] = useState<string>('all');
    const [expandedFinding, setExpandedFinding] = useState<string | null>(null);
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3000);
    };

    const fetchReport = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            setReport(await getScanReport(scanId));
        } catch (err: any) {
            const status = err?.error?.statusCode || err?.response?.status;
            setError(status === 404 ? 'Scan not found.' : status === 400 ? 'Scan is not completed yet.' : status === 403 ? 'Not authorized.' : 'Failed to load report.');
        } finally { setLoading(false); }
    }, [scanId]);

    useEffect(() => { fetchReport(); }, [fetchReport]);

    const handleExport = async (e: React.MouseEvent, sid: string, format: ExportFormat) => {
        e.stopPropagation();
        const key = `${sid}-${format}`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try { await exportScan(sid, format); showToast(`${format.toUpperCase()} ready`); }
        catch { showToast(`Failed to export ${format.toUpperCase()}`, 'error'); }
        finally { setDownloading(prev => ({ ...prev, [key]: false })); }
    };

    const handleViewHTML = async (e: React.MouseEvent, sid: string) => {
        e.stopPropagation();
        const key = `${sid}-html`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try { await viewHtmlReport(sid); showToast('HTML report opened'); }
        catch { showToast('HTML report not available yet', 'error'); }
        finally { setDownloading(prev => ({ ...prev, [key]: false })); }
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '128px 24px', gap: 12, fontFamily: 'var(--font-sans)' }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Loading report...</span>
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
        target, tools, status, started_at, completed_at,
        severity_counts,
        findings_by_tool,
        findings,
        tool_raw_outputs,
    } = report;

    const totalFindings = findings?.length ?? 0;
    const toolRawOutputs = tool_raw_outputs ?? {};
    const rawCount = Object.values(toolRawOutputs).filter(r => r?.trim()).length;

    const filteredFindings = severityFilter === 'all'
        ? (findings ?? [])
        : (findings ?? []).filter(f => f.severity === severityFilter);

    const TABS = [
        { key: 'overview' as const, label: 'Overview' },
        { key: 'findings' as const, label: `Findings (${totalFindings})` },
        { key: 'by-tool' as const, label: 'By Tool' },
        { key: 'raw' as const, label: `Raw Output${rawCount > 0 ? ` (${rawCount})` : ''}` },
        { key: 'ai' as const, label: 'AI Analysis' },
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
                            {target}
                        </h1>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)' }}>{scanId}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 24, fontWeight: 700, color: totalFindings > 0 ? 'var(--text-primary)' : 'var(--text-muted)' }}>{totalFindings}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>findings</div>
                        </div>
                        <ReportsExportButtons scanId={scanId} downloading={downloading} onExport={handleExport} onViewHTML={handleViewHTML} />
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 16, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-default)' }}>
                    <div>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Tools</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {(tools ?? []).map(t => (
                                <span key={t} style={{ padding: '2px 6px', borderRadius: 'var(--radius-sm)', fontSize: 11, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{t}</span>
                            ))}
                        </div>
                    </div>
                    <div>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Completed</p>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>{fmtDate(completed_at)}</p>
                    </div>
                    <div>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 4px' }}>Status</p>
                        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>{status?.toUpperCase() ?? '—'}</p>
                    </div>
                </div>
            </div>

            {/* Severity strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                {SEVERITY_ORDER.map(sev => {
                    const count = severity_counts?.[sev] ?? 0;
                    const cfg = SEVERITY_CFG[sev];
                    const active = severityFilter === sev;
                    return (
                        <button key={sev}
                            onClick={() => { setSeverityFilter(active ? 'all' : sev); setActiveTab('findings'); }}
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
                            <div style={{ fontSize: 24, fontWeight: 700, color: count > 0 ? cfg.color : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{count}</div>
                            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginTop: 2, fontFamily: 'var(--font-sans)' }}>{sev}</div>
                        </button>
                    );
                })}
            </div>

            {/* Tabs */}
            <div style={{ borderBottom: '1px solid var(--border-default)', overflowX: 'auto' }}>
                <div style={{ display: 'flex', gap: 0, minWidth: 'max-content' }}>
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
                    {totalFindings > 0 && (
                        <div style={{ ...card, padding: 20 }}>
                            <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>Severity Distribution</p>
                            <div style={{ display: 'flex', borderRadius: 'var(--radius-sm)', overflow: 'hidden', height: 12, backgroundColor: 'var(--bg-elevated)', marginBottom: 12 }}>
                                {SEVERITY_ORDER.map(sev => {
                                    const count = severity_counts?.[sev] ?? 0;
                                    const pct = totalFindings > 0 ? (count / totalFindings) * 100 : 0;
                                    return pct === 0 ? null : <div key={sev} style={{ width: `${pct}%`, backgroundColor: SEVERITY_CFG[sev].color }} title={`${sev}: ${count}`} />;
                                })}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                                {SEVERITY_ORDER.map(sev => {
                                    const count = severity_counts?.[sev] ?? 0;
                                    const cfg = SEVERITY_CFG[sev];
                                    return (
                                        <div key={sev} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cfg.color }} />
                                            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                                {sev}: <span style={{ fontWeight: 600, color: count > 0 ? cfg.color : 'var(--text-muted)' }}>{count}</span>
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div style={{ ...card, padding: 20 }}>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>Findings by Tool</p>
                        {Object.keys(findings_by_tool ?? {}).length === 0
                            ? <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No findings</p>
                            : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {Object.entries(findings_by_tool ?? {}).map(([tool, tf]) => {
                                        const pct = totalFindings > 0 ? (tf.length / totalFindings) * 100 : 0;
                                        return (
                                            <div key={tool}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{tool}</span>
                                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{tf.length} findings</span>
                                                </div>
                                                <div style={{ width: '100%', height: 4, borderRadius: 'var(--radius-sm)', overflow: 'hidden', backgroundColor: 'var(--bg-elevated)' }}>
                                                    <div style={{ width: `${pct}%`, height: '100%', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--accent-primary)' }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                    </div>

                    <div style={{ ...card, padding: 20 }}>
                        <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>Scan Details</p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
                            {[
                                { label: 'Scan ID', value: scanId },
                                { label: 'Target', value: target ?? '—' },
                                { label: 'Status', value: (status ?? '—').toUpperCase() },
                                { label: 'Started', value: fmtDate(started_at) },
                                { label: 'Completed', value: fmtDate(completed_at) },
                                { label: 'Findings', value: String(totalFindings) },
                            ].map(({ label, value }) => (
                                <div key={label} style={{
                                    display: 'flex', alignItems: 'baseline', gap: 10,
                                    padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                                    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                                }}>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', minWidth: 80, flexShrink: 0 }}>{label}</span>
                                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', wordBreak: 'break-all', fontFamily: label === 'Scan ID' || label === 'Target' ? 'var(--font-mono)' : 'var(--font-sans)' }}>{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Tab: Findings */}
            {activeTab === 'findings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {(['all', ...SEVERITY_ORDER] as const).map(sev => {
                            const active = severityFilter === sev;
                            const cfg = sev !== 'all' ? SEVERITY_CFG[sev] : null;
                            const count = sev === 'all' ? totalFindings : (severity_counts?.[sev] ?? 0);
                            return (
                                <button key={sev} onClick={() => setSeverityFilter(sev)}
                                    style={{
                                        padding: '5px 10px', borderRadius: 'var(--radius-sm)',
                                        fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-sans)',
                                        color: active ? (cfg?.color ?? 'var(--accent-primary)') : 'var(--text-muted)',
                                        backgroundColor: active ? (cfg?.bg ?? 'var(--accent-subtle)') : 'var(--bg-card)',
                                        border: `1px solid ${active ? (cfg?.border ?? 'var(--accent-border)') : 'var(--border-default)'}`,
                                        cursor: 'pointer', transition: 'all 0.12s',
                                    }}>
                                    {sev === 'all' ? 'All' : sev.charAt(0).toUpperCase() + sev.slice(1)} ({count})
                                </button>
                            );
                        })}
                    </div>
                    <div style={{ ...card, overflow: 'hidden' }}>
                        {filteredFindings.length === 0
                            ? <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 24px' }}><p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{severityFilter === 'all' ? 'No findings' : `No ${severityFilter} findings`}</p></div>
                            : filteredFindings.map((finding, idx) => {
                                const isExpanded = expandedFinding === finding.id;
                                const cfg = SEVERITY_CFG[finding.severity as Severity] ?? SEVERITY_CFG.info;
                                return (
                                    <div key={finding.id} style={{ borderBottom: idx < filteredFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                        <div
                                            onClick={() => setExpandedFinding(isExpanded ? null : finding.id)}
                                            style={{ padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 10, transition: 'background-color 0.1s' }}
                                            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                                            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: cfg.color, marginTop: 4, flexShrink: 0 }} />
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
                                                    <SeverityBadge severity={finding.severity} />
                                                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{finding.title}</span>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: 'var(--text-muted)' }}>
                                                    <span>tool: <span style={{ color: 'var(--accent-primary)' }}>{finding.tool}</span></span>
                                                    <span>status: {finding.status ?? 'open'}</span>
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
                        }
                    </div>
                </div>
            )}

            {/* Tab: By Tool */}
            {activeTab === 'by-tool' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {Object.keys(findings_by_tool ?? {}).length === 0
                        ? <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px 24px' }}><p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No findings</p></div>
                        : Object.entries(findings_by_tool ?? {}).map(([tool, toolFindings]) => {
                            const bySev = SEVERITY_ORDER.reduce((acc, s) => { acc[s] = toolFindings.filter(f => f.severity === s).length; return acc; }, {} as Record<Severity, number>);
                            return (
                                <div key={tool} style={{ ...card, overflow: 'hidden' }}>
                                    <div style={{
                                        padding: '12px 16px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
                                        borderBottom: '1px solid var(--border-default)',
                                        backgroundColor: 'var(--bg-elevated)',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{tool}</span>
                                            <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                                                {toolFindings.length} finding{toolFindings.length !== 1 ? 's' : ''}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                            {SEVERITY_ORDER.map(sev => {
                                                const count = bySev[sev]; if (!count) return null;
                                                const cfg = SEVERITY_CFG[sev];
                                                return <span key={sev} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', fontWeight: 700, color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}` }}>{count} {sev}</span>;
                                            })}
                                        </div>
                                    </div>
                                    {toolFindings.map((finding, idx) => {
                                        const cfg = SEVERITY_CFG[finding.severity as Severity] ?? SEVERITY_CFG.info;
                                        const isExpanded = expandedFinding === finding.id;
                                        return (
                                            <div key={finding.id} style={{ borderBottom: idx < toolFindings.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                                <div
                                                    onClick={() => setExpandedFinding(isExpanded ? null : finding.id)}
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
                                    })}
                                </div>
                            );
                        })
                    }
                </div>
            )}

            {/* Tab: Raw Output */}
            {activeTab === 'raw' && <RawOutputViewer toolRawOutputs={toolRawOutputs} />}

            {/* Tab: AI Analysis */}
            {activeTab === 'ai' && (
                <ScanInsightsCard
                    scanId={scanId}
                    initialInsights={(report.ai_insights as any) ?? null}
                />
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

            <style>{`@keyframes spin { to { transform: rotate(360deg); } } input::placeholder { color: var(--text-muted); }`}</style>
        </div>
    );
}
