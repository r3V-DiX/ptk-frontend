'use client';
// src/components/targets/BulkImportModal.tsx

import React, { useState, useMemo, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import TypeBadge from './TypeBadge';
import { useFocusTrap } from '@/hooks/use-focus-trap';

function detectType(raw: string): string | null {
    const h = raw.trim().toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/$/, '');
    if (!h) return null;
    if (/^[\d.:]+\/\d+$/.test(h))          return 'cidr';
    if (/\//.test(h))                       return 'url';
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return 'ip';
    if (h.includes(':'))                    return 'ipv6';
    const dots = (h.match(/\./g) ?? []).length;
    if (dots >= 2)                          return 'subdomain';
    if (dots === 1)                         return 'domain';
    return null;
}

interface PreviewRow {
    raw:  string;
    host: string;
    type: string | null;
    valid: boolean;
}

interface Props {
    groups:    ApiTarget[];
    onClose:   () => void;
    onCreated: (targets: ApiTarget[]) => void;
    initialText?: string;
}

export default function BulkImportModal({ groups, onClose, onCreated, initialText }: Props) {
    const [text, setText] = useState(initialText ?? '');
    const [parentId, setParentId] = useState('');
    const [saving,        setSaving]        = useState(false);
    const [result,        setResult]        = useState<{ created: number; duplicates: number; errors: number } | null>(null);
    const [importFailed,  setImportFailed]  = useState(false);
    const trapRef = useFocusTrap(true);

    useEffect(() => {
        const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', h);
        return () => window.removeEventListener('keydown', h);
    }, [onClose]);

    useEffect(() => {
        if (initialText) setText(initialText);
    }, [initialText]);

    const preview: PreviewRow[] = useMemo(() => {
        return text
            .split('\n')
            .map(line => line.trim())
            .filter(Boolean)
            .slice(0, 100)
            .map(raw => {
                const host = raw.toLowerCase()
                    .replace(/^https?:\/\//, '')
                    .replace(/\/$/, '');
                const type  = detectType(raw);
                return { raw, host, type, valid: !!type };
            });
    }, [text]);

    const validCount = preview.filter(r => r.valid).length;

    const handleImport = async () => {
        if (!validCount || saving) return;
        setSaving(true);
        try {
            const hosts = preview.filter(r => r.valid).map(r => r.raw);
            const res = await ptkClient.post('/api/v1/targets/bulk', {
                hosts,
                parent_id: parentId || null,
            });
            const data = res.data as {
                created: ApiTarget[];
                duplicates: string[];
                errors: string[];
                summary: { created: number; duplicates: number; errors: number };
            };
            setResult({
                created:    data.summary.created,
                duplicates: data.summary.duplicates,
                errors:     data.summary.errors,
            });
            if (data.created.length > 0) onCreated(data.created);
        } catch {
            setImportFailed(true);
            setResult({ created: 0, duplicates: 0, errors: validCount });
        } finally {
            setSaving(false);
        }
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

    return (
        <div
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
            style={{ position: 'fixed', inset: 0, zIndex: 1000, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(2px)' }}>
            <div
                ref={trapRef as React.Ref<HTMLDivElement>}
                role="dialog"
                aria-modal="true"
                aria-labelledby="bulk-import-title"
                style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', width: '100%', maxWidth: 520, maxHeight: '85vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 48px rgba(0,0,0,0.4)' }}>

                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', flexShrink: 0 }}>
                    <span id="bulk-import-title" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>Bulk Import</span>
                    <button onClick={onClose} aria-label="Close bulk import" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-faint)', fontSize: 16 }}>×</button>
                </div>

                {/* Body */}
                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: 1 }}>

                    {result ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center', padding: '24px 0' }}>
                            {importFailed ? (
                                <span style={{ fontSize: 24, color: 'var(--sev-high-text)' }}>✗</span>
                            ) : (
                                <span style={{ fontSize: 24, color: 'var(--status-success)' }}>✓</span>
                            )}
                            <div style={{ fontSize: 14, fontWeight: 600, color: importFailed ? 'var(--sev-high-text)' : 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                                {importFailed ? 'Import failed' : 'Import complete'}
                            </div>
                            {importFailed && (
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', textAlign: 'center' }}>
                                    Could not reach the server. Check your connection and try again.
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: 16 }}>
                                {[
                                    { label: 'Added',      val: result.created,    color: 'var(--accent-primary)' },
                                    { label: 'Duplicates', val: result.duplicates, color: 'var(--text-muted)'     },
                                    { label: 'Errors',     val: result.errors,     color: 'var(--sev-high-text)'  },
                                ].map(s => (
                                    <div key={s.label} style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontFamily: 'var(--font-sans)' }}>{s.val}</div>
                                        <div style={{ fontSize: 10, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>{s.label}</div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={onClose} style={{ marginTop: 8, padding: '8px 24px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                                Done
                            </button>
                        </div>
                    ) : (
                        <>
                            <div>
                                <label htmlFor="bulk-import-text" style={lbl}>Paste targets — one per line</label>
                                <textarea
                                    id="bulk-import-text"
                                    autoFocus
                                    placeholder={'example.com\napi.example.com\nhttps://app.test.com/login'}
                                    value={text}
                                    onChange={e => setText(e.target.value)}
                                    rows={6}
                                    style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                                    onFocus={e => (e.target.style.borderColor = 'var(--accent-primary)')}
                                    onBlur={e  => (e.target.style.borderColor = 'var(--border-default)')}
                                />
                                <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 4, fontFamily: 'var(--font-sans)' }}>
                                    Max 100 targets per import
                                </div>
                            </div>

                            {preview.length > 0 && (
                                <div>
                                    <label style={lbl}>Preview — {validCount} valid</label>
                                    <div style={{ border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', maxHeight: 200, overflowY: 'auto' }}>
                                        {preview.map((row, i) => (
                                            <div key={i} style={{
                                                display: 'flex', alignItems: 'center', gap: 8,
                                                padding: '6px 12px',
                                                borderBottom: i < preview.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                                backgroundColor: row.valid ? 'transparent' : 'var(--sev-high-bg)',
                                            }}>
                                                <span style={{ fontSize: 10, color: row.valid ? 'var(--accent-primary)' : 'var(--sev-high-text)', flexShrink: 0, fontFamily: 'var(--font-sans)' }}>
                                                    {row.valid ? '✓' : '✕'}
                                                </span>
                                                <span style={{ flex: 1, fontSize: 11, color: row.valid ? 'var(--text-primary)' : 'var(--sev-high-text)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {row.host}
                                                </span>
                                                {row.type && <TypeBadge type={row.type} />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {groups.length > 0 && (
                                <div>
                                    <label htmlFor="bulk-import-group" style={lbl}>Add to group <span style={{ color: 'var(--text-faint)' }}>(optional)</span></label>
                                    <select
                                        id="bulk-import-group"
                                        value={parentId}
                                        onChange={e => setParentId(e.target.value)}
                                        style={{ ...inputStyle, cursor: 'pointer' }}
                                        onFocus={e => (e.target.style.borderColor = 'var(--accent-primary)')}
                                        onBlur={e  => (e.target.style.borderColor = 'var(--border-default)')}>
                                        <option value="">— Standalone —</option>
                                        {groups.map(g => (
                                            <option key={g.id} value={g.id}>
                                                {g.host}{g.name ? ` (${g.name})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                {!result && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, padding: '14px 20px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', flexShrink: 0 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>
                            {preview.length > 0 ? `${preview.length} line${preview.length !== 1 ? 's' : ''} detected` : 'Paste hosts above'}
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button onClick={onClose} style={{ padding: '8px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                                Cancel
                            </button>
                            <button
                                onClick={handleImport}
                                disabled={!validCount || saving}
                                style={{
                                    padding: '8px 20px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)',
                                    cursor: (!validCount || saving) ? 'not-allowed' : 'pointer',
                                    color:           (!validCount || saving) ? 'var(--text-faint)'    : 'var(--text-inverse)',
                                    backgroundColor: (!validCount || saving) ? 'var(--bg-elevated)'   : 'var(--accent-primary)',
                                    border: `1px solid ${(!validCount || saving) ? 'var(--border-default)' : 'var(--accent-primary)'}`,
                                    transition: 'all 0.15s', fontFamily: 'var(--font-sans)',
                                }}>
                                {saving ? 'Importing…' : `Import ${validCount} Target${validCount !== 1 ? 's' : ''}`}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
