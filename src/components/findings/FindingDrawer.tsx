'use client';
// src/components/findings/FindingDrawer.tsx
// Two-column drawer: LEFT = what to do, RIGHT = why it matters. No tabs.

import React, { useState, useEffect, useCallback } from 'react';
import { X, Sparkles, Code, ShieldAlert, ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI, formatDate } from '@/features/findings/services/findings.service';
import type { FindingInsight } from '@/features/findings/services/findings.service';
import { SEV_CFG, STATUS_CFG, sevCfg, cvssColor, cvssLabel } from './findings-shared';
import FindingDrawerFixPanel from './FindingDrawerFixPanel';

interface Props {
    finding:        Finding;
    onClose:        () => void;
    onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

type RemediationData = { text?: string; generated_at: string; model: string };

const cvssKey = (s: number) => s >= 9 ? 'critical' : s >= 7 ? 'high' : s >= 4 ? 'medium' : 'low' as const;

function ageLabel(dateStr?: string | null): string {
    if (!dateStr) return '—';
    const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
    if (days === 0) return 'Today';
    if (days === 1) return '1 day';
    if (days < 30)  return `${days} days`;
    const mo = Math.floor(days / 30);
    return mo < 12 ? `${mo} month${mo > 1 ? 's' : ''}` : `${Math.floor(mo / 12)}y`;
}

export default function FindingDrawer({ finding, onClose, onStatusChange }: Props) {
    const [currentStatus,  setCurrentStatus]  = useState<Finding['status']>(finding.status);
    const [updating,       setUpdating]       = useState(false);
    const [statusError,    setStatusError]    = useState<string | null>(null);
    const [justUpdated,    setJustUpdated]    = useState<string | null>(null);
    const [insight,        setInsight]        = useState<FindingInsight | null>(null);
    const [insightLoading, setInsightLoading] = useState(false);
    const [evidenceOpen,   setEvidenceOpen]   = useState(false);

    const needsInsight = !finding.description || finding.description.trim().length < 60;

    const loadInsight = useCallback(async () => {
        if (insight || insightLoading) return;
        setInsightLoading(true);
        try { setInsight(await findingsAPI.getInsight(finding.id)); }
        catch { /* non-critical */ }
        finally { setInsightLoading(false); }
    }, [finding.id, insight, insightLoading]);

    useEffect(() => { if (needsInsight) loadInsight(); }, [needsInsight, loadInsight]);

    useEffect(() => {
        setCurrentStatus(finding.status);
        setStatusError(null);
        setInsight(null);
        setJustUpdated(null);
        setEvidenceOpen(false);
    }, [finding.id, finding.status]);

    const raw        = finding.ai_remediation as Record<string, unknown> | null;
    const existingAI = raw && typeof raw.text === 'string' && !raw.__error__
        ? (raw as RemediationData) : null;

    const target    = finding.scan_info?.target || finding.target || '—';
    const sevConfig = sevCfg(finding.severity);

    const handleStatusUpdate = async (newStatus: Finding['status']) => {
        if (updating || currentStatus === newStatus) return;
        setUpdating(true); setStatusError(null);
        const result = await onStatusChange(finding.id, newStatus);
        if (result.success) {
            setCurrentStatus(newStatus);
            setJustUpdated(newStatus);
            setTimeout(() => setJustUpdated(null), 800);
        } else {
            setStatusError(result.error || 'Failed to update status');
        }
        setUpdating(false);
    };

    const descText = (needsInsight && insight?.summary) ? insight.summary : finding.description ?? null;
    const stCfg    = STATUS_CFG[currentStatus as keyof typeof STATUS_CFG];

    return (
        <>
            {/* Backdrop */}
            <div onClick={onClose} style={{ position: 'fixed', inset: 0, top: 52, background: 'rgba(0,0,0,0.25)', zIndex: 40, animation: 'ptk-fade-in 0.15s ease' }} />

            {/* Drawer */}
            <div className="fd-drawer" style={{ position: 'fixed', top: 52, right: 0, height: 'calc(100vh - 52px)', width: 560, background: 'var(--bg-card)', borderLeft: '1px solid var(--border-default)', boxShadow: '-12px 0 40px rgba(0,0,0,0.2)', zIndex: 50, display: 'flex', flexDirection: 'column', animation: 'findings-slide-in 0.22s cubic-bezier(0.16,1,0.3,1)', overflow: 'hidden', fontFamily: 'var(--font-sans)' }}>

                {/* SECTION 1 — Header */}
                <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                                <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: sevConfig.dot, flexShrink: 0 }} />
                                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '2px 8px', borderRadius: 3, color: sevConfig.color, backgroundColor: sevConfig.bg, border: `1px solid ${sevConfig.border}` }}>
                                    {sevConfig.label}
                                </span>
                                {finding.cvss_score != null && (
                                    <span style={{ fontSize: 11, fontWeight: 800, fontFamily: 'var(--font-mono)', padding: '2px 10px', borderRadius: 3, color: cvssColor(finding.cvss_score), backgroundColor: SEV_CFG[cvssKey(finding.cvss_score)].bg, border: `1px solid ${SEV_CFG[cvssKey(finding.cvss_score)].border}` }}>
                                        {finding.cvss_score.toFixed(1)}
                                    </span>
                                )}
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: stCfg?.color ?? 'var(--text-muted)', flexShrink: 0 }} />
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{stCfg?.label ?? currentStatus}</span>
                                </span>
                            </div>
                            <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px', lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                {finding.title}
                            </h2>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {target}{finding.tool ? ` · ${finding.tool}` : ''}
                            </p>
                        </div>
                        <a href={`/dashboard/findings/${finding.id}`} className="findings-open-btn" title="View full page" style={{ flexShrink: 0, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'none', transition: 'all var(--transition-fast)' }}>
                            <ExternalLink size={13} />
                        </a>
                        <button onClick={onClose} className="findings-close-btn" style={{ flexShrink: 0, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', transition: 'all var(--transition-fast)' }}>
                            <X size={14} />
                        </button>
                    </div>
                </div>

                {/* SECTION 2 — Action bar */}
                <div style={{ height: 52, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border-default)', background: 'var(--bg-elevated)', flexShrink: 0 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginRight: 4, whiteSpace: 'nowrap' }}>Update:</span>
                    {statusError && <span style={{ fontSize: 11, color: 'var(--danger)', flexShrink: 0 }}>{statusError}</span>}
                    {(['open', 'fixed', 'accepted_risk', 'false_positive'] as Finding['status'][]).map(s => {
                        const cfg      = STATUS_CFG[s as keyof typeof STATUS_CFG]!;
                        const isActive = currentStatus === s;
                        const isFlash  = justUpdated === s;
                        return (
                            <button key={s} disabled={updating} onClick={() => handleStatusUpdate(s)}
                                className={isActive ? undefined : 'findings-status-btn'}
                                style={{ height: 28, padding: '0 12px', fontSize: 11, fontWeight: isActive ? 700 : 500, fontFamily: 'var(--font-sans)', borderRadius: 'var(--radius-sm)', cursor: updating ? 'not-allowed' : 'pointer', transition: 'all 0.15s', border: isActive ? `1.5px solid ${cfg.border}` : '1px solid var(--border-default)', backgroundColor: isActive ? cfg.bg : 'transparent', color: isActive ? cfg.color : 'var(--text-muted)', whiteSpace: 'nowrap', opacity: updating && !isActive ? 0.5 : 1 }}>
                                {updating && isActive
                                    ? <span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: cfg.color, animation: 'ptk-spin 0.75s linear infinite' }} />
                                    : isFlash ? '✓'
                                    : isActive ? `✓ ${cfg.label}`
                                    : cfg.label}
                            </button>
                        );
                    })}
                </div>

                {/* SECTION 3 — Two-column body */}
                <div className="fd-body" style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                    {/* LEFT: What to do (55%) */}
                    <div className="fd-body-left" style={{ width: '55%', borderRight: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <div style={{ flex: 1, overflowY: 'auto' }}>
                            <div style={{ height: 36, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', position: 'sticky', top: 0, zIndex: 2 }}>
                                <Sparkles size={12} color="var(--accent-primary)" />
                                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>Recommended Fix</span>
                            </div>
                            <FindingDrawerFixPanel findingId={finding.id} initialData={existingAI as Parameters<typeof FindingDrawerFixPanel>[0]['initialData']} />
                        </div>

                        {/* Evidence (collapsible) */}
                        <div style={{ flexShrink: 0, borderTop: '1px solid var(--border-subtle)' }}>
                            <button onClick={() => setEvidenceOpen(v => !v)} style={{ width: '100%', height: 36, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-elevated)', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                                <Code size={12} color="var(--text-muted)" />
                                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', flex: 1 }}>Evidence</span>
                                {evidenceOpen ? <ChevronDown size={12} color="var(--text-muted)" /> : <ChevronRight size={12} color="var(--text-muted)" />}
                            </button>
                            <div style={{ maxHeight: evidenceOpen ? 220 : 0, overflow: 'hidden', transition: 'max-height 0.2s ease' }}>
                                <div style={{ padding: '12px 16px' }}>
                                    {finding.evidence
                                        ? <pre style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', padding: '10px 12px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-primary)', lineHeight: 1.6, overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', maxHeight: 160, overflowY: 'auto', margin: 0 }}>{finding.evidence}</pre>
                                        : <p style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic', margin: 0 }}>No evidence captured.</p>
                                    }
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: Why it matters (45%) */}
                    <div style={{ flex: 1, overflowY: 'auto' }}>
                        <div style={{ height: 36, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', position: 'sticky', top: 0, zIndex: 2 }}>
                            <ShieldAlert size={12} color="var(--text-muted)" />
                            <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>Risk Context</span>
                        </div>

                        <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>

                            {/* Description / AI insight */}
                            {insightLoading
                                ? <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{[100, 85, 60].map(w => <div key={w} style={{ height: 11, width: `${w}%`, borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />)}</div>
                                : descText && (
                                    <div>
                                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0, padding: '10px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>{descText}</p>
                                        {needsInsight && insight && (
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 5 }}>
                                                <Sparkles size={10} color="var(--accent-primary)" />
                                                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>AI-generated{insight.cached ? ' · cached' : ''}</span>
                                            </div>
                                        )}
                                    </div>
                                )
                            }

                            {/* Business impact */}
                            {insight?.impact && (
                                <div>
                                    <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--sev-high-text)', margin: '0 0 6px' }}>Business Impact</p>
                                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0, padding: '10px 12px', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)' }}>{insight.impact}</p>
                                </div>
                            )}

                            {/* Stats 2×2 grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                {[
                                    { label: 'Occurrences', value: String(finding.occurrence_count ?? 1), accent: (finding.occurrence_count ?? 1) > 1 },
                                    { label: 'First seen',  value: formatDate(finding.first_seen  || finding.created_at, true) },
                                    { label: 'Last seen',   value: formatDate(finding.last_seen   || finding.updated_at || finding.created_at, true) },
                                    { label: 'Age',         value: ageLabel(finding.first_seen    || finding.created_at) },
                                ].map(s => (
                                    <div key={s.label} style={{ padding: '10px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                                        <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '0 0 3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</p>
                                        <p style={{ fontSize: 13, fontWeight: 600, color: s.accent ? 'var(--accent-primary-text)' : 'var(--text-primary)', margin: 0 }}>{s.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* CVSS card */}
                            {finding.cvss_score != null && (() => {
                                const ck  = cvssKey(finding.cvss_score);
                                const cfg = SEV_CFG[ck];
                                return (
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 'var(--radius-sm)' }}>
                                        <div>
                                            <p style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 2px' }}>CVSS SCORE</p>
                                            <span style={{ fontSize: 22, fontWeight: 800, fontFamily: 'var(--font-mono)', color: cvssColor(finding.cvss_score!), lineHeight: 1 }}>{finding.cvss_score!.toFixed(1)}</span>
                                            <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '2px 0 0' }}>{cvssLabel(finding.cvss_score!)}</p>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                                            <div style={{ width: 60, height: 6, borderRadius: 3, background: 'var(--bg-card)', overflow: 'hidden' }}>
                                                <div style={{ height: '100%', width: `${(finding.cvss_score! / 10) * 100}%`, background: cvssColor(finding.cvss_score!) }} />
                                            </div>
                                            {finding.cvss_vector && <span style={{ fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', wordBreak: 'break-all', textAlign: 'right', maxWidth: 100 }}>{finding.cvss_vector}</span>}
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Risk identifiers */}
                            {(finding.owasp_category || finding.cwe_id || (finding.cve_ids?.length ?? 0) > 0) && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {finding.owasp_category && (
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>OWASP</span>
                                            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-subtle)', color: 'var(--accent-primary-text)', border: '1px solid var(--accent-border)' }}>{finding.owasp_category}</span>
                                        </div>
                                    )}
                                    {finding.cwe_id && (
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)' }}>CWE</span>
                                            <a href={`https://cwe.mitre.org/data/definitions/${finding.cwe_id.replace(/\D/g, '')}.html`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--status-info-bg)', color: 'var(--status-info)', border: '1px solid var(--status-info-bg)', textDecoration: 'none' }}>{finding.cwe_id}</a>
                                        </div>
                                    )}
                                    {finding.cve_ids && finding.cve_ids.length > 0 && (
                                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                                            <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted)', paddingTop: 3, flexShrink: 0 }}>CVE</span>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                                                {finding.cve_ids.map(cve => <a key={cve} href={`https://nvd.nist.gov/vuln/detail/${cve}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-mono)', padding: '2px 6px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', textDecoration: 'none' }}>{cve}</a>)}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Compliance */}
                            {finding.compliance_tags && finding.compliance_tags.length > 0 && (
                                <div>
                                    <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '0 0 6px' }}>Compliance</p>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                        {finding.compliance_tags.map((tag, i) => (
                                            <span key={i} title={`${tag.name} — Req ${tag.req}: ${tag.title}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '2px 7px', borderRadius: 'var(--radius-sm)', fontSize: 10, fontWeight: 600, background: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border-default)' }}>
                                                <span style={{ fontWeight: 700 }}>{tag.short}</span>
                                                <span style={{ opacity: 0.7 }}>{tag.req}</span>
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Scan reference */}
                            <p style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', margin: 0, paddingTop: 4, borderTop: '1px solid var(--border-subtle)' }}>
                                Scan: …{finding.scan_id?.slice(-12) ?? '—'}
                                {finding.scan_info?.scan_date && <span> · {formatDate(finding.scan_info.scan_date, true)}</span>}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes findings-slide-in {
                    from { transform: translateX(100%); opacity: 0; }
                    to   { transform: translateX(0);    opacity: 1; }
                }
                .findings-open-btn:hover   { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
                .findings-close-btn:hover  { background: var(--bg-elevated) !important; color: var(--text-primary) !important; }
                .findings-status-btn:hover { background: var(--bg-elevated) !important; color: var(--text-secondary) !important; }
                @media (max-width: 639px) {
                    .fd-drawer     { width: 100vw !important; }
                    .fd-body       { flex-direction: column !important; overflow-y: auto !important; overflow-x: hidden !important; }
                    .fd-body-left  { width: 100% !important; border-right: none !important; border-bottom: 1px solid var(--border-default) !important; overflow: visible !important; max-height: none !important; }
                }
            `}</style>
        </>
    );
}
