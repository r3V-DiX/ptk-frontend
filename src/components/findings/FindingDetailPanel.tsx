'use client';
// src/components/findings/FindingDetailPanel.tsx

import React, { useState } from 'react';
import { X, FileDown } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { FindingSeverityBadge } from './FindingSeverityBadge';
import AIFixTab from './AIFixTab';
import { formatDate } from '@/features/findings/services/findings.service';

type PanelTab = 'overview' | 'ai-fix' | 'evidence' | 'history';

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string }> = {
    open:           { label: 'Open',          color: 'var(--warn)',            bg: 'var(--warn-dim)',          border: 'rgba(245,158,11,0.25)'  },
    fixed:          { label: 'Fixed',         color: 'var(--status-success)',  bg: 'var(--status-success-bg)', border: 'var(--success-border)'  },
    accepted_risk:  { label: 'Accepted Risk', color: 'var(--sev-medium)',      bg: 'var(--sev-medium-bg)',     border: 'var(--sev-medium-border)'},
    false_positive: { label: 'False Positive',color: 'var(--text-muted)',      bg: 'var(--bg-elevated)',       border: 'var(--border-default)'  },
};

interface Props {
    finding:        Finding;
    onClose:        () => void;
    onStatusChange: (id: string, status: Finding['status']) => Promise<{ success: boolean; error?: string }>;
}

export default function FindingDetailPanel({ finding, onClose, onStatusChange }: Props) {
    const [activeTab,     setActiveTab]     = useState<PanelTab>('overview');
    const [currentStatus, setCurrentStatus] = useState<Finding['status']>(finding.status);
    const [updating,      setUpdating]      = useState(false);
    const [statusError,   setStatusError]   = useState<string | null>(null);

    const raw = finding.ai_remediation as Record<string, unknown> | null;
    const existingAI = raw && typeof raw.text === 'string' && !raw.__error__
        ? (raw as { text: string; generated_at: string; model: string })
        : null;

    const target = finding.scan_info?.target || finding.target || '—';

    const handleStatusUpdate = async (newStatus: Finding['status']) => {
        if (updating || currentStatus === newStatus) return;
        setUpdating(true);
        setStatusError(null);
        const result = await onStatusChange(finding.id, newStatus);
        if (result.success) setCurrentStatus(newStatus);
        else setStatusError(result.error || 'Failed to update status');
        setUpdating(false);
    };

    const stCfg = STATUS_CFG[currentStatus] ?? STATUS_CFG.open;

    const tabBtn = (tab: PanelTab, label: React.ReactNode) => (
        <button
            key={String(tab)}
            onClick={() => setActiveTab(tab)}
            style={{
                padding:      '12px 16px',
                fontSize:     13,
                fontWeight:   500,
                fontFamily:   'var(--font-sans)',
                color:        activeTab === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                background:   'none',
                border:       'none',
                borderBottom: activeTab === tab ? '2px solid var(--accent-primary)' : '2px solid transparent',
                cursor:       'pointer',
                whiteSpace:   'nowrap',
                transition:   'color var(--transition-fast)',
            }}
        >
            {label}
        </button>
    );

    const historyEvents: { text: string; date: string }[] = [];
    historyEvents.push({ text: 'Finding discovered', date: formatDate(finding.created_at) });
    if (existingAI?.generated_at) {
        historyEvents.push({ text: 'AI fix generated', date: formatDate(existingAI.generated_at) });
    }
    if (finding.status !== 'open' && finding.updated_at) {
        const stLabel = STATUS_CFG[finding.status]?.label ?? finding.status;
        historyEvents.push({ text: `Status changed to ${stLabel}`, date: formatDate(finding.updated_at) });
    }

    const statsStrip = [
        { label: 'Severity',    value: finding.severity.charAt(0).toUpperCase() + finding.severity.slice(1) },
        { label: 'First Seen',  value: formatDate(finding.first_seen || finding.created_at) },
        { label: 'Last Seen',   value: formatDate(finding.last_seen  || finding.updated_at  || finding.created_at) },
        { label: 'Occurrences', value: String(finding.occurrence_count ?? 1) },
    ];

    return (
        <div style={{
            width:           560,
            minWidth:        560,
            flexShrink:      0,
            borderLeft:      '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            display:         'flex',
            flexDirection:   'column',
            overflow:        'hidden',
        }}>
            {/* Header */}
            <div style={{ padding: '20px 24px 16px', flexShrink: 0, borderBottom: '1px solid var(--border-default)' }}>
                {/* Top row: close button */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                    <button
                        onClick={onClose}
                        style={{
                            width:        28,
                            height:       28,
                            borderRadius: 'var(--radius-sm)',
                            border:       '1px solid var(--border-default)',
                            background:   'transparent',
                            color:        'var(--text-muted)',
                            cursor:       'pointer',
                            display:      'flex',
                            alignItems:   'center',
                            justifyContent: 'center',
                        }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.backgroundColor = 'var(--bg-elevated)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-muted)'; el.style.backgroundColor = 'transparent'; }}
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* Severity + status badges */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <FindingSeverityBadge severity={finding.severity} size="sm" />
                    <span style={{
                        display:         'inline-flex',
                        alignItems:      'center',
                        gap:             5,
                        padding:         '3px 10px',
                        borderRadius:    'var(--radius-pill)',
                        fontSize:        12,
                        fontWeight:      500,
                        fontFamily:      'var(--font-sans)',
                        color:           stCfg.color,
                        backgroundColor: stCfg.bg,
                        border:          `1px solid ${stCfg.border}`,
                    }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: stCfg.color, flexShrink: 0 }} />
                        {stCfg.label}
                    </span>
                </div>

                <h2 style={{
                    fontSize:   17,
                    fontWeight: 700,
                    color:      'var(--text-primary)',
                    fontFamily: 'var(--font-sans)',
                    margin:     '0 0 4px',
                    lineHeight: 1.3,
                }}>
                    {finding.title}
                </h2>

                <p style={{ fontSize: 14, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0 }}>
                    {target}{finding.tool ? ` · ${finding.tool}` : ''}
                </p>
            </div>

            {/* Tabs */}
            <div style={{
                display:      'flex',
                gap:          4,
                padding:      '0 24px',
                borderBottom: '1px solid var(--border-default)',
                flexShrink:   0,
                overflowX:    'auto',
            }}>
                {tabBtn('overview', 'Overview')}
                {tabBtn('ai-fix', (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ fontSize: 12 }}>✨</span>
                        <span style={{ color: activeTab === 'ai-fix' ? 'var(--text-primary)' : 'var(--accent-primary)' }}>AI Fix</span>
                    </span>
                ))}
                {tabBtn('evidence', 'Evidence')}
                {tabBtn('history',  'History')}
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>

                {activeTab === 'overview' && (
                    <div>
                        {/* Description — hero text, no card background */}
                        {finding.description && (
                            <>
                                <p style={{
                                    fontSize:     15,
                                    color:        'var(--text-primary)',
                                    lineHeight:   1.7,
                                    fontFamily:   'var(--font-sans)',
                                    margin:       '0 0 20px',
                                }}>
                                    {finding.description}
                                </p>
                                <div style={{ borderTop: '1px solid var(--border-default)', marginBottom: 20 }} />
                            </>
                        )}

                        {/* Horizontal stats strip */}
                        <div style={{
                            display:       'flex',
                            alignItems:    'stretch',
                            gap:           0,
                            marginBottom:  20,
                        }}>
                            {statsStrip.map((s, i) => (
                                <React.Fragment key={s.label}>
                                    {i > 0 && (
                                        <div style={{ width: 1, backgroundColor: 'var(--border-default)', flexShrink: 0, margin: '0 16px' }} />
                                    )}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{
                                            fontSize:      10,
                                            color:         'var(--text-muted)',
                                            fontFamily:    'var(--font-sans)',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.06em',
                                            margin:        '0 0 4px',
                                        }}>
                                            {s.label}
                                        </p>
                                        <p style={{
                                            fontSize:   14,
                                            fontWeight: 600,
                                            color:      'var(--text-primary)',
                                            fontFamily: 'var(--font-sans)',
                                            margin:     0,
                                            overflow:   'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}>
                                            {s.value}
                                        </p>
                                    </div>
                                </React.Fragment>
                            ))}
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-default)', marginBottom: 16 }} />

                        {/* Compliance tags */}
                        {finding.compliance_tags && finding.compliance_tags.length > 0 && (
                            <div style={{ marginBottom: 16 }}>
                                <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)', margin: '0 0 8px' }}>
                                    Compliance
                                </p>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {finding.compliance_tags.map((tag, i) => (
                                        <span
                                            key={i}
                                            title={`${tag.name} — Req ${tag.req}: ${tag.title}`}
                                            style={{
                                                display:         'inline-flex',
                                                alignItems:      'center',
                                                gap:             4,
                                                padding:         '3px 8px',
                                                borderRadius:    'var(--radius-sm)',
                                                fontSize:        11,
                                                fontWeight:      600,
                                                fontFamily:      'var(--font-sans)',
                                                color:           tag.color,
                                                backgroundColor: `${tag.color}18`,
                                                border:          `1px solid ${tag.color}40`,
                                                cursor:          'default',
                                            }}
                                        >
                                            <span style={{ fontWeight: 700 }}>{tag.short}</span>
                                            <span style={{ opacity: 0.8 }}>{tag.req}</span>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div style={{ borderTop: '1px solid var(--border-default)', marginBottom: 12 }} />

                        {/* Scan reference */}
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', margin: 0 }}>
                            From scan: …{finding.scan_id?.slice(-14) ?? '—'}
                            {finding.scan_info?.scan_date && <span> · {formatDate(finding.scan_info.scan_date)}</span>}
                        </p>
                    </div>
                )}

                {activeTab === 'ai-fix' && (
                    <AIFixTab
                        findingId={finding.id}
                        initialData={existingAI as Parameters<typeof AIFixTab>[0]['initialData']}
                    />
                )}

                {activeTab === 'evidence' && (
                    <div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-sans)', margin: '0 0 8px' }}>Evidence</p>
                        {finding.evidence ? (
                            <pre style={{
                                backgroundColor: 'var(--bg-primary)',
                                border:          '1px solid var(--border-default)',
                                borderRadius:    'var(--radius-sm)',
                                padding:         '16px 20px',
                                fontFamily:      'var(--font-mono)',
                                fontSize:        13,
                                color:           'var(--text-primary)',
                                whiteSpace:      'pre-wrap',
                                wordBreak:       'break-all',
                                lineHeight:      1.8,
                                margin:          0,
                            }}>
                                {finding.evidence}
                            </pre>
                        ) : (
                            <p style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', fontFamily: 'var(--font-sans)' }}>No evidence available.</p>
                        )}
                    </div>
                )}

                {activeTab === 'history' && (
                    <div>
                        {historyEvents.length === 0 ? (
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', fontFamily: 'var(--font-sans)' }}>
                                No status changes yet
                            </p>
                        ) : (
                            <div style={{ position: 'relative', paddingLeft: 20 }}>
                                <div style={{
                                    position:        'absolute',
                                    left:            7,
                                    top:             4,
                                    bottom:          0,
                                    width:           1,
                                    backgroundColor: 'var(--border-default)',
                                }} />
                                {historyEvents.map((ev, i) => (
                                    <div key={i} style={{ position: 'relative', marginBottom: 20 }}>
                                        <div style={{
                                            position:        'absolute',
                                            left:            -20,
                                            top:             4,
                                            width:           10,
                                            height:          10,
                                            borderRadius:    '50%',
                                            backgroundColor: 'var(--accent-primary)',
                                        }} />
                                        <p style={{ fontSize: 14, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', margin: '0 0 2px' }}>{ev.text}</p>
                                        <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0 }}>{ev.date}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div style={{
                borderTop:       '1px solid var(--border-default)',
                padding:         '16px 24px',
                backgroundColor: 'var(--bg-card)',
                flexShrink:      0,
            }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'var(--font-sans)', letterSpacing: '0.05em', margin: '0 0 8px' }}>
                    Update Status
                </p>

                {statusError && (
                    <p style={{ fontSize: 12, color: 'var(--danger)', fontFamily: 'var(--font-sans)', margin: '0 0 8px' }}>
                        {statusError}
                    </p>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 8 }}>
                    {(['open', 'fixed', 'accepted_risk', 'false_positive'] as Finding['status'][]).map(s => {
                        const cfg      = STATUS_CFG[s]!;
                        const isActive = currentStatus === s;
                        const labels: Record<string, string> = {
                            open:           'Open',
                            fixed:          'Fixed',
                            accepted_risk:  'Accepted Risk',
                            false_positive: 'False Positive',
                        };
                        return (
                            <button
                                key={s}
                                disabled={updating}
                                onClick={() => handleStatusUpdate(s)}
                                style={{
                                    height:          36,
                                    borderRadius:    'var(--radius-sm)',
                                    fontSize:        12,
                                    fontWeight:      500,
                                    fontFamily:      'var(--font-sans)',
                                    cursor:          updating ? 'not-allowed' : 'pointer',
                                    opacity:         updating ? 0.6 : 1,
                                    backgroundColor: isActive ? cfg.color : 'transparent',
                                    color:           isActive ? 'var(--text-inverse)' : 'var(--text-secondary)',
                                    border:          isActive ? 'none' : '1px solid var(--border-default)',
                                    transition:      'all var(--transition-fast)',
                                }}
                            >
                                {labels[s]}
                            </button>
                        );
                    })}
                </div>

                <button
                    style={{
                        width:          '100%',
                        height:         36,
                        display:        'inline-flex',
                        alignItems:     'center',
                        justifyContent: 'center',
                        gap:            6,
                        borderRadius:   'var(--radius-sm)',
                        border:         '1px solid var(--border-default)',
                        background:     'transparent',
                        color:          'var(--text-secondary)',
                        fontSize:       12,
                        fontFamily:     'var(--font-sans)',
                        cursor:         'pointer',
                    }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
                >
                    <FileDown size={12} />
                    Export Finding
                </button>
            </div>
        </div>
    );
}
