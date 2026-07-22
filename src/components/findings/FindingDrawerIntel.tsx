'use client';
// src/components/findings/FindingDrawerIntel.tsx
// Investigation intelligence panel — risk summary, inline AI analysis, attack flow, impact cards.

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Sparkles, AlertTriangle, ArrowRight, Shield, Zap, TrendingUp, User, Globe, Lock, Database, Server } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI, formatDate } from '@/features/findings/services/findings.service';
import type { FindingInsight } from '@/features/findings/services/findings.service';
import { sevCfg } from './findings-shared';

interface Props {
    finding: Finding;
}

// ── Attack flow steps derived from finding context ────────────────────────────

function buildAttackSteps(finding: Finding): { icon: React.ReactNode; label: string; color?: string }[] {
    const sev   = finding.severity?.toLowerCase() ?? 'info';
    const title = (finding.title ?? '').toLowerCase();

    const attacker = { icon: <User size={12} />,    label: 'Attacker' };
    const victim   = { icon: <Globe size={12} />,   label: finding.scan_info?.target ?? 'Target' };
    const server   = { icon: <Server size={12} />,  label: 'Web Server' };
    const data     = { icon: <Database size={12} />, label: 'Sensitive Data' };
    const lock     = { icon: <Lock size={12} />,     label: 'Auth System' };

    if (title.includes('sql') || title.includes('injection')) {
        return [attacker, victim, { icon: <Server size={12} />, label: 'Malicious Input' }, { icon: <Database size={12} />, label: 'DB Query Executed' }, { icon: <Database size={12} />, label: 'Data Exfiltrated', color: 'var(--sev-critical-text)' }];
    }
    if (title.includes('xss') || title.includes('cross-site script')) {
        return [attacker, victim, { icon: <Globe size={12} />, label: 'Injected Script' }, { icon: <User size={12} />, label: 'Victim Browser' }, { icon: <Lock size={12} />, label: 'Session Stolen', color: 'var(--sev-critical-text)' }];
    }
    if (title.includes('hsts') || title.includes('transport') || title.includes('strict')) {
        return [attacker, victim, { icon: <Globe size={12} />, label: 'HTTP Intercept' }, { icon: <Lock size={12} />, label: 'HTTPS Downgrade' }, { icon: <User size={12} />, label: 'Credentials Exposed', color: 'var(--sev-high-text)' }];
    }
    if (title.includes('cors')) {
        return [attacker, { icon: <Globe size={12} />, label: 'Malicious Origin' }, server, { icon: <Database size={12} />, label: 'Cross-Origin Data', color: 'var(--sev-high-text)' }];
    }
    if (title.includes('csrf')) {
        return [attacker, { icon: <Globe size={12} />, label: 'Forged Request' }, server, lock, { icon: <Database size={12} />, label: 'Unauthorized Action', color: 'var(--sev-high-text)' }];
    }
    if (title.includes('header') || title.includes('missing')) {
        return [attacker, victim, server, { icon: <Lock size={12} />, label: 'Unprotected Response' }, { icon: <User size={12} />, label: 'Browser Exploited', color: 'var(--sev-medium-text)' }];
    }
    if (title.includes('ssl') || title.includes('tls') || title.includes('cert')) {
        return [attacker, { icon: <Lock size={12} />, label: 'MITM Position' }, victim, { icon: <Database size={12} />, label: 'Traffic Decrypted', color: 'var(--sev-high-text)' }];
    }
    // generic
    const finalColor = sev === 'critical' ? 'var(--sev-critical-text)' : sev === 'high' ? 'var(--sev-high-text)' : 'var(--sev-medium-text)';
    return [attacker, victim, server, { icon: <AlertTriangle size={12} />, label: 'Vulnerability Exploited', color: finalColor }, data];
}

// ── Impact chip data ──────────────────────────────────────────────────────────

function buildImpactChips(finding: Finding): { label: string; likelihood: 'High' | 'Medium' | 'Low'; color: string }[] {
    const title = (finding.title ?? '').toLowerCase();
    const sev   = finding.severity?.toLowerCase() ?? 'info';

    const hi = 'var(--sev-critical-text)';
    const md = 'var(--sev-high-text)';
    const lo = 'var(--sev-medium-text)';

    if (title.includes('sql') || title.includes('injection')) {
        return [
            { label: 'Data Exfiltration', likelihood: 'High', color: hi },
            { label: 'Data Corruption', likelihood: 'High', color: hi },
            { label: 'Auth Bypass', likelihood: 'Medium', color: md },
            { label: 'Compliance Violation', likelihood: 'High', color: md },
        ];
    }
    if (title.includes('xss')) {
        return [
            { label: 'Session Hijacking', likelihood: 'High', color: hi },
            { label: 'Credential Theft', likelihood: 'Medium', color: md },
            { label: 'Malware Distribution', likelihood: 'Low', color: lo },
        ];
    }
    if (title.includes('hsts') || title.includes('transport')) {
        return [
            { label: 'Credential Theft', likelihood: 'High', color: md },
            { label: 'Session Hijacking', likelihood: 'Medium', color: md },
            { label: 'MITM Attack', likelihood: 'Medium', color: lo },
            { label: 'Compliance Violation', likelihood: 'High', color: lo },
        ];
    }
    if (title.includes('cors')) {
        return [
            { label: 'Cross-Origin Data Theft', likelihood: 'High', color: md },
            { label: 'API Abuse', likelihood: 'Medium', color: lo },
        ];
    }
    // default by severity
    if (sev === 'critical') return [
        { label: 'Full Compromise', likelihood: 'High', color: hi },
        { label: 'Data Breach', likelihood: 'High', color: hi },
        { label: 'Compliance Violation', likelihood: 'High', color: md },
    ];
    if (sev === 'high') return [
        { label: 'Unauthorized Access', likelihood: 'High', color: md },
        { label: 'Data Exposure', likelihood: 'Medium', color: md },
        { label: 'Reputation Damage', likelihood: 'Medium', color: lo },
    ];
    return [
        { label: 'Information Disclosure', likelihood: 'Medium', color: lo },
        { label: 'Attack Surface Increase', likelihood: 'Low', color: lo },
    ];
}

// ── Priority label ────────────────────────────────────────────────────────────

function priorityLabel(finding: Finding): { label: string; color: string; bg: string } {
    const sev = finding.severity?.toLowerCase() ?? 'info';
    if (sev === 'critical') return { label: 'P1 – Immediate', color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)' };
    if (sev === 'high')     return { label: 'P2 – High',      color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)'     };
    if (sev === 'medium')   return { label: 'P3 – Medium',    color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)'   };
    if (sev === 'low')      return { label: 'P4 – Low',       color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)'      };
    return                         { label: 'P5 – Info',      color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)'     };
}

function effortLabel(finding: Finding): string {
    const title = (finding.title ?? '').toLowerCase();
    if (title.includes('header') || title.includes('missing') || title.includes('hsts') || title.includes('cors')) return '5–15 min';
    if (title.includes('tls') || title.includes('ssl') || title.includes('cert')) return '30–60 min';
    if (title.includes('injection') || title.includes('xss') || title.includes('csrf')) return '1–4 hours';
    const sev = finding.severity?.toLowerCase() ?? 'info';
    if (sev === 'critical') return '2–8 hours';
    if (sev === 'high')     return '1–4 hours';
    if (sev === 'medium')   return '30–60 min';
    return '15–30 min';
}

// ── Main component ────────────────────────────────────────────────────────────


const FindingDrawerIntel = React.memo(function FindingDrawerIntel({ finding }: Props) {
    const [insight,        setInsight]        = useState<FindingInsight | null>(null);
    const [insightLoading, setInsightLoading] = useState(false);
    const [aiExpanded,     setAiExpanded]     = useState(true);
    const [attackExpanded, setAttackExpanded] = useState(false);

    const loadInsight = useCallback(async () => {
        if (insight || insightLoading) return;
        setInsightLoading(true);
        try { setInsight(await findingsAPI.getInsight(finding.id)); }
        catch { /* non-critical */ }
        finally { setInsightLoading(false); }
    }, [finding.id, insight, insightLoading]);

    useEffect(() => { loadInsight(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const sevConfig   = useMemo(() => sevCfg(finding.severity),  [finding.severity]);
    const priority    = useMemo(() => priorityLabel(finding),    [finding.severity]); // eslint-disable-line react-hooks/exhaustive-deps
    const effort      = useMemo(() => effortLabel(finding),      [finding.title, finding.severity]); // eslint-disable-line react-hooks/exhaustive-deps
    const attackSteps = useMemo(() => buildAttackSteps(finding), [finding.title, finding.id]); // eslint-disable-line react-hooks/exhaustive-deps
    const impacts     = useMemo(() => buildImpactChips(finding), [finding.title, finding.severity]); // eslint-disable-line react-hooks/exhaustive-deps

    const descText = finding.description && finding.description.trim().length >= 40
        ? finding.description
        : insight?.summary ?? null;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 1, background: 'var(--bg-primary)' }}>

            {/* ── Risk Summary card ── */}
            <div style={{ margin: '12px 16px 0', padding: '14px 16px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <Shield size={13} color={sevConfig.dot} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Risk Summary</span>
                </div>

                {/* Description */}
                {insightLoading ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 12 }}>
                        {[100, 85, 70].map(w => (
                            <div key={w} style={{ height: 10, width: `${w}%`, borderRadius: 3, background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />
                        ))}
                    </div>
                ) : descText ? (
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: '0 0 12px' }}>
                        {descText}
                    </p>
                ) : null}

                {/* Risk metrics row */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                    <div style={{ padding: '8px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', textAlign: 'center', boxShadow: `inset 3px 0 0 ${priority.color}` }}>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>Priority</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: priority.color }}>{priority.label}</div>
                    </div>
                    <div style={{ padding: '8px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>Fix Time</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-success)' }}>{effort}</div>
                    </div>
                    <div style={{ padding: '8px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>First Seen</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-primary)' }}>{formatDate(finding.first_seen ?? finding.created_at, true)}</div>
                    </div>
                </div>
            </div>

            {/* ── AI Security Analysis ── */}
            <div style={{ margin: '10px 16px 0', background: 'var(--bg-card)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <button
                    onClick={() => setAiExpanded(v => !v)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 7, padding: '11px 14px', background: 'var(--accent-subtle)', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                    <Sparkles size={13} color="var(--accent-primary)" />
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-primary-text)', flex: 1 }}>AI Security Analysis</span>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)', marginRight: 4 }}>Powered by Claude</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', transform: aiExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', display: 'inline-block' }}>▾</span>
                </button>

                {aiExpanded && (
                    <div style={{ padding: '12px 14px' }}>
                        {insightLoading ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                    <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--accent-subtle)', borderTopColor: 'var(--accent-primary)', animation: 'ptk-spin 0.75s linear infinite', flexShrink: 0 }} />
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic' }}>Analyzing with Claude…</span>
                                </div>
                                {[95, 80, 65, 50].map(w => (
                                    <div key={w} style={{ height: 10, width: `${w}%`, borderRadius: 3, background: 'var(--bg-elevated)', animation: 'ptk-pulse 1.5s ease-in-out infinite' }} />
                                ))}
                            </div>
                        ) : insight ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {insight.summary && (
                                    <div>
                                        <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 5px' }}>Assessment</p>
                                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{insight.summary}</p>
                                    </div>
                                )}
                                {insight.impact && (
                                    <div>
                                        <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 5px' }}>Business Impact</p>
                                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0, padding: '8px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderLeft: '3px solid var(--sev-high-text)', borderRadius: 'var(--radius-sm)' }}>
                                            {insight.impact}
                                        </p>
                                    </div>
                                )}
                                {insight.technical_context && (
                                    <div>
                                        <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 5px' }}>Technical Context</p>
                                        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>{insight.technical_context}</p>
                                    </div>
                                )}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                    <Sparkles size={9} color="var(--accent-primary)" />
                                    <span style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                                        AI-generated{insight.cached ? ' · cached' : ' · live analysis'}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                                    AI analysis unavailable. Check your AI configuration or retry.
                                </p>
                                <button
                                    onClick={loadInsight}
                                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, alignSelf: 'flex-start', height: 28, padding: '0 10px', fontSize: 11, fontWeight: 600, color: 'var(--accent-primary-text)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                                >
                                    <Zap size={11} /> Retry Analysis
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ── Attack Scenario ── */}
            <div style={{ margin: '10px 16px 0', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <button
                    onClick={() => setAttackExpanded(v => !v)}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 7, padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                    <TrendingUp size={13} color="var(--sev-high-text)" />
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>Attack Scenario</span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', transform: attackExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', display: 'inline-block' }}>▾</span>
                </button>

                {attackExpanded && (
                    <div style={{ padding: '2px 14px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
                            {attackSteps.map((step, i) => (
                                <React.Fragment key={i}>
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 56 }}>
                                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: step.color ? 'transparent' : 'var(--bg-elevated)', border: `1px solid ${step.color ? 'var(--border-default)' : 'var(--border-default)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: step.color ?? 'var(--text-muted)' }}>
                                            {step.icon}
                                        </div>
                                        <span style={{ fontSize: 9, color: step.color ?? 'var(--text-muted)', textAlign: 'center', lineHeight: 1.3, maxWidth: 60 }}>{step.label}</span>
                                    </div>
                                    {i < attackSteps.length - 1 && (
                                        <ArrowRight size={12} color="var(--border-strong)" style={{ flexShrink: 0, marginBottom: 14 }} />
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* ── Business Impact chips ── */}
            <div style={{ margin: '10px 16px 12px', padding: '12px 14px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <AlertTriangle size={13} color="var(--sev-high-text)" />
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>Potential Impact</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {impacts.map((imp, i) => (
                        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '6px 10px', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                            <span style={{ fontSize: 11, fontWeight: 600, color: imp.color }}>{imp.label}</span>
                            <span style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{imp.likelihood} likelihood</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
});

export default FindingDrawerIntel;
