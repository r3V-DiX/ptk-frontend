'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { authService, SessionInfo } from '@/features/auth/services/auth.service';
import type { UserProfile } from '@/features/auth/services/auth.service';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import Link from 'next/link';
import {
  Bell,
  User,
  Shield,
  Check,
  Warning as AlertTriangle,
  PencilSimple as Pencil,
  SignOut as LogOut,
  Desktop as Monitor,
  Lock,
  Lightning,
  CheckCircle,
  GearSix as SettingsIcon,
} from '@phosphor-icons/react';
import { timeAgo } from '@/lib/utils/time';
import { useToast } from '@/contexts/toast-context';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NotificationPrefs {
    manual_complete: boolean;
    manual_failed: boolean;
    scheduled_complete: boolean;
    scheduled_failed: boolean;
    min_severity: 'critical' | 'high' | 'medium' | 'low' | null;
}

interface PrefsResponse {
    user_id: string;
    notifications: NotificationPrefs;
    updated_at: string | null;
}

type Section = 'notifications' | 'profile' | 'security' | 'privacy' | 'plan';

const SEVERITY_OPTIONS = [
    { value: null, label: 'All findings', color: 'var(--text-muted)' },
    { value: 'low', label: 'Low +', color: 'var(--sev-low)' },
    { value: 'medium', label: 'Medium +', color: 'var(--sev-medium)' },
    { value: 'high', label: 'High +', color: 'var(--sev-high)' },
    { value: 'critical', label: 'Critical only', color: 'var(--sev-critical)' },
] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDateTime(iso: string) {
    return new Date(iso).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

// ─── Reusable components ──────────────────────────────────────────────────────

function Toggle({ checked, onChange, disabled = false }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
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

function Skel({ w = '100%', h = '14px' }: { w?: string; h?: string }) {
    return <div className="skeleton rounded-lg" style={{ width: w, height: h }} />;
}

function Card({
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
            <div className="flex items-center justify-between p-5 sm:p-6 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
                <div className="flex items-center gap-3.5">
                    <span className="flex items-center justify-center w-8 h-8 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-primary)] shadow-2xs">
                        {icon}
                    </span>
                    <div>
                        <div className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)]">{title}</div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</div>
                    </div>
                </div>
                {action}
            </div>
            <div className="p-5 sm:p-6">{children}</div>
        </div>
    );
}

function Row({ label, sub, control, last = false }: { label: string; sub: string; control: React.ReactNode; last?: boolean }) {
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

function Input({ value, onChange, type = 'text', placeholder, disabled }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string; disabled?: boolean }) {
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

function Btn({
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
                size === 'sm' ? 'h-9 px-3.5 text-xs' : 'h-11 px-5 text-xs sm:text-sm'
            } ${variantClasses[variant]}`}
        >
            {children}
        </button>
    );
}

function SeverityPicker({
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

// ─── Profile Section ──────────────────────────────────────────────────────────

function ProfileSection({ profile, onToast }: { profile: UserProfile | null; onToast: (msg: string, type: 'success' | 'error') => void }) {
    const { refreshUser } = useAuth();
    const [editing, setEditing] = useState(false);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (profile) {
            setFirstName(profile.firstName || '');
            setLastName(profile.lastName || '');
        }
    }, [profile]);

    const saveProfile = async () => {
        if (!firstName.trim()) return;
        setSaving(true);
        try {
            await authService.updateProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
            await refreshUser();
            onToast('Profile updated', 'success');
            setEditing(false);
        } catch {
            onToast('Failed to update profile', 'error');
        } finally {
            setSaving(false);
        }
    };

    if (!profile) return null;

    return (
        <Card
            icon={<User size={16} />}
            title="Profile Information"
            subtitle="Your personal account credentials and display name"
            action={
                !editing ? (
                    <Btn onClick={() => setEditing(true)} variant="default" size="sm">
                        <Pencil size={13} /> <span>Edit Profile</span>
                    </Btn>
                ) : undefined
            }
        >
            <div>
                {editing && (
                    <div className="pb-5 mb-5 border-b border-[var(--border-subtle)] space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <Input value={firstName} onChange={setFirstName} placeholder="First name" disabled={saving} />
                            <Input value={lastName} onChange={setLastName} placeholder="Last name" disabled={saving} />
                        </div>
                        <div className="flex gap-2.5">
                            <Btn onClick={saveProfile} variant="accent" size="sm" disabled={saving || !firstName.trim()}>
                                {saving ? 'Saving...' : 'Save Changes'}
                            </Btn>
                            <Btn
                                onClick={() => {
                                    setFirstName(profile.firstName || '');
                                    setLastName(profile.lastName || '');
                                    setEditing(false);
                                }}
                                variant="ghost"
                                size="sm"
                                disabled={saving}
                            >
                                Cancel
                            </Btn>
                        </div>
                    </div>
                )}
                <div className="space-y-4">
                    {[
                        { label: 'Email Address', value: profile.email, mono: true },
                        { label: 'Full Name', value: `${profile.firstName} ${profile.lastName}`.trim() || '—', mono: false },
                        { label: 'Account Role', value: profile.role, mono: false },
                        { label: 'Verification', value: profile.isEmailVerified ? 'Verified Account' : 'Unverified', warn: !profile.isEmailVerified },
                    ].map(({ label, value, warn, mono }, i, arr) => (
                        <div
                            key={label}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between py-3 ${
                                i < arr.length - 1 ? 'border-b border-[var(--border-subtle)]' : ''
                            }`}
                        >
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 sm:mb-0">
                                {label}
                            </span>
                            <span
                                className={`text-xs sm:text-sm font-medium ${mono ? 'font-mono' : ''} ${
                                    warn ? 'text-[var(--status-warning)]' : 'text-[var(--text-primary)]'
                                } flex items-center gap-1.5`}
                            >
                                {value}
                                {label === 'Verification' && profile.isEmailVerified && (
                                    <CheckCircle size={14} weight="fill" className="text-[var(--status-success)]" />
                                )}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
}

// ─── Security Section ─────────────────────────────────────────────────────────

function SecuritySection({ onToast }: { onToast: (msg: string, type: 'success' | 'error') => void }) {
    const { logoutFromAllDevices } = useAuth();
    const [sessions, setSessions] = useState<SessionInfo[]>([]);
    const [sessLoad, setSessLoad] = useState(true);
    const [sessError, setSessError] = useState<string | null>(null);
    const [loggingOut, setLoggingOut] = useState(false);

    useEffect(() => {
        authService.getSessions()
            .then(data => setSessions(data))
            .catch(() => setSessError('Could not load active sessions.'))
            .finally(() => setSessLoad(false));
    }, []);

    const logoutAll = async () => {
        setLoggingOut(true);
        try {
            await logoutFromAllDevices();
            setSessions([]);
            onToast('All sessions terminated', 'success');
        } catch {
            onToast('Failed to logout all sessions', 'error');
        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <Card
            icon={<Shield size={16} />}
            title="Active Login Sessions"
            subtitle="Devices and browsers currently authenticated to your account"
            action={
                sessions.length > 0 ? (
                    <Btn onClick={logoutAll} variant="danger" size="sm" disabled={loggingOut}>
                        <LogOut size={13} />
                        <span>{loggingOut ? 'Logging out...' : 'Terminate All Sessions'}</span>
                    </Btn>
                ) : undefined
            }
        >
            <div>
                {sessLoad ? (
                    <div className="space-y-3 py-2">
                        {[1, 2].map((i) => (
                            <div key={i} className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] space-y-2">
                                <Skel w="160px" h="12px" />
                                <Skel w="120px" h="10px" />
                            </div>
                        ))}
                    </div>
                ) : sessError ? (
                    <p className="text-xs text-[var(--sev-critical-text)] font-semibold my-2">{sessError}</p>
                ) : sessions.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] my-2">No active sessions found.</p>
                ) : (
                    <div className="space-y-3">
                        {sessions.map((s, i) => (
                            <div
                                key={s.id}
                                className={`p-4 rounded-xl border ${
                                    i === 0
                                        ? 'border-[var(--accent-border)] bg-[var(--accent-subtle)]'
                                        : 'border-[var(--border-default)] bg-[var(--bg-elevated)]'
                                } flex items-center justify-between gap-4`}
                            >
                                <div className="space-y-1">
                                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                                        <Monitor size={15} />
                                        <span>{i === 0 ? 'Current Active Session' : s.summary}</span>
                                    </div>
                                    <div className="text-[11px] text-[var(--text-muted)] font-mono">
                                        {s.ipAddress || 'Unknown IP'} • Last active {timeAgo(s.lastActivity)}
                                    </div>
                                </div>
                                {i === 0 && (
                                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold font-mono">
                                        THIS DEVICE
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Card>
    );
}

// ─── Notifications Section ────────────────────────────────────────────────────

function NotificationsSection({
    prefs,
    loading,
    saving,
    onToggle,
    onSeverity,
    onReset,
}: {
    prefs: NotificationPrefs | null;
    loading: boolean;
    saving: boolean;
    profile: UserProfile | null;
    onToggle: (key: keyof Omit<NotificationPrefs, 'min_severity'>, val: boolean) => void;
    onSeverity: (val: NotificationPrefs['min_severity']) => void;
    onReset: () => void;
}) {
    const skelRows = (count: number) => (
        <div className="space-y-4 py-2">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="flex justify-between items-center py-2">
                    <div className="space-y-1.5 flex-1 pr-4">
                        <Skel w="180px" h="14px" />
                        <Skel w="260px" h="11px" />
                    </div>
                    <Skel w="40px" h="22px" />
                </div>
            ))}
        </div>
    );

    return (
        <div className="space-y-5">
            <Card icon={<Bell size={16} />} title="Manual Scans" subtitle="Scans and audits you trigger directly from the dashboard">
                {loading ? (
                    skelRows(2)
                ) : (
                    <>
                        <Row
                            label="Scan complete notification"
                            sub="Receive an instant email when a manually triggered vulnerability scan finishes."
                            control={<Toggle checked={prefs?.manual_complete ?? true} onChange={(v) => onToggle('manual_complete', v)} disabled={saving} />}
                        />
                        <Row
                            label="Scan failed notification"
                            sub="Receive an alert email when a manually triggered scan encounters errors or fails."
                            control={<Toggle checked={prefs?.manual_failed ?? true} onChange={(v) => onToggle('manual_failed', v)} disabled={saving} />}
                            last
                        />
                    </>
                )}
            </Card>

            <Card icon={<Bell size={16} />} title="Scheduled Scans" subtitle="Automated perimeter audits running on custom cron schedules">
                {loading ? (
                    skelRows(2)
                ) : (
                    <>
                        <Row
                            label="Scheduled scan complete"
                            sub="Receive an email summary whenever a background cron scan finishes running."
                            control={<Toggle checked={prefs?.scheduled_complete ?? true} onChange={(v) => onToggle('scheduled_complete', v)} disabled={saving} />}
                        />
                        <Row
                            label="Scheduled scan failed"
                            sub="Receive immediate alerts if an automated recurring scan encounters execution errors."
                            control={<Toggle checked={prefs?.scheduled_failed ?? true} onChange={(v) => onToggle('scheduled_failed', v)} disabled={saving} />}
                            last
                        />
                    </>
                )}
            </Card>

            <Card icon={<Shield size={16} />} title="Finding Severity Filter" subtitle="Filter email alerts so you are only notified for critical findings">
                <div className="py-1">
                    {loading ? <Skel w="160px" h="30px" /> : <SeverityPicker value={prefs?.min_severity ?? null} onChange={onSeverity} />}
                </div>
            </Card>

            {!loading && (
                <div className="flex justify-end pt-1">
                    <Btn onClick={onReset} disabled={saving} variant="ghost" size="sm">
                        Reset All to Defaults
                    </Btn>
                </div>
            )}
        </div>
    );
}

// ─── Privacy Section ──────────────────────────────────────────────────────────

function PrivacySection() {
    return (
        <div className="space-y-5">
            <Card icon={<Lock size={16} />} title="Privacy & Data Rights" subtitle="Manage your personal data under DPDP Act 2023 and GDPR">
                <div className="space-y-4">
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0 leading-relaxed">
                        Control how your personal data is processed, download a copy of your audit data, or request account deletion.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {[
                            { label: 'Manage Data Rights', href: '/dashboard/profile', desc: 'Download personal audit logs and consent records.' },
                            { label: 'Privacy Center', href: '/privacy-center', desc: 'Self-service data deletion and privacy statements.' },
                        ].map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-decoration-none transition-all shadow-2xs block group"
                            >
                                <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors mb-1">
                                    {item.label}
                                </div>
                                <div className="text-xs text-[var(--text-muted)] leading-normal">{item.desc}</div>
                            </Link>
                        ))}
                    </div>
                </div>
            </Card>

            <Card icon={<Shield size={16} />} title="Data Retention Policies" subtitle="Standard compliance retention timeframes">
                <div className="space-y-3.5">
                    {[
                        { label: 'Active Workspace Data', value: 'Retained continuously while account is active' },
                        { label: 'Deletion Request Window', value: '45 days after verified admin confirmation' },
                        { label: 'Inactivity Purge', value: '3 years of zero login activity' },
                        { label: 'Compliance Audit Records', value: 'Retained strictly as required by applicable laws' },
                    ].map(({ label, value }, i, arr) => (
                        <div
                            key={label}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between py-2.5 ${
                                i < arr.length - 1 ? 'border-b border-[var(--border-subtle)]' : ''
                            }`}
                        >
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-0.5 sm:mb-0">
                                {label}
                            </span>
                            <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">{value}</span>
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
}

// ─── Plan & Quotas Section ───────────────────────────────────────────────────

function PlanAndQuotasSection() {
    const { data: policy } = useOrganizationPolicy();

    const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
    const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
    const planName = policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Team Starter' : 'Community Free') : `${planTier} Plan`);

    const dailyQuota = policy?.quotas?.scans_per_day;
    const monthlyQuota = policy?.quotas?.scans_per_month;
    const targetQuota = policy?.quotas?.targets;

    const dailyUsed = dailyQuota?.used ?? 0;
    const dailyLimit = dailyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 20 : 4) : planTier === 'PRO' ? 50 : null);
    const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

    const monthlyUsed = monthlyQuota?.used ?? 0;
    const monthlyLimit = monthlyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 50 : 20) : planTier === 'PRO' ? (isOrgWorkspace ? 1000 : 500) : null);
    const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

    const targetUsed = targetQuota?.used ?? 0;
    const targetLimit = targetQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 15 : 3) : planTier === 'PRO' ? (isOrgWorkspace ? 100 : 25) : null);
    const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

    const entitlements = policy?.entitlements ?? {};

    return (
        <div className="space-y-5">
            <Card
                icon={<Lightning size={16} />}
                title="Current Subscription & Quotas"
                subtitle="Active usage limits and feature entitlements"
                action={
                    <Link
                        href="/dashboard/org-settings?tab=billing"
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all no-underline shadow-xs"
                    >
                        <span>Manage Subscription</span>
                    </Link>
                }
            >
                <div className="space-y-5">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                        <div>
                            <div className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider">Active Plan</div>
                            <div className="text-base sm:text-lg font-black text-[var(--text-primary)] mt-0.5">{planName}</div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-mono font-bold text-[var(--accent-primary-text)]">
                            {planTier} TIER
                        </span>
                    </div>

                    <div className="space-y-4">
                        {/* Daily Scans Meter */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs sm:text-sm font-semibold">
                                <span className="text-[var(--text-primary)]">Daily Scans</span>
                                <span className="font-mono text-[var(--text-secondary)]">
                                    {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit} used` : `${dailyUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        dailyPct >= 100 ? 'bg-[var(--sev-critical-text)]' : dailyPct >= 75 ? 'bg-[var(--status-warning)]' : 'bg-[var(--accent-primary)]'
                                    }`}
                                    style={{ width: `${dailyLimit ? dailyPct : 10}%` }}
                                />
                            </div>
                        </div>

                        {/* Monthly Scans Meter */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs sm:text-sm font-semibold">
                                <span className="text-[var(--text-primary)]">Monthly Scans</span>
                                <span className="font-mono text-[var(--text-secondary)]">
                                    {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit} used` : `${monthlyUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        monthlyPct >= 100 ? 'bg-[var(--sev-critical-text)]' : monthlyPct >= 75 ? 'bg-[var(--status-warning)]' : 'bg-[var(--status-info)]'
                                    }`}
                                    style={{ width: `${monthlyLimit ? monthlyPct : 10}%` }}
                                />
                            </div>
                        </div>

                        {/* Targets Meter */}
                        <div className="space-y-1.5">
                            <div className="flex justify-between text-xs sm:text-sm font-semibold">
                                <span className="text-[var(--text-primary)]">Inventory Targets</span>
                                <span className="font-mono text-[var(--text-secondary)]">
                                    {targetLimit !== null ? `${targetUsed} / ${targetLimit} targets` : `${targetUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
                                <div
                                    className={`h-full transition-all duration-300 ${
                                        targetPct >= 100 ? 'bg-[var(--sev-critical-text)]' : targetPct >= 75 ? 'bg-[var(--status-warning)]' : 'bg-[var(--status-success)]'
                                    }`}
                                    style={{ width: `${targetLimit ? targetPct : 10}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </Card>

            <Card icon={<Shield size={16} />} title="Feature Entitlements" subtitle="Capabilities activated for your account">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                        { name: 'Core Scanning Tools', enabled: true },
                        { name: 'Live HTML Reports', enabled: true },
                        { name: 'PDF Report Export', enabled: Boolean(entitlements['reports.export_pdf'] || entitlements['export_reports'] || planTier !== 'FREE') },
                        { name: 'CSV Data Export', enabled: true },
                        { name: 'AI Findings Remediation', enabled: Boolean(entitlements['ai_features'] || planTier !== 'FREE') },
                        { name: 'Scheduled Automated Scans', enabled: Boolean(entitlements['scheduled_scans'] || planTier !== 'FREE') },
                        { name: 'Bulk Multi-Target Scans', enabled: Boolean(entitlements['bulk_scans'] || planTier === 'ENTERPRISE') },
                    ].map((feat) => (
                        <div
                            key={feat.name}
                            className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs"
                        >
                            <span className={`text-xs font-bold ${feat.enabled ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'}`}>
                                {feat.enabled ? '✓' : '✕'}
                            </span>
                            <span className={`text-xs sm:text-sm font-medium ${feat.enabled ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}>
                                {feat.name}
                            </span>
                        </div>
                    ))}
                </div>
            </Card>
        </div>
    );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
    const { user: authUser } = useAuth();
    const { success, error: toastError } = useToast();
    const [section, setSection] = useState<Section>('notifications');
    const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        ptkClient.get<PrefsResponse>('/api/v1/preferences')
            .then(r => setPrefs(r.data.notifications))
            .catch(() => toastError('Failed to load preferences'))
            .finally(() => setLoading(false));
    }, []);

    const savePrefs = useCallback(async (updated: NotificationPrefs) => {
        setSaving(true);
        setPrefs(updated);
        try {
            await ptkClient.patch('/api/v1/preferences', { notifications: updated });
            success('Saved');
        } catch {
            toastError('Failed to save');
        } finally {
            setSaving(false);
        }
    }, []);

    const togglePref = (key: keyof Omit<NotificationPrefs, 'min_severity'>, val: boolean) => {
        if (!prefs) return;
        savePrefs({ ...prefs, [key]: val });
    };

    const setSeverity = (val: NotificationPrefs['min_severity']) => {
        if (!prefs) return;
        savePrefs({ ...prefs, min_severity: val });
    };

    const resetPrefs = async () => {
        setSaving(true);
        try {
            await ptkClient.delete('/api/v1/preferences');
            const res = await ptkClient.get<PrefsResponse>('/api/v1/preferences');
            setPrefs(res.data.notifications);
            success('Reset to defaults');
        } catch {
            toastError('Reset failed');
        } finally {
            setSaving(false);
        }
    };

    const navItems: { key: Section; label: string; icon: React.ReactNode }[] = [
        { key: 'notifications', label: 'Notifications', icon: <Bell size={16} /> },
        { key: 'plan', label: 'Plan & Quotas', icon: <Lightning size={16} /> },
        { key: 'profile', label: 'Profile', icon: <User size={16} /> },
        { key: 'security', label: 'Security', icon: <Shield size={16} /> },
        { key: 'privacy', label: 'Privacy & DPDP', icon: <Lock size={16} /> },
    ];

    return (
        <div className="p-4 sm:p-6 space-y-6 animate-fadeUp">
            {/* ── Top Enterprise Header Card ────────────────────────────────────────── */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                            <SettingsIcon size={24} strokeWidth={2.2} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                    Account &amp; Workspace Settings
                                </h1>
                                {saving && (
                                    <span className="px-3 py-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] font-mono text-xs font-bold text-[var(--accent-primary-text)] shadow-2xs animate-pulse">
                                        Saving Changes...
                                    </span>
                                )}
                            </div>
                            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                                Manage personal notification preferences, active device sessions, security tokens, and privacy controls.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Main Settings Grid ────────────────────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6 items-start">
                {/* Side Navigation Menu */}
                <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-2 shadow-xs space-y-1 sticky top-6">
                    {navItems.map((item) => {
                        const active = section === item.key;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setSection(item.key)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-left ${
                                    active
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
                                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                                }`}
                            >
                                <span className={active ? 'text-white' : 'text-[var(--text-muted)]'}>{item.icon}</span>
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Content Area */}
                <div>
                    {section === 'notifications' && (
                        <NotificationsSection
                            prefs={prefs}
                            loading={loading}
                            saving={saving}
                            profile={authUser}
                            onToggle={togglePref}
                            onSeverity={setSeverity}
                            onReset={resetPrefs}
                        />
                    )}
                    {section === 'plan' && <PlanAndQuotasSection />}
                    {section === 'profile' && (
                        <ProfileSection
                            profile={authUser}
                            onToast={(msg, type) => (type === 'success' ? success(msg) : toastError(msg))}
                        />
                    )}
                    {section === 'security' && (
                        <SecuritySection
                            onToast={(msg, type) => (type === 'success' ? success(msg) : toastError(msg))}
                        />
                    )}
                    {section === 'privacy' && <PrivacySection />}
                </div>
            </div>
        </div>
    );
}
