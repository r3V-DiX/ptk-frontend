'use client';
// src/app/dashboard/findings/[id]/page.tsx

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
    ArrowLeft, Monitor, Wrench, Calendar, Hash, AlertTriangle, FileBarChart,
} from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI, formatDate } from '@/features/findings/services/findings.service';
import { SEV_CFG, STATUS_CFG, sevCfg, cvssColor, cvssLabel } from '@/components/findings/findings-shared';
import { cvssToSeverity } from '@/lib/utils/severity';
import FindingDetailLeft  from './FindingDetailLeft';
import FindingDetailRight from './FindingDetailRight';

function SkeletonBlock({ h, w }: { h: number; w: string }) {
    return <div style={{ height: h, width: w, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />;
}

export default function FindingDetailPage() {
    const params    = useParams();
    const router    = useRouter();
    const findingId = params.id as string;

    const [finding,      setFinding]      = useState<Finding | null>(null);
    const [loading,      setLoading]      = useState(true);
    const [error,        setError]        = useState<string | null>(null);
    const [status,       setStatus]       = useState<Finding['status']>('open');
    const [updating,     setUpdating]     = useState(false);
    const [justUpdated,  setJustUpdated]  = useState<string | null>(null);
    const [statusError,  setStatusError]  = useState<string | null>(null);

    useEffect(() => {
        findingsAPI.getById(findingId)
            .then(f => { setFinding(f); setStatus(f.status); })
            .catch((err) => {
                const status = err?.error?.status_code ?? err?.response?.status ?? 0;
                setError(status === 404 ? 'Finding not found' : (err?.message || err?.error?.detail || 'Failed to load finding'));
            })
            .finally(() => setLoading(false));
    }, [findingId]);

    const handleStatusUpdate = async (newStatus: Finding['status']) => {
        if (updating || status === newStatus) return;
        setUpdating(true);
        setStatusError(null);
        try {
            await findingsAPI.update(findingId, { status: newStatus });
            setStatus(newStatus);
            setJustUpdated(newStatus);
            setTimeout(() => setJustUpdated(null), 1200);
            setFinding(prev => prev ? { ...prev, status: newStatus } : prev);
        } catch {
            setStatusError('Failed to update status. Please try again.');
        } finally {
            setUpdating(false);
        }
    };

    const sevConfig = finding ? sevCfg(finding.severity) : SEV_CFG.info;
    const target    = finding?.scan_info?.target || finding?.target || '—';

    // ── Error state ──────────────────────────────────────────────────────────
    if (error) return (
        <div style={{ minHeight: 'calc(100vh - 52px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, fontFamily: 'var(--font-sans)', background: 'var(--bg-primary)' }}>
            <AlertTriangle size={40} color="var(--sev-critical-text)" strokeWidth={1.5} />
            <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Finding not found</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>This finding may have been deleted.</p>
            <button onClick={() => router.push('/dashboard/findings')} style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--accent-primary)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                <ArrowLeft size={14} /> Back to Findings
            </button>
        </div>
    );

    return (
        <div style={{ minHeight: 'calc(100vh - 52px)', background: 'var(--bg-primary)', fontFamily: 'var(--font-sans)' }}>

            {/* ── SECTION 1: Top nav bar ── */}
            <div style={{ position: 'sticky', top: 0, zIndex: 20, height: 52, background: 'var(--bg-card)', borderBottom: '1px solid var(--border-default)', padding: '0 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Back button */}
                <button onClick={() => router.push('/dashboard/findings')} className="fd-back-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 12px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>
                    <ArrowLeft size={13} /> Findings
                </button>

                {/* Separator */}
                <div style={{ width: 1, height: 20, background: 'var(--border-default)', flexShrink: 0 }} />

                {/* Breadcrumb */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                    <Link href="/dashboard/findings" style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0, textDecoration: 'none' }}>Findings</Link>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 }}>/</span>
                    <span style={{ fontSize: 13, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 300 }}>
                        {loading ? '…' : (finding?.title ?? '—')}
                    </span>
                </div>

                {/* View scan — visible when finding has a scan */}
                {finding?.scan_id && (
                    <Link
                        href={`/dashboard/scans/${finding.scan_id}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 12px', fontSize: 11, fontWeight: 600, borderRadius: 'var(--radius-sm)', color: 'white', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', textDecoration: 'none', flexShrink: 0, whiteSpace: 'nowrap' }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'}
                    >
                        <FileBarChart size={11} /> View Scan
                    </Link>
                )}

                {statusError && (
                    <span style={{ fontSize: 11, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)', flexShrink: 0 }}>{statusError}</span>
                )}

                {/* Status buttons */}
                <div className="fd-status-row" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    {(['open', 'fixed', 'accepted_risk', 'false_positive'] as Finding['status'][]).map(s => {
                        const cfg      = STATUS_CFG[s as keyof typeof STATUS_CFG]!;
                        const isActive = status === s;
                        const isFlash  = justUpdated === s;
                        return (
                            <button key={s} disabled={updating || loading} onClick={() => handleStatusUpdate(s)}
                                className={isActive ? undefined : 'fd-status-btn'}
                                style={{ height: 28, padding: '0 12px', fontSize: 11, fontWeight: isActive ? 700 : 500, fontFamily: 'var(--font-sans)', borderRadius: 'var(--radius-sm)', cursor: (updating || loading) ? 'not-allowed' : 'pointer', transition: 'all 0.15s', border: isActive ? `1.5px solid ${cfg.border}` : '1px solid var(--border-default)', backgroundColor: isActive ? cfg.bg : 'transparent', color: isActive ? cfg.color : 'var(--text-muted)', whiteSpace: 'nowrap', opacity: updating && !isActive ? 0.5 : 1 }}>
                                {updating && isActive
                                    ? <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: cfg.color, animation: 'ptk-spin 0.75s linear infinite' }} />
                                    : isFlash ? '✓'
                                    : isActive ? `✓ ${cfg.label}`
                                    : cfg.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── SECTION 2: Hero header ── */}
            {loading ? (
                <div className="fd-hero" style={{ padding: '24px 16px 20px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)', display: 'flex', gap: 24 }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', gap: 8 }}>{[60, 80, 60].map((w, i) => <SkeletonBlock key={i} h={20} w={`${w}px`} />)}</div>
                        <SkeletonBlock h={28} w="55%" />
                        <SkeletonBlock h={14} w="30%" />
                    </div>
                    <SkeletonBlock h={80} w="80px" />
                </div>
            ) : finding && (
                <div className="fd-hero" style={{ padding: '24px 16px 20px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-card)' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
                        {/* Left */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                            {/* Badges row */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '3px 10px', borderRadius: 4, color: sevConfig.color, backgroundColor: sevConfig.bg, border: `1px solid ${sevConfig.border}` }}>{sevConfig.label}</span>
                                {finding.cvss_score != null && (
                                    <span style={{ fontSize: 13, fontWeight: 800, fontFamily: 'var(--font-mono)', padding: '3px 12px', borderRadius: 4, color: cvssColor(finding.cvss_score), backgroundColor: SEV_CFG[cvssToSeverity(finding.cvss_score)].bg, border: `1px solid ${SEV_CFG[cvssToSeverity(finding.cvss_score)].border}` }}>
                                        CVSS {finding.cvss_score.toFixed(1)}
                                    </span>
                                )}
                                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', padding: '3px 10px', borderRadius: 4, color: STATUS_CFG[status as keyof typeof STATUS_CFG]?.color ?? 'var(--text-muted)', backgroundColor: STATUS_CFG[status as keyof typeof STATUS_CFG]?.bg ?? 'var(--bg-elevated)', border: `1px solid ${STATUS_CFG[status as keyof typeof STATUS_CFG]?.border ?? 'var(--border-default)'}` }}>
                                    {STATUS_CFG[status as keyof typeof STATUS_CFG]?.label ?? status}
                                </span>
                            </div>
                            {/* Title */}
                            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3, margin: '0 0 10px', maxWidth: 700 }}>{finding.title}</h1>
                            {/* Subtitle row */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, fontSize: 13 }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                                    <Monitor size={13} color="var(--text-muted)" />{target}
                                </span>
                                {finding.tool && (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                                        <Wrench size={13} color="var(--text-muted)" />{finding.tool}
                                    </span>
                                )}
                                {finding.scan_info?.scan_date && (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)' }}>
                                        <Calendar size={13} color="var(--text-muted)" />{formatDate(finding.scan_info.scan_date, true)}
                                    </span>
                                )}
                                {finding.scan_id && (
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', fontSize: 12 }}>
                                        <Hash size={12} color="var(--text-muted)" />…{finding.scan_id.slice(-8)}
                                    </span>
                                )}
                            </div>
                        </div>
                        {/* Right: risk circle */}
                        <div className="fd-hero-circle" style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                            {finding.cvss_score != null ? (
                                <>
                                    <div style={{ width: 80, height: 80, borderRadius: '50%', border: `3px solid ${cvssColor(finding.cvss_score)}`, background: SEV_CFG[cvssToSeverity(finding.cvss_score)].bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                        <span style={{ fontSize: 22, fontWeight: 800, fontFamily: 'var(--font-mono)', color: cvssColor(finding.cvss_score), lineHeight: 1 }}>{finding.cvss_score.toFixed(1)}</span>
                                        <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>/10</span>
                                    </div>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: cvssColor(finding.cvss_score), textAlign: 'center' }}>{cvssLabel(finding.cvss_score)}</span>
                                </>
                            ) : (
                                <>
                                    <div style={{ width: 80, height: 80, borderRadius: '50%', border: `3px solid ${sevConfig.border}`, background: sevConfig.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <span style={{ fontSize: 14, fontWeight: 700, color: sevConfig.color }}>{sevConfig.label}</span>
                                    </div>
                                    <span style={{ fontSize: 11, fontWeight: 600, color: sevConfig.color, textAlign: 'center' }}>No CVSS</span>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── SECTION 3: Two-column body ── */}
            <div className="fd-page-body" style={{ padding: '32px', display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' }}>
                {loading ? (
                    <>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                            {[200, 160, 120].map(h => (
                                <div key={h} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <SkeletonBlock h={12} w="40%" />
                                    <SkeletonBlock h={h} w="100%" />
                                </div>
                            ))}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {[180, 120].map(h => (
                                <div key={h} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <SkeletonBlock h={12} w="35%" />
                                    <SkeletonBlock h={h} w="100%" />
                                </div>
                            ))}
                        </div>
                    </>
                ) : finding ? (
                    <>
                        <FindingDetailLeft  finding={finding} findingId={findingId} status={status} />
                        <FindingDetailRight
                            finding={finding}
                            status={status}
                            onFindingUpdate={setFinding}
                        />
                    </>
                ) : null}
            </div>

            <style>{`
                .fd-back-btn:hover   { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
                .fd-status-btn:hover { background: var(--bg-elevated) !important; color: var(--text-secondary) !important; }
                @media (max-width: 767px) {
                    .fd-page-body { grid-template-columns: 1fr !important; padding: 16px !important; }
                }
                @media (max-width: 599px) {
                    .fd-hero-circle { display: none !important; }
                }
                @media (max-width: 479px) {
                    .fd-status-row { flex-wrap: wrap; gap: 4px !important; }
                    .fd-status-row button { font-size: 10px !important; padding: 0 8px !important; height: 26px !important; }
                    .fd-hero { padding: 16px !important; }
                }
            `}</style>
        </div>
    );
}
