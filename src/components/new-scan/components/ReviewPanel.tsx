// src/components/new-scan/components/ReviewPanel.tsx

'use client';
import React from 'react';
import { getTool } from '@/lib/config/tools';
import { GlowToggle } from '../shared';
import type { ScanMode } from './ModeSwitcher';
import { Target, Layers, Clock, Wrench, Bell, Check } from 'lucide-react';

// ─── Review row ───────────────────────────────────────────────────────────────
function ReviewRow({ icon, label, value, filled }: {
    icon: React.ReactNode;
    label: string;
    value: string;
    filled: boolean;
}) {
    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '11px 20px',
            borderBottom: '1px solid var(--border-subtle)',
        }}>
            <div style={{
                width: 26, height: 26, borderRadius: 'var(--radius-sm)', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: filled ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                border: `1px solid ${filled ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                color: filled ? 'var(--accent-primary)' : 'var(--text-muted)',
                transition: 'all .15s',
            }}>
                {icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2,
                }}>
                    {label}
                </p>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: filled ? 500 : 400,
                    color: filled ? 'var(--text-primary)' : 'var(--text-muted)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    transition: 'color .15s',
                }}>
                    {value}
                </p>
            </div>
            {filled && (
                <div style={{
                    width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                    color: 'var(--accent-primary)',
                }}>
                    <Check size={10} strokeWidth={2.5} />
                </div>
            )}
        </div>
    );
}

// ─── Notify toggle row ────────────────────────────────────────────────────────
function NotifyRow({ label, sublabel, value, onChange }: {
    label: string; sublabel: string; value: boolean; onChange: (v: boolean) => void;
}) {
    return (
        <div
            onClick={() => onChange(!value)}
            style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 16px', borderRadius: 'var(--radius-sm)',
                border: `1px solid ${value ? 'var(--accent-border)' : 'var(--border-default)'}`,
                backgroundColor: value ? 'var(--accent-subtle)' : 'transparent',
                cursor: 'pointer', transition: 'all .15s', userSelect: 'none',
            }}
        >
            <div style={{
                width: 24, height: 24, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: value ? 'var(--accent-primary)' : 'var(--text-muted)',
                transition: 'color .15s',
            }}>
                <Bell size={13} />
            </div>
            <div style={{ flex: 1 }}>
                <p style={{
                    fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                    color: value ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    transition: 'color .15s', marginBottom: 1,
                }}>
                    {label}
                </p>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>
                    {sublabel}
                </p>
            </div>
            <GlowToggle value={value} onChange={onChange} />
        </div>
    );
}

// ─── ReviewPanel ──────────────────────────────────────────────────────────────
export function ReviewPanel({
    mode, target, targets, activeCron, selectedTools,
    notifyComplete, setNotifyComplete, notifyFail, setNotifyFail,
    submitError,
    saveAsTargets, setSaveAsTargets,
    targetTag, setTargetTag,
}: {
    mode: ScanMode;
    target: string;
    targets: string;
    activeCron: string;
    selectedTools: string[];
    notifyComplete: boolean;
    setNotifyComplete: (v: boolean) => void;
    notifyFail: boolean;
    setNotifyFail: (v: boolean) => void;
    submitError: string | null;
    saveAsTargets?: boolean;
    setSaveAsTargets?: (v: boolean) => void;
    targetTag?: string;
    setTargetTag?: (v: string) => void;
    estimate?: {
        estimated_minutes: number;
        estimated_hours: number;
        tool_category: string;
        chunk_size: number;
        warning?: string;
    } | null;
}) {
    const targetCount = targets.split('\n').filter(t => t.trim()).length;

    const targetVal = mode === 'bulk'
        ? (targetCount > 0 ? `${targetCount} target${targetCount !== 1 ? 's' : ''}` : '—')
        : (target || '—');
    const targetFilled = mode === 'bulk' ? targetCount > 0 : !!target;

    // ── Client-side estimate (logic unchanged) ────────────────────────────
    const slowTools   = ['nmap', 'nuclei', 'nikto', 'wpscan'];
    const mediumTools = ['subfinder', 'tlsinfo'];

    const toolCategory = selectedTools.some(t => slowTools.includes(t))
        ? 'slow'
        : selectedTools.some(t => mediumTools.includes(t))
        ? 'medium'
        : 'fast';

    const avgSecondsPerTarget = selectedTools.reduce((sum, t) => {
        const speeds: Record<string, number> = {
            httpx: 3, headers: 2, cors: 3, dns: 5, waf: 4, dmarc: 5, takeover: 8,
            subfinder: 30, tlsinfo: 15,
            nmap: 120, nuclei: 180, nikto: 300, wpscan: 240,
        };
        return sum + (speeds[t] ?? 120);
    }, 0);

    const estimatedMinutes = Math.max(
        1,
        Math.round((targetCount * avgSecondsPerTarget) / (10 * 60))
    );

    const showEstimate = mode === 'bulk' && targetCount > 0 && selectedTools.length > 0;

    const rows = [
        targetFilled,
        selectedTools.length > 0,
        ...(mode === 'schedule' ? [!!activeCron] : []),
    ];
    const confirmedCount = rows.filter(Boolean).length;
    const totalCount     = rows.length;
    const allConfirmed   = confirmedCount === totalCount;

    return (
        <div style={{
            width: 288, flexShrink: 0,
            display: 'flex', flexDirection: 'column',
            borderLeft: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            overflow: 'hidden',
        }}>

            {/* ── Header ── */}
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border-default)', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                        Scan Summary
                    </p>
                    <span style={{
                        fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600,
                        color: allConfirmed ? 'var(--accent-primary)' : 'var(--text-muted)',
                        transition: 'color .2s',
                    }}>
                        {confirmedCount}/{totalCount}
                    </span>
                </div>
                <div style={{ height: 3, backgroundColor: 'var(--bg-elevated)', borderRadius: 'var(--radius-pill)', overflow: 'hidden' }}>
                    <div style={{
                        height: '100%',
                        width: `${totalCount > 0 ? (confirmedCount / totalCount) * 100 : 0}%`,
                        backgroundColor: allConfirmed ? 'var(--accent-primary)' : 'var(--accent-border)',
                        borderRadius: 'var(--radius-pill)',
                        transition: 'width .3s ease, background-color .3s',
                    }} />
                </div>
            </div>

            {/* ── Review rows ── */}
            <div style={{ flexShrink: 0 }}>
                <ReviewRow
                    icon={mode === 'bulk' ? <Layers size={13} /> : <Target size={13} />}
                    label={mode === 'bulk' ? 'Targets' : 'Target'}
                    value={targetVal}
                    filled={targetFilled}
                />
                {mode === 'schedule' && (
                    <ReviewRow
                        icon={<Clock size={13} />}
                        label="Schedule"
                        value={activeCron || '—'}
                        filled={!!activeCron}
                    />
                )}
                <ReviewRow
                    icon={<Wrench size={13} />}
                    label="Tools"
                    value={selectedTools.length > 0 ? `${selectedTools.length} selected` : '—'}
                    filled={selectedTools.length > 0}
                />
            </div>

            {/* ── Notifications — schedule mode only ── */}
            {mode === 'schedule' && (
                <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
                        Notifications
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <NotifyRow
                            label="On completion"
                            sublabel="Alert when scan finishes"
                            value={notifyComplete}
                            onChange={setNotifyComplete}
                        />
                        <NotifyRow
                            label="On failure"
                            sublabel="Alert if scan errors"
                            value={notifyFail}
                            onChange={setNotifyFail}
                        />
                    </div>
                </div>
            )}

            {/* ── Tool roster ── */}
            {selectedTools.length > 0 && (
                <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-default)', flex: 1, overflowY: 'auto' }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
                        Tool roster
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {selectedTools.map(id => {
                            const t = getTool(id);
                            return t ? (
                                <span key={id} style={{
                                    fontFamily: 'var(--font-mono)', fontSize: 11, padding: '3px 8px',
                                    borderRadius: 'var(--radius-sm)',
                                    border: '1px solid var(--border-default)',
                                    backgroundColor: 'var(--bg-elevated)',
                                    color: 'var(--text-secondary)',
                                }}>
                                    {t.label}
                                </span>
                            ) : null;
                        })}
                    </div>
                </div>
            )}

            {/* ── Save as targets — bulk mode only ── */}
            {mode === 'bulk' && targetCount > 0 && setSaveAsTargets && (
                <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-default)', flexShrink: 0 }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
                        Save as targets?
                    </p>

                    <div
                        onClick={() => setSaveAsTargets?.(!saveAsTargets)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                            border: `1px solid ${saveAsTargets ? 'var(--accent-border)' : 'var(--border-default)'}`,
                            backgroundColor: saveAsTargets ? 'var(--accent-subtle)' : 'transparent',
                            cursor: 'pointer', transition: 'all .15s',
                            marginBottom: saveAsTargets ? 8 : 0, userSelect: 'none',
                        }}
                    >
                        <div style={{
                            width: 16, height: 16, borderRadius: 'var(--radius-xs)', flexShrink: 0,
                            border: `1.5px solid ${saveAsTargets ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                            backgroundColor: saveAsTargets ? 'var(--accent-primary)' : 'transparent',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            transition: 'all .15s',
                        }}>
                            {saveAsTargets && <Check size={9} color="var(--text-inverse)" strokeWidth={2.5} />}
                        </div>
                        <div style={{ flex: 1 }}>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500, color: saveAsTargets ? 'var(--accent-primary)' : 'var(--text-secondary)', marginBottom: 2 }}>
                                Save {targetCount} host{targetCount !== 1 ? 's' : ''} as targets
                            </p>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>
                                Track findings over time
                            </p>
                        </div>
                    </div>

                    {saveAsTargets && setTargetTag && (
                        <div>
                            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                                Tag (optional)
                            </p>
                            <input
                                type="text"
                                value={targetTag ?? ''}
                                onChange={e => setTargetTag(e.target.value)}
                                placeholder="e.g. example.com, production"
                                onClick={e => e.stopPropagation()}
                                style={{
                                    width: '100%', padding: '7px 10px',
                                    fontFamily: 'var(--font-sans)', fontSize: 12,
                                    backgroundColor: 'var(--bg-elevated)',
                                    border: '1px solid var(--border-default)',
                                    borderRadius: 'var(--radius-sm)', outline: 'none',
                                    color: 'var(--text-primary)', boxSizing: 'border-box',
                                }}
                                onFocus={e => (e.target.style.borderColor = 'var(--accent-primary)')}
                                onBlur={e => (e.target.style.borderColor = 'var(--border-default)')}
                            />
                        </div>
                    )}
                </div>
            )}

            {/* ── Estimate — bulk mode only ── */}
            {showEstimate && (
                <div style={{
                    margin: '0 14px 14px', padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)', flexShrink: 0,
                }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: 8 }}>
                        Estimated time
                    </p>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 32, fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 4, lineHeight: 1 }}>
                        ~{estimatedMinutes < 60
                            ? `${estimatedMinutes}m`
                            : `${(estimatedMinutes / 60).toFixed(1)}h`}
                    </p>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>
                        {targetCount} targets · {selectedTools.length} tools
                    </p>
                    {toolCategory === 'slow' && (
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--sev-medium-text)', lineHeight: 1.5, marginTop: 6 }}>
                            Tasks dispatched in batches — slow tools take minutes per host.
                        </p>
                    )}
                </div>
            )}

            {/* ── Error ── */}
            {submitError && (
                <div style={{
                    margin: '0 14px 14px', padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--sev-high-border)',
                    backgroundColor: 'var(--sev-high-bg)',
                    display: 'flex', alignItems: 'flex-start', gap: 10, flexShrink: 0,
                }}>
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
                        <circle cx="7" cy="7" r="6" stroke="var(--sev-high-text)" strokeWidth="1.3" />
                        <path d="M7 4.5v3M7 9.5h.01" stroke="var(--sev-high-text)" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--sev-high-text)', lineHeight: 1.6 }}>
                        {submitError}
                    </p>
                </div>
            )}
        </div>
    );
}
