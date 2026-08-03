'use client';
// src/components/ui/GlobalModals.tsx
//
// App-wide modals that live at the layout level:
//   1. SessionExpiredModal  — fires on SESSION_CLEARED_EVENT from client.ts
//   2. UnsavedChangesModal  — warn before leaving new scan form
//   3. GlobalModals         — drop this in DashboardLayout, handles session expiry
//
// ConfirmDialog lives separately at src/components/ui/ConfirmDialog.tsx
// Import it directly wherever you need a delete/cancel confirmation.

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, UserX } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { SESSION_CLEARED_EVENT } from '@/lib/api/client';

// ─── Backdrop ─────────────────────────────────────────────────────────────────

function Backdrop({ onClick, zIndex = 1000 }: { onClick?: () => void; zIndex?: number }) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => { setMounted(true); }, []);
    if (!mounted) return null;
    return createPortal(
        <div
            onClick={onClick}
            style={{
                position:        'fixed',
                inset:           0,
                zIndex,
                backgroundColor: 'var(--bg-overlay)',
                backdropFilter:  'blur(3px)',
                animation:       'fadeIn 0.15s ease',
            }}
        />,
        document.body
    );
}

// ─── Modal shell ──────────────────────────────────────────────────────────────

function ModalShell({
    children,
    zIndex = 1001,
    maxWidth = 460,
}: {
    children:  React.ReactNode;
    zIndex?:   number;
    maxWidth?: number;
}) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => { setMounted(true); }, []);
    if (!mounted) return null;
    return createPortal(
        <div
            style={{
                position:        'fixed',
                inset:           0,
                zIndex,
                display:         'flex',
                alignItems:      'center',
                justifyContent:  'center',
                padding:         24,
                pointerEvents:   'none',
            }}
        >
            <div
                style={{
                    width:           '100%',
                    maxWidth,
                    backgroundColor: 'var(--bg-card)',
                    border:          '1px solid var(--border-default)',
                    borderRadius:    'var(--radius-lg)',
                    pointerEvents:   'all',
                    animation:       'slideUp 0.18s ease',
                    boxShadow:       'var(--shadow-modal)',
                    fontFamily:      'var(--font-sans)',
                    overflow:        'hidden',
                }}
            >
                {children}
            </div>
        </div>,
        document.body
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. SESSION EXPIRED MODAL
// Listens for SESSION_CLEARED_EVENT and shows a blocking modal.
// User must click "Log back in" — no dismiss, no close on backdrop click.
// ─────────────────────────────────────────────────────────────────────────────

export function SessionExpiredModal() {
    const [show, setShow] = useState(false);
    const [countdown, setCountdown] = useState(30);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Only fires when ptkClient gets a 401 mid-session (user is on a dashboard page).
    // Middleware-redirect expiry (?expired=true on /login) is handled by the login
    // page's own Alert banner — no modal needed there.
    useEffect(() => {
        const handler = () => setShow(true);
        window.addEventListener(SESSION_CLEARED_EVENT, handler);
        window.addEventListener('session-expired', handler);
        return () => {
            window.removeEventListener(SESSION_CLEARED_EVENT, handler);
            window.removeEventListener('session-expired', handler);
        };
    }, []);

    // Countdown — hard-navigate to /login after 30s
    useEffect(() => {
        if (!show) return;
        setCountdown(30);
        timerRef.current = setInterval(() => {
            setCountdown(c => {
                if (c <= 1) { clearInterval(timerRef.current!); return 0; }
                return c - 1;
            });
        }, 1000);
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [show]);

    useEffect(() => {
        if (show && countdown === 0) window.location.href = '/login';
    }, [show, countdown]);

    const handleLogin = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        window.location.href = '/login';
    };

    if (!show) return null;

    return (
        <>
            <Backdrop zIndex={2000} />
            <ModalShell zIndex={2001} maxWidth={420}>
                {/* Header */}
                <div style={{
                    padding:      '20px 24px 16px',
                    borderBottom: '1px solid var(--border-default)',
                    display:      'flex',
                    alignItems:   'center',
                    gap:          12,
                }}>
                    <div style={{
                        width:           36,
                        height:          36,
                        borderRadius:    'var(--radius-sm)',
                        backgroundColor: 'var(--sev-medium-bg)',
                        border:          '1px solid var(--sev-medium-border)',
                        display:         'flex',
                        alignItems:      'center',
                        justifyContent:  'center',
                        flexShrink:      0,
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--sev-medium-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                    </div>
                    <div>
                        <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 2 }}>
                            Session Expired
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            Your session has timed out for security
                        </p>
                    </div>
                </div>

                {/* Body */}
                <div style={{ padding: '20px 24px' }}>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 20 }}>
                        You've been automatically signed out. Your work is saved — log back in to continue where you left off.
                    </p>

                    {/* Auto-redirect countdown */}
                    <div style={{
                        display:         'flex',
                        alignItems:      'center',
                        gap:             8,
                        padding:         '10px 14px',
                        backgroundColor: 'var(--bg-elevated)',
                        border:          '1px solid var(--border-default)',
                        borderRadius:    'var(--radius-sm)',
                        marginBottom:    20,
                    }}>
                        <div style={{
                            width:           28,
                            height:          28,
                            borderRadius:    '50%',
                            border:          '2px solid var(--accent-primary)',
                            display:         'flex',
                            alignItems:      'center',
                            justifyContent:  'center',
                            fontSize:        12,
                            fontWeight:      700,
                            color:           'var(--accent-primary)',
                            flexShrink:      0,
                        }}>
                            {countdown}
                        </div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            Redirecting to login automatically in {countdown}s
                        </p>
                    </div>

                    <button
                        onClick={handleLogin}
                        style={{
                            width:           '100%',
                            padding:         '11px',
                            fontSize:        12,
                            fontWeight:      700,
                            borderRadius:    'var(--radius-sm)',
                            cursor:          'pointer',
                            color:           'var(--text-inverse)',
                            backgroundColor: 'var(--accent-primary)',
                            border:          '1px solid var(--accent-primary)',
                            transition:      'opacity 0.15s',
                            fontFamily:      'var(--font-sans)',
                        }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
                        Log Back In
                    </button>
                </div>
            </ModalShell>
        </>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. CONFIRM DIALOG
// Reusable for delete, cancel, and any destructive action.
// ─────────────────────────────────────────────────────────────────────────────

export interface ConfirmDialogProps {
    open:          boolean;
    title:         string;
    message:       string;
    detail?:       string;
    confirmLabel?: string;
    cancelLabel?:  string;
    variant?:      'danger' | 'warning' | 'info';
    loading?:      boolean;
    onConfirm:     () => void;
    onCancel:      () => void;
}

export function ConfirmDialog({
    open, title, message, detail,
    confirmLabel = 'Confirm',
    cancelLabel  = 'Cancel',
    variant      = 'danger',
    loading      = false,
    onConfirm, onCancel,
}: ConfirmDialogProps) {
    useEffect(() => {
        if (!open) return;
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [open, onCancel]);

    if (!open) return null;

    const VARIANT_CFG = {
        danger:  { color: 'var(--sev-high-text)',    bg: 'var(--sev-high-bg)',          border: 'var(--sev-high-border)',    btnBg: 'var(--sev-high-text)',    btnColor: 'var(--text-inverse)' },
        warning: { color: 'var(--sev-medium-text)',  bg: 'var(--sev-medium-bg)',        border: 'var(--sev-medium-border)',  btnBg: 'var(--sev-medium-bg)',    btnColor: 'var(--sev-medium-text)' },
        info:    { color: 'var(--accent-primary)',   bg: 'var(--accent-primary-muted)', border: 'var(--accent-primary)',     btnBg: 'var(--accent-primary)',   btnColor: 'var(--text-inverse)' },
    };
    const cfg = VARIANT_CFG[variant];

    return (
        <>
            <Backdrop onClick={onCancel} zIndex={1100} />
            <ModalShell zIndex={1101} maxWidth={440}>
                {/* Header */}
                <div style={{
                    padding:      '18px 20px 14px',
                    borderBottom: '1px solid var(--border-default)',
                    display:      'flex',
                    alignItems:   'center',
                    gap:          12,
                }}>
                    <div style={{
                        width:           32,
                        height:          32,
                        borderRadius:    'var(--radius-sm)',
                        backgroundColor: cfg.bg,
                        border:          `1px solid ${cfg.border}`,
                        display:         'flex',
                        alignItems:      'center',
                        justifyContent:  'center',
                        color:           cfg.color,
                        flexShrink:      0,
                    }}>
                        {variant === 'danger' ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                            </svg>
                        ) : variant === 'warning' ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                            </svg>
                        ) : (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
                            </svg>
                        )}
                    </div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                        {title}
                    </p>
                </div>

                {/* Body */}
                <div style={{ padding: '16px 20px 20px' }}>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: detail ? 8 : 20 }}>
                        {message}
                    </p>
                    {detail && (
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 20 }}>
                            {detail}
                        </p>
                    )}

                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button
                            onClick={onCancel}
                            disabled={loading}
                            style={{
                                padding:         '8px 18px',
                                fontSize:        11,
                                fontWeight:      600,
                                borderRadius:    'var(--radius-sm)',
                                cursor:          loading ? 'not-allowed' : 'pointer',
                                color:           'var(--text-muted)',
                                backgroundColor: 'var(--bg-elevated)',
                                border:          '1px solid var(--border-default)',
                                opacity:         loading ? 0.5 : 1,
                                transition:      'all 0.12s',
                                fontFamily:      'var(--font-sans)',
                            }}
                            onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; }}
                            onMouseLeave={e => { if (!loading) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                            {cancelLabel}
                        </button>
                        <button
                            onClick={onConfirm}
                            disabled={loading}
                            style={{
                                display:         'flex',
                                alignItems:      'center',
                                gap:             6,
                                padding:         '8px 18px',
                                fontSize:        11,
                                fontWeight:      700,
                                borderRadius:    'var(--radius-sm)',
                                cursor:          loading ? 'not-allowed' : 'pointer',
                                color:           cfg.btnColor,
                                backgroundColor: cfg.btnBg,
                                border:          `1px solid ${cfg.btnBg}`,
                                opacity:         loading ? 0.6 : 1,
                                transition:      'opacity 0.12s',
                                fontFamily:      'var(--font-sans)',
                            }}
                            onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                            onMouseLeave={e => { if (!loading) (e.currentTarget as HTMLElement).style.opacity = '1'; }}>
                            {loading && (
                                <span style={{ width: 11, height: 11, borderRadius: '50%', border: '1.5px solid currentColor', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
                            )}
                            {loading ? 'Please wait…' : confirmLabel}
                        </button>
                    </div>
                </div>
            </ModalShell>
        </>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. UNSAVED CHANGES MODAL
// Use inside NewScanForm — call onBlock when user tries to navigate away.
// ─────────────────────────────────────────────────────────────────────────────

export interface UnsavedChangesModalProps {
    open:      boolean;
    onLeave:   () => void;
    onStay:    () => void;
}

export function UnsavedChangesModal({ open, onLeave, onStay }: UnsavedChangesModalProps) {
    useEffect(() => {
        if (!open) return;
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onStay(); };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [open, onStay]);

    if (!open) return null;

    return (
        <>
            <Backdrop onClick={onStay} zIndex={1200} />
            <ModalShell zIndex={1201} maxWidth={420}>
                <div style={{
                    padding:      '18px 20px 14px',
                    borderBottom: '1px solid var(--border-default)',
                    display:      'flex',
                    alignItems:   'center',
                    gap:          12,
                }}>
                    <div style={{
                        width:           32, height: 32,
                        borderRadius:    'var(--radius-sm)',
                        backgroundColor: 'var(--sev-medium-bg)',
                        border:          '1px solid var(--sev-medium-border)',
                        display:         'flex', alignItems: 'center', justifyContent: 'center',
                        color:           'var(--sev-medium-text)', flexShrink: 0,
                    }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                        </svg>
                    </div>
                    <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                        Leave without saving?
                    </p>
                </div>

                <div style={{ padding: '16px 20px 20px' }}>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 8 }}>
                        Your scan configuration will be lost if you leave this page.
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 20 }}>
                        Target, selected tools, and options will not be saved.
                    </p>

                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button
                            onClick={onStay}
                            style={{
                                padding: '8px 18px', fontSize: 11, fontWeight: 700,
                                borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                color: 'var(--accent-primary)',
                                backgroundColor: 'var(--accent-primary-muted)',
                                border: '1px solid var(--accent-primary)',
                                transition: 'all 0.12s',
                                fontFamily: 'var(--font-sans)',
                            }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}>
                            Stay on page
                        </button>
                        <button
                            onClick={onLeave}
                            style={{
                                padding: '8px 18px', fontSize: 11, fontWeight: 600,
                                borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                color: 'var(--text-muted)',
                                backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)',
                                transition: 'all 0.12s',
                                fontFamily: 'var(--font-sans)',
                            }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--sev-high-text)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--sev-high-border)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                            Leave anyway
                        </button>
                    </div>
                </div>
            </ModalShell>
        </>
    );
}


// ─────────────────────────────────────────────────────────────────────────────
// 5. LOGOUT CONFIRM MODAL
// Triggered from TopNav "Sign out" — asks for confirmation before logging out.
// ─────────────────────────────────────────────────────────────────────────────

export interface LogoutConfirmModalProps {
    open:     boolean;
    onCancel: () => void;
    onLogout: () => Promise<void> | void;
}

export function LogoutConfirmModal({ open, onCancel, onLogout }: LogoutConfirmModalProps) {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!open) return;
        const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, [open, onCancel]);

    useEffect(() => {
        if (!open) setLoading(false);
    }, [open]);

    const handleLogout = async () => {
        setLoading(true);
        try { await onLogout(); } finally { setLoading(false); }
    };

    if (!open) return null;

    return (
        <>
            <Backdrop onClick={onCancel} zIndex={1400} />
            <ModalShell zIndex={1401} maxWidth={360}>
                {/* Body */}
                <div style={{
                    padding:        '28px 24px 24px',
                    display:        'flex',
                    flexDirection:  'column',
                    alignItems:     'center',
                    gap:            12,
                    textAlign:      'center',
                    fontFamily:     'var(--font-sans)',
                }}>
                    <div style={{
                        width:           44,
                        height:          44,
                        borderRadius:    'var(--radius-md)',
                        backgroundColor: 'var(--bg-elevated)',
                        border:          '1px solid var(--border-default)',
                        display:         'flex',
                        alignItems:      'center',
                        justifyContent:  'center',
                        color:           'var(--text-muted)',
                        marginBottom:    4,
                    }}>
                        <LogOut size={20} />
                    </div>

                    <p style={{
                        fontSize:      15,
                        fontWeight:    600,
                        color:         'var(--text-primary)',
                        margin:        0,
                        letterSpacing: '-0.02em',
                    }}>
                        Sign out?
                    </p>

                    <p style={{
                        fontSize:   13,
                        color:      'var(--text-muted)',
                        lineHeight: 1.55,
                        margin:     0,
                        maxWidth:   260,
                    }}>
                        You'll need to verify your email again to sign back in.
                    </p>
                </div>

                {/* Footer */}
                <div style={{
                    display:         'flex',
                    gap:             8,
                    padding:         '0 24px 20px',
                    justifyContent:  'center',
                }}>
                    <button
                        onClick={onCancel}
                        disabled={loading}
                        style={{
                            flex:            1,
                            height:          34,
                            fontSize:        13,
                            fontWeight:      500,
                            fontFamily:      'var(--font-sans)',
                            borderRadius:    'var(--radius-md)',
                            cursor:          loading ? 'not-allowed' : 'pointer',
                            color:           'var(--text-primary)',
                            backgroundColor: 'var(--bg-elevated)',
                            border:          '1px solid var(--border-strong)',
                            opacity:         loading ? 0.5 : 1,
                            transition:      'background 0.1s',
                        }}
                        onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.background = 'var(--bg-card)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleLogout}
                        disabled={loading}
                        style={{
                            flex:            1,
                            height:          34,
                            display:         'flex',
                            alignItems:      'center',
                            justifyContent:  'center',
                            gap:             6,
                            fontSize:        13,
                            fontWeight:      500,
                            fontFamily:      'var(--font-sans)',
                            borderRadius:    'var(--radius-md)',
                            cursor:          loading ? 'not-allowed' : 'pointer',
                            color:           'var(--text-inverse)',
                            backgroundColor: 'var(--status-error)',
                            border:          '1px solid var(--status-error)',
                            opacity:         loading ? 0.7 : 1,
                            transition:      'opacity 0.1s',
                        }}
                        onMouseEnter={e => { if (!loading) (e.currentTarget as HTMLElement).style.opacity = '0.85'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = loading ? '0.7' : '1'; }}
                    >
                        {loading && (
                            <span style={{
                                width: 12, height: 12, borderRadius: '50%',
                                border: '2px solid rgba(255,255,255,0.4)',
                                borderTopColor: '#fff',
                                animation: 'spin 0.7s linear infinite',
                                display: 'inline-block', flexShrink: 0,
                            }} />
                        )}
                        Sign out
                    </button>
                </div>
            </ModalShell>
        </>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. ORG ACCESS REVOKED MODAL
// Listens for 'org-access-revoked' CustomEvent (fired by use-notifications.ts
// when an org_member_removed SSE arrives). Shows a centered modal with a 15s
// countdown, then auto-switches to personal workspace.
// ─────────────────────────────────────────────────────────────────────────────

const REVOKED_COUNTDOWN = 15;

export function OrgAccessRevokedBanner() {
    const router = useRouter();
    const [info, setInfo] = useState<{ org_name: string } | null>(null);
    const [countdown, setCountdown] = useState(REVOKED_COUNTDOWN);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Listen for the custom event from use-notifications.ts
    useEffect(() => {
        const handler = (e: Event) => {
            const detail = (e as CustomEvent).detail as { org_id: string; org_name: string };
            setInfo({ org_name: detail?.org_name ?? 'the organization' });
            setCountdown(REVOKED_COUNTDOWN);
        };
        window.addEventListener('org-access-revoked', handler);
        return () => window.removeEventListener('org-access-revoked', handler);
    }, []);

    // Countdown tick — runs whenever modal becomes visible
    useEffect(() => {
        if (!info) return;
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = setInterval(() => {
            setCountdown(c => {
                if (c <= 1) { clearInterval(intervalRef.current!); return 0; }
                return c - 1;
            });
        }, 1000);
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [info]);

    // Auto-execute when countdown hits 0
    useEffect(() => {
        if (info && countdown === 0) handleDashboard();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [countdown, info]);

    const handleDashboard = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setInfo(null);
        router.replace('/dashboard');
        setTimeout(() => window.location.reload(), 100);
    };

    if (!info) return null;

    const progress = ((REVOKED_COUNTDOWN - countdown) / REVOKED_COUNTDOWN) * 100;

    return (
        <>
            <Backdrop zIndex={3000} />
            <ModalShell zIndex={3001} maxWidth={420}>
                {/* Header */}
                <div style={{
                    padding:         '20px 24px 16px',
                    borderBottom:    '1px solid var(--border-default)',
                    display:         'flex',
                    alignItems:      'center',
                    gap:             12,
                }}>
                    <div style={{
                        width:           40,
                        height:          40,
                        borderRadius:    'var(--radius-md)',
                        backgroundColor: 'rgba(249,115,22,0.12)',
                        border:          '1px solid rgba(249,115,22,0.3)',
                        display:         'flex',
                        alignItems:      'center',
                        justifyContent:  'center',
                        flexShrink:      0,
                    }}>
                        <UserX size={18} color="#f97316" strokeWidth={1.5} />
                    </div>
                    <div>
                        <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 2px' }}>
                            Removed from organization
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                            Your access has been revoked
                        </p>
                    </div>
                </div>

                {/* Body */}
                <div style={{ padding: '20px 24px' }}>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 16 }}>
                        You have been removed from{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>{info.org_name}</strong>.
                        You no longer have access to this organization's scans, findings, or targets.
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 20 }}>
                        You will be automatically switched to your personal workspace. Any data you
                        created under this organization is still accessible to its members.
                    </p>

                    {/* Countdown progress bar */}
                    <div style={{
                        padding:         '10px 14px',
                        backgroundColor: 'var(--bg-elevated)',
                        border:          '1px solid var(--border-default)',
                        borderRadius:    'var(--radius-sm)',
                        marginBottom:    20,
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                Switching to personal workspace in
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: '#f97316', fontVariantNumeric: 'tabular-nums' }}>
                                {countdown}s
                            </span>
                        </div>
                        <div style={{ height: 4, borderRadius: 99, backgroundColor: 'var(--border-default)', overflow: 'hidden' }}>
                            <div style={{
                                height:     '100%',
                                width:      `${progress}%`,
                                background: 'linear-gradient(90deg, #f97316, #ea580c)',
                                borderRadius: 99,
                                transition:  'width 1s linear',
                            }} />
                        </div>
                    </div>

                    <button
                        onClick={handleDashboard}
                        style={{
                            width:           '100%',
                            padding:         '11px',
                            fontSize:        13,
                            fontWeight:      700,
                            borderRadius:    'var(--radius-sm)',
                            cursor:          'pointer',
                            color:           '#fff',
                            backgroundColor: '#f97316',
                            border:          '1px solid #f97316',
                            transition:      'opacity 0.15s',
                            fontFamily:      'var(--font-sans)',
                        }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                    >
                        Go to dashboard now
                    </button>
                </div>
            </ModalShell>
        </>
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. GLOBAL MODALS WRAPPER
// Drop this inside DashboardLayout — handles session expiry and removal banner.
// ─────────────────────────────────────────────────────────────────────────────

export function GlobalModals() {
    return (
        <>
            <SessionExpiredModal />
            <OrgAccessRevokedBanner />
            <style>{`
                @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes spin    { to { transform: rotate(360deg); } }
                @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:0.4} }
            `}</style>
        </>
    );
}
