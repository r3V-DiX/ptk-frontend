'use client';
// src/components/targets/EditTargetModal.tsx

import React, { useState, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';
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

const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    (e.target.style.borderColor = 'var(--accent-primary)');
const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    (e.target.style.borderColor = 'var(--border-default)');

interface Props {
    targetId: string;
    initial: {
        name:  string | null;
        tags:  string[];
        notes: string | null;
    };
    onClose:   () => void;
    onUpdated: (patch: { name: string | null; tags: string[]; notes: string | null }) => void;
}

export default function EditTargetModal({ targetId, initial, onClose, onUpdated }: Props) {
    const [name,   setName]   = useState(initial.name   ?? '');
    const [tags,   setTags]   = useState((initial.tags  ?? []).join(', '));
    const [notes,  setNotes]  = useState(initial.notes  ?? '');
    const [saving, setSaving] = useState(false);
    const [error,  setError]  = useState('');
    const trapRef = useFocusTrap(true);

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    const handleSave = async () => {
        setSaving(true);
        setError('');
        try {
            const patch = {
                name:  name.trim() || null,
                tags:  tags.split(',').map(t => t.trim()).filter(Boolean),
                notes: notes.trim() || null,
            };
            await ptkClient.patch(`/api/v2/targets/${targetId}`, patch);
            onUpdated(patch);
            onClose();
        } catch (e: unknown) {
            setError(extractApiError(e, 'Failed to update target.'));
        } finally {
            setSaving(false);
        }
    };

    const parsedTags = tags.split(',').map(t => t.trim()).filter(Boolean);

    return (
        <div
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(3px)' }}>

            <div
                ref={trapRef as React.Ref<HTMLDivElement>}
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-target-title"
                style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 440, overflow: 'hidden', boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <span id="edit-target-title" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>Edit Target</span>
                    <button onClick={onClose} aria-label="Close edit target" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', fontSize: 18, lineHeight: 1 }}>×</button>
                </div>

                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                        <label htmlFor="edit-target-name" style={lbl}>Label <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                        <input
                            id="edit-target-name"
                            autoFocus
                            type="text"
                            placeholder="Production API"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onKeyDown={e => { if (e.key === 'Enter') handleSave(); }}
                            style={inputStyle}
                            onFocus={onFocus} onBlur={onBlur}
                        />
                    </div>

                    <div>
                        <label htmlFor="edit-target-tags" style={lbl}>Tags <span style={{ color: 'var(--text-faint)' }}>(comma separated)</span></label>
                        <input
                            id="edit-target-tags"
                            type="text"
                            placeholder="production, critical"
                            value={tags}
                            onChange={e => setTags(e.target.value)}
                            style={inputStyle}
                            onFocus={onFocus} onBlur={onBlur}
                        />
                        {parsedTags.length > 0 && (
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                                {parsedTags.map(tag => (
                                    <span key={tag} style={{ fontSize: 10, padding: '2px 7px', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)' }}>{tag}</span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div>
                        <label htmlFor="edit-target-notes" style={lbl}>Notes <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                        <textarea
                            id="edit-target-notes"
                            placeholder="Internal notes about this target..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            rows={3}
                            style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                            onFocus={onFocus} onBlur={onBlur}
                        />
                    </div>

                    {error && (
                        <div style={{ padding: '8px 12px', fontSize: 11, color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', fontFamily: 'var(--font-sans)' }}>
                            {error}
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <button onClick={onClose} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        style={{
                            padding: '8px 20px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            color: saving ? 'var(--text-faint)' : 'var(--text-inverse)',
                            backgroundColor: saving ? 'var(--bg-elevated)' : 'var(--accent-primary)',
                            border: `1px solid ${saving ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                            transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
                        }}>
                        {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
}
