'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, WarningCircle as AlertTriangle, Info, X, Copy, Check } from '@phosphor-icons/react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
    id: string;
    type: ToastType;
    title: string;
    message?: string;
    requestId?: string;
}

interface ToastContextValue {
    toast: (type: ToastType, title: string, message?: string, requestId?: string) => void;
    success: (title: string, message?: string) => void;
    error:   (title: string, message?: string, requestId?: string) => void;
    warning: (title: string, message?: string) => void;
    info:    (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const ICONS: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle  size={16} weight="fill" />,
    error:   <XCircle      size={16} weight="fill" />,
    warning: <AlertTriangle size={16} weight="fill" />,
    info:    <Info          size={16} weight="fill" />,
};

// Token-driven per-type tones — follows the same success/warning/error/info
// palette used by ErrorRetryBanner, FormAlert, and the notification center.
const TONES: Record<ToastType, { border: string; icon: string; bg: string }> = {
    success: { border: 'var(--success-border, var(--status-success))', icon: 'var(--success-text, var(--status-success))', bg: 'var(--success-dim, var(--status-success-bg))' },
    error:   { border: 'var(--danger-border, var(--status-error))',    icon: 'var(--danger-text, var(--status-error))',    bg: 'var(--danger-dim, var(--status-error-bg))' },
    warning: { border: 'var(--warning-border, var(--status-warning))', icon: 'var(--warning-text, var(--status-warning))', bg: 'var(--warning-dim, var(--status-warning-bg))' },
    info:    { border: 'var(--accent-border)',                        icon: 'var(--accent-primary-text)',                 bg: 'var(--accent-subtle)' },
};

const AUTO_DISMISS_MS = 4500;
const ERROR_DISMISS_MS = 7000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);
    const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

    const dismiss = useCallback((id: string) => {
        clearTimeout(timers.current[id]);
        delete timers.current[id];
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const toast = useCallback((type: ToastType, title: string, message?: string, requestId?: string) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts(prev => [...prev.slice(-4), { id, type, title, message, requestId }]);
        const delay = type === 'error' ? ERROR_DISMISS_MS : AUTO_DISMISS_MS;
        timers.current[id] = setTimeout(() => dismiss(id), delay);
    }, [dismiss]);

    const success = useCallback((t: string, m?: string) => toast('success', t, m), [toast]);
    const error   = useCallback((t: string, m?: string, reqId?: string) => toast('error', t, m, reqId), [toast]);
    const warning = useCallback((t: string, m?: string) => toast('warning', t, m), [toast]);
    const info    = useCallback((t: string, m?: string) => toast('info',    t, m), [toast]);

    // Hovering a toast feels unpolished if it vanishes mid-read — pause the
    // auto-dismiss timer (and its progress bar) while the pointer is over it.
    const pause = useCallback((id: string) => {
        clearTimeout(timers.current[id]);
    }, []);
    const resume = useCallback((id: string) => {
        setToasts(prev => {
            const t = prev.find(x => x.id === id);
            const delay = t?.type === 'error' ? ERROR_DISMISS_MS : AUTO_DISMISS_MS;
            timers.current[id] = setTimeout(() => dismiss(id), delay);
            return prev;
        });
    }, [dismiss]);

    return (
        <ToastContext.Provider value={{ toast, success, error, warning, info }}>
            {children}
            <ToastContainer toasts={toasts} onDismiss={dismiss} onPause={pause} onResume={resume} />
        </ToastContext.Provider>
    );
}

const noop = () => {};
const fallbackToastValue: ToastContextValue = {
    toast:   noop,
    success: noop,
    error:   noop,
    warning: noop,
    info:    noop,
};

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        return fallbackToastValue;
    }
    return ctx;
}

function ToastRequestId({ requestId }: { requestId: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (typeof navigator === 'undefined' || !navigator.clipboard) return;
        navigator.clipboard.writeText(requestId).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }).catch(() => {});
    };

    return (
        <button
            type="button"
            onClick={handleCopy}
            title="Click to copy full request ID"
            style={{
                marginTop: 6,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10,
                fontFamily: 'var(--font-mono, monospace)',
                color: 'var(--text-muted)',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm, 4px)',
                padding: '2px 6px',
                cursor: 'pointer',
                lineHeight: 1.6,
            }}
        >
            {copied ? <Check size={10} weight="bold" /> : <Copy size={10} />}
            <span>{copied ? 'Copied' : `ID: ${requestId.slice(0, 8)}…`}</span>
        </button>
    );
}

function ToastCard({
    toast: t,
    onDismiss,
    onPause,
    onResume,
}: {
    toast: Toast;
    onDismiss: (id: string) => void;
    onPause: (id: string) => void;
    onResume: (id: string) => void;
}) {
    const c = TONES[t.type];
    const [paused, setPaused] = useState(false);
    // Resuming restarts the JS dismiss timer at full duration (simpler and
    // just as premium as tracking remaining time) — bump this to remount
    // the progress bar so its animation restarts in lockstep.
    const [cycle, setCycle] = useState(0);

    return (
        <div
            role="status"
            onMouseEnter={() => { setPaused(true); onPause(t.id); }}
            onMouseLeave={() => { setPaused(false); setCycle(n => n + 1); onResume(t.id); }}
            style={{
                pointerEvents: 'all',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 11,
                minWidth: 300,
                maxWidth: 400,
                padding: '13px 14px',
                paddingLeft: 16,
                paddingBottom: 15,
                borderRadius: 'var(--radius-xl, 16px)',
                border: '1px solid var(--border-default)',
                borderLeft: `3px solid ${c.border}`,
                backgroundColor: 'var(--bg-card)',
                boxShadow: 'var(--shadow-xl, 0 16px 48px rgba(0,0,0,0.3))',
                animation: 'ptk-toast-rise 0.32s var(--ease-emphasized, cubic-bezier(0.16, 1, 0.3, 1))',
            }}
        >
            <span
                style={{
                    flexShrink: 0,
                    marginTop: 1,
                    width: 24,
                    height: 24,
                    borderRadius: 'var(--radius-md, 8px)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: c.icon,
                    backgroundColor: c.bg,
                }}
            >
                {ICONS[t.type]}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-sans)',
                    lineHeight: 1.4,
                }}>
                    {t.title}
                </div>
                {t.message && (
                    <div style={{
                        fontSize: 12,
                        color: 'var(--text-secondary, var(--text-muted))',
                        fontFamily: 'var(--font-sans)',
                        marginTop: 2,
                        lineHeight: 1.45,
                    }}>
                        {t.message}
                    </div>
                )}
                {t.requestId && <ToastRequestId requestId={t.requestId} />}
            </div>
            <button
                type="button"
                onClick={() => onDismiss(t.id)}
                aria-label="Dismiss notification"
                style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    padding: 3,
                    borderRadius: 'var(--radius-sm, 4px)',
                    flexShrink: 0,
                    lineHeight: 1,
                }}
            >
                <X size={13} />
            </button>

            {/* Auto-dismiss progress — a quiet, premium affordance rather than a countdown number */}
            <span
                key={cycle}
                aria-hidden="true"
                style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 2,
                    backgroundColor: c.border,
                    opacity: 0.55,
                    transformOrigin: 'left',
                    animation: `ptk-toast-progress ${AUTO_DISMISS_MS}ms linear forwards`,
                    animationPlayState: paused ? 'paused' : 'running',
                }}
            />
        </div>
    );
}

function ToastContainer({
    toasts,
    onDismiss,
    onPause,
    onResume,
}: {
    toasts: Toast[];
    onDismiss: (id: string) => void;
    onPause: (id: string) => void;
    onResume: (id: string) => void;
}) {
    if (toasts.length === 0) return null;

    return (
        <div style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            pointerEvents: 'none',
        }}>
            {toasts.map(t => (
                <ToastCard key={t.id} toast={t} onDismiss={onDismiss} onPause={onPause} onResume={onResume} />
            ))}
            <style>{`
                @keyframes ptk-toast-rise {
                    from { opacity: 0; transform: translateY(12px) scale(0.96); }
                    to   { opacity: 1; transform: translateY(0)     scale(1); }
                }
                @keyframes ptk-toast-progress {
                    from { transform: scaleX(1); }
                    to   { transform: scaleX(0); }
                }
            `}</style>
        </div>
    );
}