'use client';
// src/components/targets/CreateGroupModal.tsx

import React, { useState, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from '@/app/dashboard/targets/shared';

interface Props {
    onClose:   () => void;
    onCreated: (t: ApiTarget) => void;
}

export default function CreateGroupModal({ onClose, onCreated }: Props) {
    const [host,   setHost]   = useState('');
    const [name,   setName]   = useState('');
    const [saving, setSaving] = useState(false);
    const [error,  setError]  = useState('');

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const handleSubmit = async () => {
        const h = host.trim();
        if (!h) { setError('Root domain is required'); return; }
        setSaving(true); setError('');
        try {
            const res = await ptkClient.post('/api/v1/targets', {
                host:     h,
                name:     name.trim() || null,
                is_group: true,
            });
            onCreated(res.data as ApiTarget);
            onClose();
        } catch (e: any) {
            setError(e?.response?.data?.detail ?? e?.error?.message ?? 'Failed to create group');
        } finally { setSaving(false); }
    };

    const inputStyle: React.CSSProperties = {
        width: '100%', padding: '9px 12px',
        backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-sm)', color: 'var(--text-primary)', fontSize: 12,
        outline: 'none', fontFamily: 'var(--font-sans)', boxSizing: 'border-box',
    };
    const lbl: React.CSSProperties = {
        display: 'block', fontSize: 10, color: 'var(--text-faint)',
        marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.08em', fontFamily: 'var(--font-sans)',
    };
    const focus = (e: React.FocusEvent<HTMLInputElement>) => (e.target.style.borderColor = 'var(--accent-primary)');
    const blur  = (e: React.FocusEvent<HTMLInputElement>) => (e.target.style.borderColor = 'var(--border-default)');

    return (
        <div
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(2px)' }}>
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 420, overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <span style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-sans)' }}>Create Group</span>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', fontSize: 16 }}>×</button>
                </div>

                {/* Body */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>

                    {/* Info banner */}
                    <div style={{ padding: '10px 12px', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1.5 }}>
                        Groups organise multiple targets under one project. Scanning a group scans all its targets.
                    </div>

                    {/* Root domain */}
                    <div>
                        <label style={lbl}>Root Domain *</label>
                        <input
                            autoFocus type="text"
                            placeholder="example.com"
                            value={host}
                            onChange={e => setHost(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
                            style={inputStyle}
                            onFocus={focus} onBlur={blur}
                        />
                    </div>

                    {/* Label */}
                    <div>
                        <label style={lbl}>Group Name <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                        <input
                            type="text"
                            placeholder="Acme Corp Infrastructure"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleSubmit(); }}
                            style={inputStyle}
                            onFocus={focus} onBlur={blur}
                        />
                    </div>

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
                    <button
                        onClick={handleSubmit}
                        disabled={saving || !host.trim()}
                        style={{
                            padding: '8px 20px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)',
                            cursor: (saving || !host.trim()) ? 'not-allowed' : 'pointer',
                            color:           (saving || !host.trim()) ? 'var(--text-faint)'    : 'var(--text-inverse)',
                            backgroundColor: (saving || !host.trim()) ? 'var(--bg-elevated)'   : 'var(--accent-primary)',
                            border: `1px solid ${(saving || !host.trim()) ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                            transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
                        }}>
                        {saving ? 'Creating…' : 'Create Group'}
                    </button>
                </div>
            </div>
        </div>
    );
}
