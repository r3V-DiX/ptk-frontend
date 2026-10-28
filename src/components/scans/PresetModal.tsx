'use client';
// src/components/scans/PresetModal.tsx
//
// Shared preset selection modal.
// Used by: ScanButton (target detail), ChildRow / UnscannedRow (GroupedView)

import React, { useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { X } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { extractApiError, getBillingRecoveryAction, type RecoveryAction } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { PRESETS, getPreset, AIPresetSuggestion, toolLabel } from '@/components/new-scan/components/PresetPicker';
import { useActiveTools } from '@/features/scans/hooks/use-active-tools';
import { useAuth } from '@/contexts/auth-context';

export interface PresetModalProps {
    targetHost:  string;
    targetId:    string;
    isGroup:     boolean;
    childHosts:  string[];
    childCount:  number;
    onClose:     () => void;
    onLaunched:  (presetId: string) => void;
}

export default function PresetModal({
    targetHost, targetId, isGroup, childHosts, childCount, onClose, onLaunched,
}: PresetModalProps) {
    const router = useRouter();
    const { isPlatformAdmin } = useAuth();
    const [selected,  setSelected]  = useState('quick');

    const [launching, setLaunching] = useState(false);
    const [error,     setError]     = useState('');
    const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);
    const [customTools, setCustomTools] = useState<string[]>([]);
    const [warnings, setWarnings] = useState<string[]>([]);
    const { tools: activeTools } = useActiveTools();

    const targetCount = isGroup ? childCount : 1;

    const handleLaunch = useCallback(async () => {
        setLaunching(true);
        setError('');
        setRecoveryAction(null);

        try {
            const body: Record<string, any> = {
                preset: selected,
            };

            if (selected === 'custom') {
                body.tools = customTools;
            }

            if (targetId) {
                const res = await ptkClient.post(
                    `/api/v2/targets/${targetId}/scan`,
                    body
                );

                const raw = res.data?.data ?? res.data;
                const scanId = raw?.scan_id ?? raw?.id ?? res.data?.scan_id ?? res.data?.id;
                const bulkId = raw?.bulk_scan_id ?? res.data?.bulk_scan_id;
                const mode = raw?.mode ?? res.data?.mode;

                if (raw?.warnings?.length) {
                    setWarnings(raw.warnings);
                } else if (res.data?.warnings?.length) {
                    setWarnings(res.data.warnings);
                }
                onLaunched(selected);

                if (mode === 'group' || (isGroup && (bulkId || scanId))) {
                    router.push(`/dashboard/scans/bulk/${bulkId ?? scanId}`);
                } else if (scanId) {
                    router.push(`/dashboard/scans/${scanId}`);
                } else {
                    router.push('/dashboard/scans');
                }

            } else {
                const res = await ptkClient.post('/api/v2/scans', {
                    target: targetHost,
                    preset: selected,
                    ...(selected === 'custom' ? { tools: customTools } : {}),
                });

                const data = res.data?.data ?? res.data;
                const sid = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;

                onLaunched(selected);
                router.push(sid ? `/dashboard/scans/${sid}` : '/dashboard/scans');
            }

            onClose();

        } catch (e: unknown) {
            setError(extractApiError(e, 'Failed to launch scan'));
            setRecoveryAction(getBillingRecoveryAction(e));
        } finally {
            setLaunching(false);
        }
    }, [selected, customTools, targetId, targetHost, router, onClose, onLaunched]);

    // Close on Escape
    React.useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { setWarnings([]); onClose(); } };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const modalContent = (
        <div
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
            style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'var(--bg-overlay)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(3px)' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 520, overflow: 'hidden', boxShadow: 'var(--shadow-modal)', fontFamily: 'var(--font-sans)' }}>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}>
                    <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
                        Select Preset
                    </span>
                    <button
                        onClick={onClose}
                        style={{
                            width: 28, height: 28, borderRadius: 'var(--radius-sm)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            color: 'var(--text-muted)', backgroundColor: 'transparent',
                            border: '1px solid var(--border-default)', cursor: 'pointer',
                            transition: 'all 0.12s',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; }}
                    >
                        <X size={14} />
                    </button>
                </div>

                {/* Preset list */}
                <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
                        {isGroup ? `Scanning ${childCount} subdomains` : `Target: ${targetHost}`}
                    </div>

                    {!isGroup && targetId && (
                        <AIPresetSuggestion
                            targetId={targetId}
                            onAccept={(preset) => setSelected(preset)}
                        />
                    )}

                    {PRESETS.map(preset => {
                        const isSelected = selected === preset.id;
                        const overLimit  = preset.max_targets !== null && targetCount > preset.max_targets && !isGroup;
                        return (
                            <div
                                key={preset.id}
                                onClick={() => setSelected(preset.id)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 12,
                                    padding: '10px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                    border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                    backgroundColor: isSelected ? 'var(--accent-primary-muted)' : 'var(--bg-card)',
                                    transition: 'all 0.12s',
                                }}
                                onMouseEnter={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; } }}
                                onMouseLeave={e => { if (!isSelected) { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-card)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; } }}>

                                <div style={{ width: 14, height: 14, borderRadius: '50%', border: `1.5px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-strong)'}`, backgroundColor: isSelected ? 'var(--accent-primary)' : 'transparent', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.12s' }}>
                                    {isSelected && <div style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--text-inverse)' }} />}
                                </div>

                                {preset.icon && (() => {
                                    const IconComp = preset.icon;
                                    return <IconComp size={16} className="shrink-0 text-text-secondary" />;
                                })()}

                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <span style={{ fontSize: 12, fontWeight: 700, color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)' }}>{preset.label}</span>
                                        {preset.estimated_minutes && (
                                            <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>~{preset.estimated_minutes}m</span>
                                        )}
                                        {isGroup && preset.estimated_minutes && (
                                            <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                                                (~{preset.estimated_minutes * childCount}m for {childCount})
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{preset.description}</div>
                                </div>

                                {overLimit && (
                                    <span style={{ fontSize: 9, color: 'var(--sev-medium-text)', flexShrink: 0 }}>Large target</span>
                                )}
                            </div>
                        );
                    })}

                    {selected === 'custom' && (
                    <div style={{ padding: '12px 14px', border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', marginTop: 4 }}>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 8,
                            textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                            Select tools
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {(activeTools.length > 0 ? activeTools.map(t => t.id) : ['httpx', 'headers', 'cors', 'dmarc', 'dns', 'subfinder', 'takeover', 'nmap', 'nikto', 'wpscan', 'waf', 'tlsinfo']).map(tool => {
                                const active = customTools.includes(tool);
                                return (
                                    <button key={tool}
                                        onClick={() => setCustomTools(prev =>
                                            active ? prev.filter(t => t !== tool) : [...prev, tool]
                                        )}
                                        style={{ padding: '4px 10px', fontSize: 10, fontWeight: 600,
                                            borderRadius: 'var(--radius-sm)', cursor: 'pointer', border: 'none',
                                            fontFamily: 'var(--font-mono)',
                                            color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                                            backgroundColor: active ? 'var(--accent-primary-muted)' : 'var(--bg-card)',
                                            outline: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}` }}>
                                        {toolLabel(tool)}
                                    </button>
                                );
                            })}
                        </div>
                        {customTools.length > 0 && (
                            <div style={{ fontSize: 10, color: 'var(--accent-primary)', marginTop: 8 }}>
                                {customTools.length} tool{customTools.length !== 1 ? 's' : ''} selected
                            </div>
                        )}
                        {customTools.length === 0 && (
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 8 }}>
                                Select at least one tool to continue
                            </div>
                        )}
                    </div>
                    )}
                </div>

                {isGroup && childCount > 0 && (
                    <div style={{
                        margin: '0 20px', padding: '8px 12px',
                        fontSize: 11,
                        color: 'var(--text-secondary)',
                        backgroundColor: 'var(--accent-primary-muted)',
                        border: '1px solid var(--accent-primary)',
                        borderRadius: 'var(--radius-sm)',
                    }}>
                        This will queue {childCount} individual scan{childCount !== 1 ? 's' : ''},
                        one for each subdomain in the group.
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div style={{ margin: '0 20px 12px' }}>
                        <ErrorRetryBanner
                            error={error}
                            compact
                            showRequestId={false}
                            actions={
                                !isPlatformAdmin && recoveryAction ? (
                                    <Link
                                        href={recoveryAction.href}
                                        style={{
                                            flexShrink: 0, padding: '4px 10px', borderRadius: 'var(--radius-md)',
                                            backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
                                            fontSize: 11, fontWeight: 700, textDecoration: 'none',
                                        }}
                                    >
                                        {recoveryAction.label}
                                    </Link>
                                ) : null
                            }
                        />
                    </div>
                )}


                {/* Warnings */}
                {warnings.length > 0 && (
                    <div style={{ margin: '0 20px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div style={{ fontSize: 10, color: 'var(--sev-medium-text)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>
                            Tool compatibility notes
                        </div>
                        {warnings.map((w, i) => (
                            <div key={i} style={{ padding: '6px 10px', fontSize: 11, color: 'var(--text-secondary)', backgroundColor: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 'var(--radius-sm)' }}>
                                {w}
                            </div>
                        ))}
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            Scan launched — these are informational only
                        </div>
                    </div>
                )}

                {/* Footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-card)' }}>
                    <button onClick={onClose} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'all 0.12s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}>
                        Cancel
                    </button>
                    <button
                        onClick={handleLaunch}
                        disabled={launching || (selected === 'custom' && customTools.length === 0)}
                        style={{
                            padding: '8px 20px', fontSize: 12, fontWeight: 700,
                            color: 'var(--text-inverse)',
                            backgroundColor: launching ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                            border: `1px solid ${launching ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                            borderRadius: 'var(--radius-sm)',
                            cursor: (launching || (selected === 'custom' && customTools.length === 0)) ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s',
                            fontFamily: 'var(--font-sans)',
                            display: 'flex', alignItems: 'center', gap: 6,
                            opacity: (launching || (selected === 'custom' && customTools.length === 0)) ? 0.5 : 1,
                        }}>
                        {launching && <span style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />}
                        {launching
                            ? 'Launching…'
                            : isGroup
                                ? `Scan ${childCount} target${childCount !== 1 ? 's' : ''}`
                                : `Launch scan`
                        }
                    </button>
                </div>
            </div>
        </div>
    );

    if (typeof document === 'undefined') return null;
    return createPortal(modalContent, document.body);
}
