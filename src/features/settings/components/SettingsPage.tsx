'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { authService, SessionInfo } from '@/features/auth/services/auth.service';
import type { UserProfile } from '@/features/auth/services/auth.service';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import Link from 'next/link';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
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
        <button type="button" role="switch" aria-checked={checked} disabled={disabled}
            onClick={() => !disabled && onChange(!checked)}
            style={{
                position: 'relative', width: 38, height: 21, borderRadius: 'var(--radius-pill)',
                border: '1px solid',
                borderColor: checked ? 'var(--accent-primary)' : 'var(--border-default)',
                background: checked ? 'var(--accent-primary)' : 'var(--bg-hover)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'all var(--transition-fast)',
                opacity: disabled ? 0.4 : 1, flexShrink: 0, padding: 0, outline: 'none',
            }}>
            <span style={{
                position: 'absolute', top: 2,
                left: checked ? 18 : 2,
                width: 15, height: 15, borderRadius: '50%',
                background: checked ? 'var(--text-inverse)' : 'var(--text-muted)',
                transition: 'left var(--transition-fast)',
            }} />
        </button>
    );
}

function Skel({ w = '100%', h = '13px' }: { w?: string; h?: string }) {
    return <div className="skeleton" style={{ width: w, height: h }} />;
}

function NavItem({ label, icon, active, onClick }: { label: string; icon: React.ReactNode; active: boolean; onClick: () => void }) {
    return (
        <button onClick={onClick}
            style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '9px 12px', borderRadius: 'var(--radius-sm)',
                border: '1px solid',
                borderColor: active ? 'var(--accent-border)' : 'transparent',
                background: active ? 'var(--accent-subtle)' : 'transparent',
                color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: active ? 600 : 400,
                cursor: 'pointer', width: '100%', textAlign: 'left',
                transition: 'all var(--transition-fast)',
            }}
            onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'var(--bg-hover)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; } }}
            onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; } }}>
            <span style={{ color: active ? 'var(--accent-primary)' : 'var(--text-muted)', display: 'flex' }}>{icon}</span>
            {label}
        </button>
    );
}

function Card({ title, subtitle, icon, children, action }: { title: string; subtitle: string; icon: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
    return (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'var(--bg-card)', color: 'var(--accent-primary)' }}>{icon}</span>
                    <div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>{subtitle}</div>
                    </div>
                </div>
                {action}
            </div>
            <div style={{ padding: '0 20px' }}>{children}</div>
        </div>
    );
}

function Row({ label, sub, control, last = false }: { label: string; sub: string; control: React.ReactNode; last?: boolean }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '15px 0', borderBottom: last ? 'none' : '1px solid var(--border-subtle)' }}>
            <div style={{ flex: 1 }}>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, marginBottom: 2 }}>{label}</div>
                <div style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{sub}</div>
            </div>
            <div style={{ flexShrink: 0 }}>{control}</div>
        </div>
    );
}

function Input({ value, onChange, type = 'text', placeholder, disabled }: { value: string; onChange: (v: string) => void; type?: string; placeholder?: string; disabled?: boolean }) {
    return (
        <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled}
            style={{
                width: '100%', boxSizing: 'border-box', padding: '9px 12px',
                background: 'var(--bg-input)', border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-sm)', outline: 'none',
                fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)',
                transition: 'border-color var(--transition-fast)',
                opacity: disabled ? 0.5 : 1, cursor: disabled ? 'not-allowed' : 'text',
            }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; }} />
    );
}

function Btn({ children, onClick, variant = 'default', disabled, size = 'md' }: { children: React.ReactNode; onClick?: () => void; variant?: 'default' | 'accent' | 'danger' | 'ghost'; disabled?: boolean; size?: 'sm' | 'md' }) {
    const styles: Record<string, React.CSSProperties> = {
        default: { background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)' },
        accent: { background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', color: 'var(--accent-primary)' },
        danger: { background: 'var(--danger-dim)', border: '1px solid var(--danger-border)', color: 'var(--danger)' },
        ghost: { background: 'transparent', border: '1px solid transparent', color: 'var(--text-muted)' },
    };
    return (
        <button onClick={onClick} disabled={disabled}
            style={{
                ...styles[variant],
                fontFamily: 'var(--font-sans)', fontSize: size === 'sm' ? 11 : 12,
                padding: size === 'sm' ? '5px 10px' : '8px 14px',
                borderRadius: 'var(--radius-sm)',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
                transition: 'all var(--transition-fast)',
                display: 'inline-flex', alignItems: 'center', gap: 6,
                flexShrink: 0, fontWeight: 500,
            }}>
            {children}
        </button>
    );
}

function SeverityPicker({ value, onChange }: { value: NotificationPrefs['min_severity']; onChange: (v: NotificationPrefs['min_severity']) => void }) {
    return (
        <div style={{ padding: '15px 0 6px' }}>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Minimum severity to notify</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {SEVERITY_OPTIONS.map(opt => {
                    const active = value === opt.value;
                    return (
                        <button key={String(opt.value)} onClick={() => onChange(opt.value)}
                            style={{
                                fontFamily: 'var(--font-sans)', fontSize: 12, padding: '6px 12px',
                                borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                border: '1px solid',
                                borderColor: active ? opt.color : 'var(--border-default)',
                                background: active ? `color-mix(in srgb, ${opt.color} 12%, transparent)` : 'var(--bg-elevated)',
                                color: active ? opt.color : 'var(--text-muted)',
                                fontWeight: active ? 600 : 400,
                                transition: 'all var(--transition-fast)',
                            }}>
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
            await refreshUser(); // sync sidebar/topnav name immediately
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
        <Card icon={<User size={14} />} title="Profile" subtitle="Your account information"
            action={!editing ? <Btn onClick={() => setEditing(true)} variant="ghost" size="sm"><Pencil size={12} /> Edit</Btn> : undefined}>
            <div style={{ padding: '6px 0' }}>
                {editing && (
                    <div style={{ padding: '15px 0', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', gap: 10 }}>
                            <Input value={firstName} onChange={setFirstName} placeholder="First name" disabled={saving} />
                            <Input value={lastName} onChange={setLastName} placeholder="Last name" disabled={saving} />
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <Btn onClick={saveProfile} variant="accent" size="sm" disabled={saving || !firstName.trim()}>{saving ? 'Saving...' : 'Save'}</Btn>
                            <Btn onClick={() => { setFirstName(profile.firstName || ''); setLastName(profile.lastName || ''); setEditing(false); }} variant="ghost" size="sm" disabled={saving}>Cancel</Btn>
                        </div>
                    </div>
                )}
                {[
                    { label: 'Email', value: profile.email, mono: true },
                    { label: 'Name', value: `${profile.firstName} ${profile.lastName}`.trim() || '—', mono: false },
                    { label: 'Role', value: profile.role, mono: false },
                    { label: 'Status', value: profile.isEmailVerified ? 'Verified' : 'Unverified', warn: !profile.isEmailVerified },
                ].map(({ label, value, warn, mono }, i, arr) => (
                    <div key={label} style={{ display: 'flex', gap: 14, alignItems: 'baseline', padding: '13px 0', borderBottom: i < arr.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', width: 70, flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>{label}</span>
                        <span style={{ fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)', fontSize: 13, color: warn ? 'var(--status-warning)' : 'var(--text-primary)', fontWeight: 500 }}>
                            {value}
                            {label === 'Status' && profile.isEmailVerified && (
                                <Check size={11} style={{ marginLeft: 4, display: 'inline', verticalAlign: 'middle', color: 'var(--status-success)' }} />
                            )}
                        </span>
                    </div>
                ))}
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
            .catch(() => setSessError('Could not load sessions.'))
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
        <Card icon={<Shield size={14} />} title="Active Sessions" subtitle="Devices currently logged into your account"
            action={sessions.length > 0 ? <Btn onClick={logoutAll} variant="danger" size="sm" disabled={loggingOut}><LogOut size={12} />{loggingOut ? 'Logging out...' : 'Logout all'}</Btn> : undefined}>
            <div style={{ padding: '6px 0 14px' }}>
                {sessLoad ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '10px 0' }}>
                        {[1, 2].map(i => (
                            <div key={i} style={{ padding: 12, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <Skel w="140px" h="11px" /><Skel w="100px" h="10px" />
                            </div>
                        ))}
                    </div>
                ) : sessError ? (
                    <p style={{ fontFamily: 'var(--font-sans)', margin: '12px 0', fontSize: 12, color: 'var(--danger)' }}>{sessError}</p>
                ) : sessions.length === 0 ? (
                    <p style={{ fontFamily: 'var(--font-sans)', margin: '12px 0', fontSize: 12, color: 'var(--text-muted)' }}>No active sessions found.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                        {sessions.map((s, i) => (
                            <div key={s.id} style={{
                                padding: '12px 14px', borderRadius: 'var(--radius-sm)',
                                border: i === 0 ? '1px solid var(--accent-border)' : '1px solid var(--border-subtle)',
                                background: i === 0 ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: i === 0 ? 'var(--accent-primary)' : 'var(--text-primary)', fontWeight: 500 }}>
                                        {i === 0 && <Monitor size={11} style={{ marginRight: 6, display: 'inline', verticalAlign: 'middle' }} />}
                                        {i === 0 ? 'Current session' : s.summary}
                                    </span>
                                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>{timeAgo(s.createdAt)}</span>
                                </div>
                                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                                    {s.browser} · {s.os} · {s.ipAddress || 'Unknown IP'}
                                </div>
                                <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                                    Expires {fmtDateTime(s.expiresAt)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Card>
    );
}

// ─── Notifications Section ────────────────────────────────────────────────────

function NotificationsSection({ prefs, loading, saving, profile, onToggle, onSeverity, onReset }: {
    prefs: NotificationPrefs | null; loading: boolean; saving: boolean; profile: UserProfile | null;
    onToggle: (key: keyof Omit<NotificationPrefs, 'min_severity'>, val: boolean) => void;
    onSeverity: (val: NotificationPrefs['min_severity']) => void;
    onReset: () => void;
}) {
    const skelRows = (n: number) => Array.from({ length: n }).map((_, i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 0', borderBottom: i < n - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}><Skel w="130px" /><Skel w="200px" h="10px" /></div>
            <Skel w="38px" h="21px" />
        </div>
    ));

    return (
        <>
            {!loading && profile && !profile.isEmailVerified && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9, padding: '12px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--warning-border)', background: 'var(--warning-dim)' }}>
                    <AlertTriangle size={13} style={{ color: 'var(--status-warning)', marginTop: 1, flexShrink: 0 }} />
                    <p style={{ fontFamily: 'var(--font-sans)', margin: 0, fontSize: 12, color: 'var(--status-warning)', lineHeight: 1.5 }}>Email not verified — notifications won't send until you verify your address.</p>
                </div>
            )}
            <Card icon={<Bell size={14} />} title="Manual Scans" subtitle="Scans you trigger directly from the dashboard">
                {loading ? skelRows(2) : (
                    <>
                        <Row label="Scan complete" sub="Email when a manually triggered scan finishes." control={<Toggle checked={prefs?.manual_complete ?? true} onChange={v => onToggle('manual_complete', v)} disabled={saving} />} />
                        <Row label="Scan failed" sub="Email when a manually triggered scan errors." control={<Toggle checked={prefs?.manual_failed ?? true} onChange={v => onToggle('manual_failed', v)} disabled={saving} />} last />
                    </>
                )}
            </Card>
            <Card icon={<Bell size={14} />} title="Scheduled Scans" subtitle="Automated scans running on a cron schedule">
                {loading ? skelRows(2) : (
                    <>
                        <Row label="Scan complete" sub="Email when a scheduled scan finishes." control={<Toggle checked={prefs?.scheduled_complete ?? true} onChange={v => onToggle('scheduled_complete', v)} disabled={saving} />} />
                        <Row label="Scan failed" sub="Email when a scheduled scan fails." control={<Toggle checked={prefs?.scheduled_failed ?? true} onChange={v => onToggle('scheduled_failed', v)} disabled={saving} />} last />
                    </>
                )}
            </Card>
            <Card icon={<Bell size={14} />} title="Severity Filter" subtitle="Only notify when findings meet your threshold">
                <div style={{ paddingBottom: 15 }}>
                    {loading ? <div style={{ padding: '15px 0' }}><Skel w="150px" h="10px" /></div> : <SeverityPicker value={prefs?.min_severity ?? null} onChange={onSeverity} />}
                </div>
            </Card>
            {!loading && <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Btn onClick={onReset} disabled={saving} variant="ghost" size="sm">Reset to defaults</Btn></div>}
        </>
    );
}

// ─── Privacy Section ──────────────────────────────────────────────────────────

function PrivacySection() {
    return (
        <>
            <Card icon={<Lock size={14} />} title="Privacy & Data Rights" subtitle="Manage your personal data under DPDP Act 2023">
                <div style={{ padding: '6px 0 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)', margin: 0, lineHeight: 1.6 }}>
                        Control how your personal data is processed, download a copy of your data, or request account deletion.
                        Full privacy controls are available on your Profile page.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {[
                            { label: 'Manage consent & data rights', href: '/dashboard/profile', desc: 'Download data, request deletion, withdraw consent' },
                            { label: 'Privacy Center', href: '/privacy-center', desc: 'Full self-service privacy dashboard' },
                        ].map(item => (
                            <Link key={item.href} href={item.href}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', textDecoration: 'none', transition: 'border-color var(--transition-fast)', gap: 12 }}>
                                <div>
                                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, color: 'var(--accent-primary)', marginBottom: 2 }}>{item.label}</div>
                                    <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>{item.desc}</div>
                                </div>
                                <span style={{ color: 'var(--accent-primary)', fontSize: 16, flexShrink: 0 }}>›</span>
                            </Link>
                        ))}
                    </div>
                </div>
            </Card>
            <Card icon={<Shield size={14} />} title="Data Retention" subtitle="How long we keep your data">
                <div style={{ padding: '6px 0 14px' }}>
                    {[
                        { label: 'Active account data', value: 'Retained while account is active' },
                        { label: 'Deletion request window', value: '45 days after admin approval' },
                        { label: 'Inactivity deletion', value: '3 years of no login activity' },
                        { label: 'Post-deletion record', value: 'Minimal legal retention as required by law' },
                    ].map(({ label, value }, i, arr) => (
                        <div key={label} style={{ display: 'flex', alignItems: 'baseline', gap: 14, padding: '12px 0', borderBottom: i < arr.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)', minWidth: 160, flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>{label}</span>
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-primary)' }}>{value}</span>
                        </div>
                    ))}
                </div>
            </Card>
        </>
    );
}

// ─── Plan & Quotas Section ───────────────────────────────────────────────────

function PlanAndQuotasSection() {
    const { isPlatformAdmin } = useAuth();
    const { data: policy, isLoading, refetch } = useOrganizationPolicy();

    const isOrgWorkspace = policy?.scope === 'organization' || (!policy?.scope && Boolean(policy?.organization_id && !policy?.organization_id.startsWith('personal')));
    const scopeLabel = isOrgWorkspace ? (policy?.organization_name || 'Organization Workspace') : 'Personal Account';
    const planAudience = isOrgWorkspace ? 'Team / Organization' : 'Individual';

    const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
    const planName = policy?.plan?.name ?? (planTier === 'FREE' ? (isOrgWorkspace ? 'Team Starter' : 'Community Free') : `${planTier} Plan`);

    const dailyQuota = policy?.quotas?.scans_per_day;
    const monthlyQuota = policy?.quotas?.scans_per_month;
    const targetQuota = policy?.quotas?.targets;
    const memberQuota = policy?.quotas?.members;

    const dailyUsed = dailyQuota?.used ?? 0;
    const dailyLimit = dailyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 20 : 4) : planTier === 'PRO' ? 50 : null);
    const dailyPct = dailyLimit ? Math.min(100, Math.round((dailyUsed / dailyLimit) * 100)) : 0;

    const monthlyUsed = monthlyQuota?.used ?? 0;
    const monthlyLimit = monthlyQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 50 : 20) : planTier === 'PRO' ? (isOrgWorkspace ? 1000 : 500) : null);
    const monthlyPct = monthlyLimit ? Math.min(100, Math.round((monthlyUsed / monthlyLimit) * 100)) : 0;

    const targetUsed = targetQuota?.used ?? 0;
    const targetLimit = targetQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 5 : 2) : planTier === 'PRO' ? (isOrgWorkspace ? 50 : 25) : null);
    const targetPct = targetLimit ? Math.min(100, Math.round((targetUsed / targetLimit) * 100)) : 0;

    const memberLimit = memberQuota?.limit ?? (planTier === 'FREE' ? (isOrgWorkspace ? 3 : 1) : planTier === 'PRO' ? (isOrgWorkspace ? 10 : 1) : null);

    const entitlements = policy?.entitlements ?? {};

    if (isPlatformAdmin) {
        return (
            <Card icon={<Shield size={14} />} title="Subscription & Limits" subtitle="Platform Administration">
                <div style={{ padding: '8px 0 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', marginBottom: 14 }}>
                        <div>
                            <div style={{ fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Platform Control Plane</div>
                            <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>You have unconstrained administrator access across all workspaces and features.</div>
                        </div>
                        <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 700, color: '#34d399', background: 'rgba(52, 211, 153, 0.15)', padding: '3px 8px', borderRadius: 4 }}>
                            PLATFORM ADMIN
                        </span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <Link href="/admin/plans" style={{ textDecoration: 'none' }}>
                            <Btn variant="accent" size="sm">Manage All Plans</Btn>
                        </Link>
                    </div>
                </div>
            </Card>
        );
    }

    return (
        <>
            <Card
                icon={<Shield size={14} />}
                title={isOrgWorkspace ? `Organization Plan (${scopeLabel})` : "Personal Account Plan"}
                subtitle={isOrgWorkspace ? "Team-pooled subscription tier and workspace quotas" : "Your individual developer subscription tier and quota allowances"}
                action={
                    planTier !== 'ENTERPRISE' ? (
                        <Link href="/pricing" style={{ textDecoration: 'none' }}>
                            <Btn variant="accent" size="sm">Change / Upgrade Plan</Btn>
                        </Link>
                    ) : undefined
                }
            >
                <div style={{ padding: '8px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', marginBottom: 16 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{planName}</span>
                                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: planTier === 'PRO' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255, 255, 255, 0.08)', color: planTier === 'PRO' ? '#60a5fa' : 'var(--text-secondary)' }}>
                                    {planTier} ({planAudience})
                                </span>
                            </div>
                            <div style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)' }}>
                                {policy?.plan?.description || (isOrgWorkspace ? 'Multi-seat shared organization workspace.' : 'Standard personal and security researcher plan.')}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontFamily: 'var(--font-sans)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                                {policy?.plan?.price_monthly ? `$${policy.plan.price_monthly}/mo` : '$0/mo'}
                            </div>
                            <div style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>Active Status</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {/* Daily Scans Meter */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {isOrgWorkspace ? 'Organization Daily Scans' : 'Personal Daily Scans'}
                                </span>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                                    {dailyLimit !== null ? `${dailyUsed} / ${dailyLimit} scans used` : `${dailyUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div style={{ height: 6, width: '100%', borderRadius: 3, background: 'var(--bg-surface-3)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${dailyLimit ? dailyPct : 10}%`, background: dailyPct >= 100 ? '#f43f5e' : dailyPct >= 75 ? '#f59e0b' : 'var(--accent-primary)', transition: 'width 0.3s' }} />
                            </div>
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 10, color: 'var(--text-muted)', marginTop: 4, display: 'inline-block' }}>
                                Resets automatically every 24 hours at 00:00 UTC.
                            </span>
                        </div>

                        {/* Monthly Scans Meter */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {isOrgWorkspace ? 'Organization Monthly Scans' : 'Personal Monthly Scans'}
                                </span>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                                    {monthlyLimit !== null ? `${monthlyUsed} / ${monthlyLimit} scans used` : `${monthlyUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div style={{ height: 6, width: '100%', borderRadius: 3, background: 'var(--bg-surface-3)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${monthlyLimit ? monthlyPct : 10}%`, background: monthlyPct >= 100 ? '#f43f5e' : monthlyPct >= 75 ? '#f59e0b' : '#3b82f6', transition: 'width 0.3s' }} />
                            </div>
                        </div>

                        {/* Active Targets Meter */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                                <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {isOrgWorkspace ? 'Organization Target Assets' : 'Personal Target Assets'}
                                </span>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                                    {targetLimit !== null ? `${targetUsed} / ${targetLimit} targets` : `${targetUsed} (Unlimited)`}
                                </span>
                            </div>
                            <div style={{ height: 6, width: '100%', borderRadius: 3, background: 'var(--bg-surface-3)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${targetLimit ? targetPct : 10}%`, background: targetPct >= 100 ? '#f43f5e' : targetPct >= 75 ? '#f59e0b' : '#10b981', transition: 'width 0.3s' }} />
                            </div>
                        </div>
                    </div>
                </div>
            </Card>

            <Card icon={<Shield size={14} />} title="Included Capabilities" subtitle="Features unlocked under your plan">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, padding: '6px 0 10px' }}>
                    {[
                        { name: 'Core Scanning Tools', enabled: true },
                        { name: 'Live HTML Reports', enabled: true },
                        { name: 'PDF Report Export', enabled: Boolean(entitlements['reports.export_pdf'] || entitlements['export_reports'] || planTier !== 'FREE') },
                        { name: 'CSV Data Export', enabled: true },
                        { name: 'AI Findings Remediation', enabled: Boolean(entitlements['ai_features'] || planTier !== 'FREE') },
                        { name: 'Scheduled Automated Scans', enabled: Boolean(entitlements['scheduled_scans'] || planTier !== 'FREE') },
                        { name: 'Bulk Multi-Target Scans', enabled: Boolean(entitlements['bulk_scans'] || planTier === 'ENTERPRISE') },
                    ].map(feat => (
                        <div key={feat.name} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                            <span style={{ color: feat.enabled ? '#10b981' : 'var(--text-muted)', fontSize: 14 }}>
                                {feat.enabled ? '✓' : '✗'}
                            </span>
                            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: feat.enabled ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                                {feat.name}
                            </span>
                        </div>
                    ))}
                </div>
            </Card>
        </>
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

    return (
        <div className="sett-root" style={{ padding: '32px 24px' }}>
            <div style={{ marginBottom: 28, maxWidth: 820 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
                    <h1 style={{ fontFamily: 'var(--font-sans)', margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>Settings</h1>
                    {saving && <span style={{ fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)' }}>saving...</span>}
                </div>
                <p style={{ fontFamily: 'var(--font-sans)', margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Account preferences, profile, and security.</p>
            </div>

            <Tabs value={section} onValueChange={(val) => setSection(val as Section)} className="w-full">
                <div className="sett-grid" style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 24, maxWidth: 820 }}>
                    <TabsList aria-label="Settings navigation" className="sett-nav flex flex-col gap-1 w-full bg-transparent border-none p-0 self-start sticky top-5">
                        <TabsTrigger value="notifications" icon={<Bell size={14} />} className="w-full justify-start py-2.5 px-3">
                            Notifications
                        </TabsTrigger>
                        <TabsTrigger value="plan" icon={<Lightning size={14} />} className="w-full justify-start py-2.5 px-3">
                            Plan & Quotas
                        </TabsTrigger>
                        <TabsTrigger value="profile" icon={<User size={14} />} className="w-full justify-start py-2.5 px-3">
                            Profile
                        </TabsTrigger>
                        <TabsTrigger value="security" icon={<Shield size={14} />} className="w-full justify-start py-2.5 px-3">
                            Security
                        </TabsTrigger>
                        <TabsTrigger value="privacy" icon={<Lock size={14} />} className="w-full justify-start py-2.5 px-3">
                            Privacy
                        </TabsTrigger>
                    </TabsList>

                    <div className="flex flex-col gap-4">
                        <TabsContent value="notifications">
                            <NotificationsSection prefs={prefs} loading={loading} saving={saving} profile={authUser} onToggle={togglePref} onSeverity={setSeverity} onReset={resetPrefs} />
                        </TabsContent>
                        <TabsContent value="plan">
                            <PlanAndQuotasSection />
                        </TabsContent>
                        <TabsContent value="profile">
                            <ProfileSection profile={authUser} onToast={(msg, type) => type === 'success' ? success(msg) : toastError(msg)} />
                        </TabsContent>
                        <TabsContent value="security">
                            <SecuritySection onToast={(msg, type) => type === 'success' ? success(msg) : toastError(msg)} />
                        </TabsContent>
                        <TabsContent value="privacy">
                            <PrivacySection />
                        </TabsContent>
                    </div>
                </div>
            </Tabs>

            <style>{`
                @media (max-width: 639px) {
                    .sett-root { padding: 16px 12px !important; }
                    .sett-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
                    .sett-nav  {
                        position: static !important;
                        flex-direction: row !important;
                        gap: 4px !important;
                        padding-bottom: 4px !important;
                        border-bottom: 1px solid var(--border-default) !important;
                        overflow-x: auto !important;
                    }
                    .sett-nav button { flex-shrink: 0 !important; width: auto !important; padding: 7px 12px !important; font-size: 12px !important; }
                }
            `}</style>
        </div>
    );
}
