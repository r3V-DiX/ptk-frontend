'use client';

import React from 'react';

export interface NotificationPrefs {
    manual_complete: boolean;
    manual_failed: boolean;
    scheduled_complete: boolean;
    scheduled_failed: boolean;
    min_severity: 'critical' | 'high' | 'medium' | 'low' | null;
    alert_on_critical_ports?: boolean;
    suppress_clean_scans?: boolean;
    attach_pdf_report?: boolean;
    alert_on_changes_only?: boolean;
    recipient_emails?: string;
}

export interface PrefsResponse {
    user_id: string;
    notifications: NotificationPrefs;
    updated_at: string | null;
}

export type Section = 'notifications' | 'profile' | 'security' | 'privacy' | 'plan';

export const SEVERITY_OPTIONS = [
    { value: null, label: 'All findings', color: 'var(--text-muted)' },
    { value: 'low', label: 'Low +', color: 'var(--sev-low)' },
    { value: 'medium', label: 'Medium +', color: 'var(--sev-medium)' },
    { value: 'high', label: 'High +', color: 'var(--sev-high)' },
    { value: 'critical', label: 'Critical only', color: 'var(--sev-critical)' },
] as const;

export function Toggle({ checked, onChange, disabled = false }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => !disabled && onChange(!checked)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                checked ? 'bg-[var(--accent-primary)]' : 'bg-[var(--bg-elevated)] border border-[var(--border-default)]'
            } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
        >
            <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                    checked ? 'translate-x-5' : 'translate-x-0 bg-[var(--text-muted)]'
                }`}
            />
        </button>
    );
}

export function Skel({ w = '100%', h = '14px' }: { w?: string; h?: string }) {
    return <div className="skeleton rounded-lg" style={{ width: w, height: h }} />;
}

export function Card({
    title,
    subtitle,
    icon,
    children,
    action,
}: {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    action?: React.ReactNode;
}) {
    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] gap-3">
                <div className="flex items-center gap-3 sm:gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)] shadow-2xs flex-shrink-0">
                        {icon}
                    </span>
                    <div>
                        <div className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)]">{title}</div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</div>
                    </div>
                </div>
                {action && <div className="self-start sm:self-auto">{action}</div>}
            </div>
            <div className="p-4 sm:p-6">{children}</div>
        </div>
    );
}

export function Row({ label, sub, control, last = false }: { label: string; sub: string; control: React.ReactNode; last?: boolean }) {
    return (
        <div className={`flex items-center justify-between gap-4 py-4 ${last ? '' : 'border-b border-[var(--border-subtle)]'}`}>
            <div className="flex-1 pr-2">
                <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] mb-0.5">{label}</div>
                <div className="text-xs text-[var(--text-muted)] leading-relaxed">{sub}</div>
            </div>
            <div className="flex-shrink-0">{control}</div>
        </div>
    );
}

export function Input({ value, onChange, type = 'text', placeholder, disabled }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string; disabled?: boolean }) {
    return (
        <input
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full h-11 px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
        />
    );
}

export function Btn({
    children,
    onClick,
    variant = 'default',
    disabled,
    size = 'md',
}: {
    children: React.ReactNode;
    onClick?: () => void;
    variant?: 'default' | 'accent' | 'danger' | 'ghost';
    disabled?: boolean;
    size?: 'sm' | 'md';
}) {
    const variantClasses = {
        default: 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-2xs',
        accent: 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] shadow-xs',
        danger: 'bg-[var(--sev-critical-bg)] hover:opacity-90 border border-[var(--sev-critical-border)] text-[var(--sev-critical-text)] shadow-2xs',
        ghost: 'bg-transparent hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]',
    };

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`inline-flex items-center justify-center gap-2 font-bold rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 ${
                size === 'sm' ? 'h-9 px-3 text-xs' : 'h-11 px-5 text-xs sm:text-sm'
            } ${variantClasses[variant]}`}
        >
            {children}
        </button>
    );
}

export function SeverityPicker({
    value,
    onChange,
}: {
    value: NotificationPrefs['min_severity'];
    onChange: (v: NotificationPrefs['min_severity']) => void;
}) {
    return (
        <div className="pt-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3">
                Minimum severity to notify
            </div>
            <div className="flex gap-2 flex-wrap">
                {SEVERITY_OPTIONS.map((opt) => {
                    const active = value === opt.value;
                    return (
                        <button
                            key={String(opt.value)}
                            type="button"
                            onClick={() => onChange(opt.value)}
                            className={`h-9 px-4 rounded-xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                                active
                                    ? 'bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)] shadow-xs'
                                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-default)] text-[var(--text-muted)] hover:text-[var(--text-primary)] shadow-2xs'
                            }`}
                        >
                            {opt.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
