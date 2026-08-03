'use client';
// src/components/targets/AddInventoryModal.tsx

import React, { useState, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { extractApiError } from '@/lib/utils/api-error';
import { useFocusTrap } from '@/hooks/use-focus-trap';

const inputStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px', boxSizing: 'border-box',
    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: 12,
    outline: 'none', fontFamily: 'var(--font-sans)',
};

const lbl: React.CSSProperties = {
    display: 'block', fontSize: 10, color: 'var(--text-faint)',
    marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--font-sans)',
};

const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = 'var(--accent-primary)');
const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
    (e.target.style.borderColor = 'var(--border-default)');

type AssetType = 'domain' | 'subdomain' | 'ip' | 'cidr' | 'url';

const ASSET_TYPES: { key: AssetType; label: string; placeholder: string; hint: string }[] = [
    { key: 'domain',    label: 'Domain',    placeholder: 'example.com',           hint: 'Root domain'            },
    { key: 'subdomain', label: 'Subdomain', placeholder: 'api.example.com',       hint: 'Sub-level host'         },
    { key: 'ip',        label: 'IP',        placeholder: '192.168.1.1',           hint: 'IPv4 address'           },
    { key: 'cidr',      label: 'CIDR',      placeholder: '10.0.0.0/24',           hint: 'IP range'               },
    { key: 'url',       label: 'URL',       placeholder: 'https://example.com/api', hint: 'Specific endpoint'    },
];

const TYPE_COLOR: Record<AssetType, string> = {
    domain:    'var(--accent-primary)',
    subdomain: 'var(--sev-info-text)',
    ip:        'var(--sev-medium-text)',
    cidr:      'var(--sev-high-text)',
    url:       'var(--sev-low-text)',
};

type Mode = 'group' | 'asset';

interface Props {
    groups:            ApiTarget[];
    initialMode?:      Mode;
    preselectedGroup?: ApiTarget | null;
    onClose:           () => void;
    onCreated:         (t: ApiTarget) => void;
}

export default function AddInventoryModal({
    groups,
    initialMode = 'asset',
    preselectedGroup,
    onClose,
    onCreated,
}: Props) {
    const [mode,     setMode]     = useState<Mode>(initialMode);
    const [saving,   setSaving]   = useState(false);
    const [error,    setError]    = useState('');
    const [showMore, setShowMore] = useState(false);
    const trapRef = useFocusTrap(true);

    const [gHost, setGHost] = useState('');
    const [gName, setGName] = useState('');

    const [assetType, setAssetType] = useState<AssetType>('domain');
    const [aHost,     setAHost]     = useState('');
    const [aGroupId,  setAGroupId]  = useState(preselectedGroup?.id ?? '');
    const [aLabel,    setALabel]    = useState('');
    const [aTags,     setATags]     = useState('');

    useEffect(() => {
        if (preselectedGroup) {
            setMode('asset');
            setAGroupId(preselectedGroup.id);
        }
    }, [preselectedGroup]);

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const switchMode = (m: Mode) => { setMode(m); setError(''); };

    const submitGroup = async () => {
        const h = gHost.trim();
        if (!h) { setError('Root domain is required'); return; }
        setSaving(true); setError('');
        try {
            const res = await ptkClient.post('/api/v1/targets', {
                host: h, name: gName.trim() || null, is_group: true,
            });
            onCreated(res.data as ApiTarget);
            onClose();
        } catch (e: unknown) {
            setError(extractApiError(e, 'Failed to create group'));
        } finally { setSaving(false); }
    };

    const submitAsset = async () => {
        const h = aHost.trim();
        if (!h) { setError('Host is required'); return; }
        setSaving(true); setError('');
        try {
            const res = await ptkClient.post('/api/v1/targets', {
                host:      h,
                name:      aLabel.trim() || null,
                tags:      aTags.split(',').map(t => t.trim()).filter(Boolean),
                is_group:  false,
                parent_id: aGroupId || null,
                type:      assetType,
            });
            onCreated(res.data as ApiTarget);
            onClose();
        } catch (e: unknown) {
            setError(extractApiError(e, 'Failed to add asset'));
        } finally { setSaving(false); }
    };

    const handleSubmit = () => mode === 'group' ? submitGroup() : submitAsset();
    const handleEnter  = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSubmit(); };

    const currentType = ASSET_TYPES.find(t => t.key === assetType)!;
    const typeColor   = TYPE_COLOR[assetType];

    return (
        <div
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(3px)' }}>

            <div
                ref={trapRef as React.Ref<HTMLDivElement>}
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-inventory-title"
                style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 480, overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>

                {/* Header with mode toggle */}
                <div style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px 0' }}>
                        <span id="add-inventory-title" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>Add to Inventory</span>
                        <button onClick={onClose} aria-label="Close add inventory" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', fontSize: 18, lineHeight: 1 }}>×</button>
                    </div>

                    <div style={{ display: 'flex', padding: '10px 20px 0', gap: 2 }}>
                        {(['group', 'asset'] as Mode[]).map(m => (
                            <button key={m} onClick={() => switchMode(m)} style={{
                                padding: '7px 18px', fontSize: 11, fontWeight: mode === m ? 600 : 500,
                                borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0', cursor: 'pointer', border: 'none',
                                color:           mode === m ? 'var(--accent-primary)' : 'var(--text-muted)',
                                backgroundColor: mode === m ? 'var(--bg-card)' : 'transparent',
                                borderBottom:    mode === m ? '2px solid var(--accent-primary)' : '2px solid transparent',
                                transition: 'all 0.12s', fontFamily: 'var(--font-sans)',
                            }}>
                                {m === 'group' ? 'Group' : 'Asset'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Body */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>

                    {mode === 'group' && (
                        <>
                            <div style={{ padding: '10px 12px', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1.6 }}>
                                A group organises multiple assets under one project. Scanning a group scans all its assets.
                            </div>

                            <div>
                                <label htmlFor="inv-group-host" style={lbl}>Root Domain *</label>
                                <input id="inv-group-host" autoFocus type="text" placeholder="example.com"
                                    value={gHost} onChange={e => setGHost(e.target.value)}
                                    onKeyDown={handleEnter} style={inputStyle}
                                    onFocus={onFocus} onBlur={onBlur} />
                            </div>

                            <div>
                                <label htmlFor="inv-group-name" style={lbl}>Group Name <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                                <input id="inv-group-name" type="text" placeholder="Acme Corp Infrastructure"
                                    value={gName} onChange={e => setGName(e.target.value)}
                                    onKeyDown={handleEnter} style={inputStyle}
                                    onFocus={onFocus} onBlur={onBlur} />
                            </div>
                        </>
                    )}

                    {mode === 'asset' && (
                        <>
                            <div>
                                <label id="inv-asset-type-label" style={lbl}>Asset Type</label>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    {ASSET_TYPES.map(t => {
                                        const active = assetType === t.key;
                                        const c      = TYPE_COLOR[t.key];
                                        return (
                                            <button key={t.key} onClick={() => { setAssetType(t.key); setError(''); }}
                                                style={{
                                                    padding: '6px 14px', fontSize: 11, fontWeight: active ? 600 : 500,
                                                    borderRadius: 'var(--radius-sm)', cursor: 'pointer', transition: 'all 0.12s', fontFamily: 'var(--font-sans)',
                                                    color:           active ? c : 'var(--text-muted)',
                                                    backgroundColor: active ? `color-mix(in srgb, ${c} 10%, transparent)` : 'var(--bg-elevated)',
                                                    border:          active ? `1px solid color-mix(in srgb, ${c} 35%, transparent)` : '1px solid var(--border-default)',
                                                }}>
                                                {t.label}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 6, fontFamily: 'var(--font-sans)' }}>
                                    {currentType.hint}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="inv-asset-host" style={lbl}>Host *</label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        id="inv-asset-host"
                                        autoFocus={!preselectedGroup} type="text"
                                        placeholder={currentType.placeholder}
                                        value={aHost}
                                        onChange={e => { setAHost(e.target.value); setError(''); }}
                                        onKeyDown={handleEnter}
                                        style={{ ...inputStyle, paddingRight: 70 }}
                                        onFocus={onFocus} onBlur={onBlur}
                                    />
                                    <span style={{
                                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                                        fontSize: 9, fontWeight: 700, letterSpacing: '0.06em',
                                        color: typeColor, padding: '2px 6px', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)',
                                        backgroundColor: `color-mix(in srgb, ${typeColor} 10%, transparent)`,
                                        border: `1px solid color-mix(in srgb, ${typeColor} 30%, transparent)`,
                                    }}>{assetType.toUpperCase()}</span>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="inv-asset-group" style={lbl}>Add to Group <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                                <select id="inv-asset-group" value={aGroupId} onChange={e => setAGroupId(e.target.value)}
                                    style={{ ...inputStyle, cursor: 'pointer' }}
                                    onFocus={onFocus} onBlur={onBlur}>
                                    <option value="">— Standalone (no group) —</option>
                                    {groups.map(g => (
                                        <option key={g.id} value={g.id}>
                                            {g.host}{g.name ? ` — ${g.name}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <button onClick={() => setShowMore(v => !v)} style={{
                                background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                                display: 'flex', alignItems: 'center', gap: 6,
                                color: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--font-sans)', width: 'fit-content',
                            }}>
                                <span style={{ fontSize: 9, transition: 'transform 0.15s', display: 'inline-block', transform: showMore ? 'rotate(90deg)' : 'none' }}>▶</span>
                                {showMore ? 'Hide' : 'More options'}
                                <span style={{ fontSize: 9, color: 'var(--text-faint)' }}>label, tags</span>
                            </button>

                            {showMore && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '12px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)' }}>
                                    <div>
                                        <label htmlFor="inv-asset-label" style={lbl}>Label <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                                        <input id="inv-asset-label" type="text" placeholder="Production API"
                                            value={aLabel} onChange={e => setALabel(e.target.value)}
                                            style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                                    </div>
                                    <div>
                                        <label htmlFor="inv-asset-tags" style={lbl}>Tags <span style={{ color: 'var(--text-faint)' }}>(comma separated)</span></label>
                                        <input id="inv-asset-tags" type="text" placeholder="production, critical"
                                            value={aTags} onChange={e => setATags(e.target.value)}
                                            style={inputStyle} onFocus={onFocus} onBlur={onBlur} />
                                        {aTags.trim() && (
                                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                                                {aTags.split(',').map(t => t.trim()).filter(Boolean).map(tag => (
                                                    <span key={tag} style={{ fontSize: 10, padding: '2px 7px', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)' }}>{tag}</span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {error && (
                        <div style={{ padding: '8px 12px', fontSize: 11, color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)' }}>
                            {error}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <button onClick={onClose} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        Cancel
                    </button>
                    <button onClick={handleSubmit} disabled={saving || (mode === 'group' ? !gHost.trim() : !aHost.trim())} style={{
                        padding: '8px 20px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)', transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
                        cursor:          saving ? 'not-allowed' : 'pointer',
                        color:           (saving || (mode === 'group' ? !gHost.trim() : !aHost.trim())) ? 'var(--text-faint)' : 'var(--text-inverse)',
                        backgroundColor: (saving || (mode === 'group' ? !gHost.trim() : !aHost.trim())) ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                        border:          `1px solid ${(saving || (mode === 'group' ? !gHost.trim() : !aHost.trim())) ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                    }}>
                        {saving ? 'Adding…' : mode === 'group' ? 'Create Group' : '+ Add Asset'}
                    </button>
                </div>
            </div>
        </div>
    );
}
