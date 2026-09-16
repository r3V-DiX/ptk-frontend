'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle, XCircle, WarningCircle as AlertTriangle, Info, X } from '@phosphor-icons/react';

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
    success: <CheckCircle  size={16} />,
    error:   <XCircle      size={16} />,
    warning: <AlertTriangle size={16} />,
    info:    <Info          size={16} />,
};

const COLORS: Record<ToastType, { border: string; icon: string; bg: string }> = {
    success: { border: '#22C55E', icon: '#22C55E', bg: 'rgba(34,197,94,0.08)' },
    error:   { border: '#DC2626', icon: '#DC2626', bg: 'rgba(220,38,38,0.08)' },
    warning: { border: '#F59E0B', icon: '#F59E0B', bg: 'rgba(245,158,11,0.08)' },
    info:    { border: '#3B82F6', icon: '#3B82F6', bg: 'rgba(59,130,246,0.08)' },
};

const AUTO_DISMISS_MS = 4500;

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
        timers.current[id] = setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    }, [dismiss]);

    const success = useCallback((t: string, m?: string) => toast('success', t, m), [toast]);
    const error   = useCallback((t: string, m?: string, reqId?: string) => toast('error', t, m, reqId), [toast]);
    const warning = useCallback((t: string, m?: string) => toast('warning', t, m), [toast]);
    const info    = useCallback((t: string, m?: string) => toast('info',    t, m), [toast]);

    return (
        <ToastContext.Provider value={{ toast, success, error, warning, info }}>
            {children}
            <ToastContainer toasts={toasts} onDismiss={dismiss} />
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

function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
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
            {toasts.map(t => {
                const c = COLORS[t.type];
                return (
                    <div
                        key={t.id}
                        style={{
                            pointerEvents: 'all',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 10,
                            minWidth: 280,
                            maxWidth: 380,
                            padding: '12px 14px',
                            borderRadius: 'var(--radius-md, 8px)',
                            border: `1px solid ${c.border}`,
                            backgroundColor: `var(--bg-card, #1a1a1a)`,
                            boxShadow: `0 4px 20px rgba(0,0,0,0.35), 0 0 0 1px ${c.border}22`,
                            animation: 'toast-in 0.22s ease',
                        }}
                    >
                        <span style={{ color: c.icon, flexShrink: 0, marginTop: 1 }}>{ICONS[t.type]}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: 'var(--text-primary)',
                                fontFamily: 'var(--font-sans)',
                                lineHeight: 1.4,
                            }}>
                                {t.title}
                            </div>
                            {t.message && (
                                <div style={{
                                    fontSize: 12,
                                    color: 'var(--text-muted)',
                                    fontFamily: 'var(--font-sans)',
                                    marginTop: 2,
                                    lineHeight: 1.4,
                                }}>
                                    {t.message}
                                </div>
                            )}
                            {t.requestId && (
                                <div style={{
                                    fontSize: 10,
                                    fontFamily: 'monospace',
                                    color: 'var(--text-muted)',
                                    marginTop: 4,
                                    opacity: 0.8,
                                }}>
                                    ID: {t.requestId.slice(0, 8)}...
                                </div>
                            )}
                        </div>
                        <button
                            onClick={() => onDismiss(t.id)}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: 'var(--text-muted)',
                                padding: 2,
                                flexShrink: 0,
                                lineHeight: 1,
                            }}
                        >
                            <X size={13} />
                        </button>
                    </div>
                );
            })}
            <style>{`
                @keyframes toast-in {
                    from { opacity: 0; transform: translateY(10px) scale(0.97); }
                    to   { opacity: 1; transform: translateY(0)     scale(1); }
                }
            `}</style>
        </div>
    );
}