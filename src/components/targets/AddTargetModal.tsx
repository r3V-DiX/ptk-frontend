'use client';
// src/components/targets/AddTargetModal.tsx

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { extractApiError, extractValidationErrors, getBillingRecoveryAction, type RecoveryAction } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { ApiTarget } from '@/app/dashboard/targets/shared';


const TYPE_COLORS: Record<string, string> = {
    domain:    'var(--accent-primary)',
    subdomain: 'var(--sev-info-text)',
    ip:        'var(--sev-medium-text)',
    ipv6:      'var(--sev-medium-text)',
    url:       'var(--sev-low-text)',
    cidr:      'var(--sev-high-text)',
};

function detectType(host: string): string | null {
    const h = host.trim().toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/$/, '');
    if (!h) return null;
    if (/^[\d.:]+\/\d+$/.test(h))             return 'cidr';
    if (/\//.test(h))                          return 'url';
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h))    return 'ip';
    if (h.includes(':'))                        return 'ipv6';
    const dots = (h.match(/\./g) ?? []).length;
    if (dots >= 2)                             return 'subdomain';
    if (dots === 1)                            return 'domain';
    return null;
}

const inputStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px',
    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: 12,
    outline: 'none', boxSizing: 'border-box', fontFamily: 'var(--font-sans)',
};

const lbl: React.CSSProperties = {
    display: 'block', fontSize: 10, color: 'var(--text-faint)',
    marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--font-sans)',
};

export default function AddTargetModal({
    groups,
    onClose,
    onCreated,
}: {
    groups:    ApiTarget[];
    onClose:   () => void;
    onCreated: (t: ApiTarget) => void;
}) {
    const { isPlatformAdmin } = useAuth();
    const [host,     setHost]     = useState('');
    const [showMore, setShowMore] = useState(false);
    const [name,     setName]     = useState('');
    const [tags,     setTags]     = useState('');
    const [parentId, setParentId] = useState('');
    const [saving,   setSaving]   = useState(false);
    const [error,    setError]    = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);

    const detectedType = useMemo(() => detectType(host), [host]);
    const badgeColor   = detectedType ? (TYPE_COLORS[detectedType] ?? 'var(--accent-primary)') : 'var(--accent-primary)';

    const handleSubmit = async () => {
        const h = host.trim();
        if (!h) { setError('Host is required'); setFieldErrors({}); setRecoveryAction(null); return; }
        setSaving(true); setError(''); setFieldErrors({}); setRecoveryAction(null);
        try {
            const res = await ptkClient.post('/api/v2/targets', {
                host:      h,
                name:      name.trim() || null,
                tags:      tags.split(',').map(t => t.trim()).filter(Boolean),
                is_group:  false,
                parent_id: parentId || null,
            });
            onCreated(res.data as ApiTarget);
            onClose();
        } catch (e: unknown) {
            const fe = extractValidationErrors(e);
            setFieldErrors(fe);
            // When a field-specific message exists for the host, the inline field
            // error below already explains the problem — keep the banner generic
            // and non-redundant.
            setError(fe.host ? '' : extractApiError(e, 'Failed to create target'));
            setRecoveryAction(getBillingRecoveryAction(e));
        } finally { setSaving(false); }
    };

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const focus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => (e.target.style.borderColor = 'var(--accent-primary)');
    const blur  = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => (e.target.style.borderColor = 'var(--border-default)');

    return (
        <div
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(2px)' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 440, overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>Add Target</span>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', fontSize: 16 }}>×</button>
                </div>

                {/* Body */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>

                    {/* Host */}
                    <div>
                        <label style={lbl}>Host *</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                autoFocus type="text"
                                placeholder="api.example.com / Domain, subdomain, IP, URL, or CIDR block"
                                value={host}
                                onChange={e => { setHost(e.target.value); if (fieldErrors.host) setFieldErrors({}); }}
                                onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
                                style={{
                                    ...inputStyle,
                                    paddingRight: detectedType ? 80 : 12,
                                    border: fieldErrors.host ? '1px solid var(--sev-high-border)' : inputStyle.border,
                                }}
                                aria-invalid={!!fieldErrors.host}
                                onFocus={focus} onBlur={blur}
                            />
                            {detectedType && (
                                <span style={{
                                    position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                                    fontSize: 9, fontWeight: 700, letterSpacing: '0.06em',
                                    color: badgeColor, padding: '2px 5px', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)',
                                    backgroundColor: `color-mix(in srgb, ${badgeColor} 12%, transparent)`,
                                    border: `1px solid color-mix(in srgb, ${badgeColor} 28%, transparent)`,
                                }}>{detectedType.toUpperCase()}</span>
                            )}
                        </div>
                        {fieldErrors.host && (
                            <p className="ptk-modal-in" style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--danger-text)', fontFamily: 'var(--font-sans)' }}>
                                {fieldErrors.host}
                            </p>
                        )}
                    </div>

                    {/* More options toggle */}
                    <button
                        onClick={() => setShowMore(v => !v)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--font-sans)', width: 'fit-content' }}>
                        <span style={{ fontSize: 9, transition: 'transform 0.15s', display: 'inline-block', transform: showMore ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                        {showMore ? 'Hide options' : 'More options'}
                        <span style={{ fontSize: 9, color: 'var(--text-faint)' }}>label, group, tags</span>
                    </button>

                    {showMore && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                            {groups.length > 0 && (
                                <div>
                                    <label style={lbl}>Group <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                                    <select value={parentId} onChange={e => setParentId(e.target.value)}
                                        style={{ ...inputStyle, cursor: 'pointer' }} onFocus={focus} onBlur={blur}>
                                        <option value="">— Standalone —</option>
                                        {groups.map(g => (
                                            <option key={g.id} value={g.id}>
                                                {g.host}{g.name ? ` (${g.name})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <div>
                                <label style={lbl}>Label <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                                <input type="text" placeholder="Production API"
                                    value={name} onChange={e => setName(e.target.value)}
                                    style={inputStyle} onFocus={focus} onBlur={blur} />
                            </div>
                            <div>
                                <label style={lbl}>Tags <span style={{ color: 'var(--text-faint)' }}>(comma separated)</span></label>
                                <input type="text" placeholder="production, api, critical"
                                    value={tags} onChange={e => setTags(e.target.value)}
                                    style={inputStyle} onFocus={focus} onBlur={blur} />
                                {tags.trim() && (
                                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                                        {tags.split(',').map(t => t.trim()).filter(Boolean).map(tag => (
                                            <span key={tag} style={{ fontSize: 10, padding: '2px 7px', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)' }}>{tag}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {(error || recoveryAction) && (
                        <ErrorRetryBanner
                            error={error || 'This action is blocked by your current plan limit.'}
                            compact
                            showRequestId={false}
                            actions={
                                !isPlatformAdmin && recoveryAction ? (
                                    <Link
                                        href={recoveryAction.href}
                                        style={{ flexShrink: 0, padding: '4px 10px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)', fontSize: 11, fontWeight: 700, textDecoration: 'none' }}
                                    >
                                        {recoveryAction.label}
                                    </Link>
                                ) : null
                            }
                        />
                    )}

                </div>

                {/* Footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <button onClick={onClose} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        Cancel
                    </button>
                    <button onClick={handleSubmit} disabled={saving || !host.trim()} style={{
                        padding: '8px 20px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)',
                        cursor: (saving || !host.trim()) ? 'not-allowed' : 'pointer',
                        color:           (saving || !host.trim()) ? 'var(--text-faint)'    : 'var(--text-inverse)',
                        backgroundColor: (saving || !host.trim()) ? 'var(--bg-elevated)'   : 'var(--accent-primary)',
                        border: `1px solid ${(saving || !host.trim()) ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                        transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
                    }}>
                        {saving ? 'Adding…' : '+ Add Target'}
                    </button>
                </div>
            </div>
        </div>
    );
}
