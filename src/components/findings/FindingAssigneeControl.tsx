'use client';
// src/components/findings/FindingAssigneeControl.tsx
// Reusable assignment control: shows current assignee + opens member picker.
// Used in FindingDrawerHeader (drawer) and FindingDetailRight (full page).

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { UserCircle2, ChevronDown, X, Loader2 } from 'lucide-react';
import type { Finding } from '@/lib/types/index';
import { findingsAPI } from '@/features/findings/services/findings.service';
import { orgService } from '@/features/orgs/services/org.service';
import type { OrgMember } from '@/features/orgs/services/org.service';
import { orgStore } from '@/lib/store/orgStore';

interface Props {
    finding:       Finding;
    onUpdated:     (updated: Finding) => void;
    disabled?:     boolean;
}

export default function FindingAssigneeControl({ finding, onUpdated, disabled = false }: Props) {
    const [open,       setOpen]       = useState(false);
    const [members,    setMembers]    = useState<OrgMember[]>([]);
    const [loadingM,   setLoadingM]   = useState(false);
    const [assigning,  setAssigning]  = useState(false);
    const [error,      setError]      = useState<string | null>(null);
    const dropRef = useRef<HTMLDivElement>(null);

    const assignee = finding.assigned_to ?? null;

    // Load members when picker opens
    useEffect(() => {
        if (!open) return;
        const orgId = orgStore.getOrgId();
        if (!orgId) return;
        setLoadingM(true);
        setError(null);
        orgService.listMembers(orgId)
            .then(all => setMembers(all.filter(m => m.is_active)))
            .catch(() => setError('Could not load members'))
            .finally(() => setLoadingM(false));
    }, [open]);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => {
            if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    const doAssign = useCallback(async (userId: string | null) => {
        setAssigning(true);
        setError(null);
        try {
            const updated = await findingsAPI.assignFinding(finding.id, { assigned_to_id: userId });
            onUpdated(updated);
        } catch {
            setError('Assignment failed');
        } finally {
            setAssigning(false);
            setOpen(false);
        }
    }, [finding.id, onUpdated]);

    const initials = (name: string | null, email: string) => {
        if (name) {
            const parts = name.trim().split(' ');
            return parts.length >= 2
                ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
                : name.slice(0, 2).toUpperCase();
        }
        return email.slice(0, 2).toUpperCase();
    };

    const displayName = (name: string | null, email: string) => name || email;

    return (
        <div ref={dropRef} style={{ position: 'relative', display: 'inline-block' }}>
            {/* Trigger */}
            <button
                disabled={disabled || assigning}
                onClick={() => setOpen(v => !v)}
                title={assignee ? `Assigned to ${assignee.name || assignee.email}` : 'Assign this finding'}
                style={{
                    display:     'inline-flex',
                    alignItems:  'center',
                    gap:         5,
                    height:      24,
                    padding:     '0 8px 0 6px',
                    borderRadius: 'var(--radius-sm)',
                    border:      assignee
                        ? '1px solid var(--accent-border)'
                        : '1px dashed var(--border-default)',
                    background:  assignee ? 'var(--accent-subtle)' : 'transparent',
                    color:       assignee ? 'var(--accent-primary-text)' : 'var(--text-muted)',
                    fontSize:    11,
                    fontWeight:  assignee ? 600 : 400,
                    cursor:      disabled ? 'default' : 'pointer',
                    transition:  'all 0.15s',
                    fontFamily:  'var(--font-sans)',
                    whiteSpace:  'nowrap',
                    maxWidth:    180,
                    overflow:    'hidden',
                    textOverflow: 'ellipsis',
                }}
            >
                {assigning ? (
                    <Loader2 size={11} style={{ animation: 'ptk-spin 0.75s linear infinite' }} />
                ) : assignee ? (
                    <span style={{
                        width: 16, height: 16, borderRadius: '50%',
                        background: 'var(--accent-primary)', color: 'white',
                        fontSize: 8, fontWeight: 700, display: 'inline-flex',
                        alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                        {initials(assignee.name, assignee.email)}
                    </span>
                ) : (
                    <UserCircle2 size={12} />
                )}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {assignee ? (assignee.name || assignee.email) : 'Unassigned'}
                </span>
                {!disabled && <ChevronDown size={10} style={{ flexShrink: 0, opacity: 0.6 }} />}
            </button>

            {/* Dropdown */}
            {open && (
                <div style={{
                    position:    'absolute',
                    top:         '100%',
                    left:        0,
                    zIndex:      200,
                    marginTop:   4,
                    minWidth:    220,
                    background:  'var(--bg-card)',
                    border:      '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    boxShadow:   '0 8px 24px rgba(0,0,0,0.18)',
                    overflow:    'hidden',
                }}>
                    {/* Header */}
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Assign to</span>
                        <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: 2 }}>
                            <X size={12} />
                        </button>
                    </div>

                    {error && (
                        <div style={{ padding: '8px 12px', fontSize: 11, color: 'var(--status-error)' }}>{error}</div>
                    )}

                    {/* Unassign row */}
                    {assignee && (
                        <button
                            onClick={() => doAssign(null)}
                            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', textAlign: 'left' }}
                        >
                            <UserCircle2 size={13} style={{ flexShrink: 0 }} />
                            <span>Unassign</span>
                        </button>
                    )}

                    {/* Separator */}
                    {assignee && <div style={{ borderTop: '1px solid var(--border-subtle)' }} />}

                    {/* Member list */}
                    <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                        {loadingM ? (
                            <div style={{ padding: '14px 12px', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 12 }}>
                                <Loader2 size={13} style={{ animation: 'ptk-spin 0.75s linear infinite' }} />
                                Loading members…
                            </div>
                        ) : members.length === 0 && !error ? (
                            <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-muted)' }}>No members found</div>
                        ) : (
                            members.map(m => {
                                const isCurrent = assignee?.id === m.user_id;
                                return (
                                    <button
                                        key={m.user_id}
                                        onClick={() => { if (!isCurrent) doAssign(m.user_id); else setOpen(false); }}
                                        style={{
                                            width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                                            padding: '8px 12px', background: isCurrent ? 'var(--accent-subtle)' : 'transparent',
                                            border: 'none', cursor: isCurrent ? 'default' : 'pointer',
                                            fontSize: 12, color: isCurrent ? 'var(--accent-primary-text)' : 'var(--text-primary)',
                                            fontFamily: 'var(--font-sans)', textAlign: 'left',
                                        }}
                                    >
                                        <span style={{
                                            width: 22, height: 22, borderRadius: '50%',
                                            background: isCurrent ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                            color: isCurrent ? 'white' : 'var(--text-muted)',
                                            fontSize: 9, fontWeight: 700, display: 'inline-flex',
                                            alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                            border: '1px solid var(--border-default)',
                                        }}>
                                            {initials(m.user_name, m.user_email)}
                                        </span>
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ fontWeight: isCurrent ? 600 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {displayName(m.user_name, m.user_email)}
                                            </div>
                                            {m.user_name && (
                                                <div style={{ fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                    {m.user_email}
                                                </div>
                                            )}
                                        </div>
                                        <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'capitalize', flexShrink: 0 }}>
                                            {m.role}
                                        </span>
                                        {isCurrent && <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--accent-primary-text)', flexShrink: 0 }}>✓</span>}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
