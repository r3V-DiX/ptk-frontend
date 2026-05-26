'use client';
// src/app/dashboard/admin/page.tsx

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Users, ShieldAlert, UserCheck, UserX,
    ScanLine, CalendarClock, Wrench, Shield,
    Activity, TrendingUp, Clock, CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useAdminUsers } from '@/features/admin/hooks/use-admin-users';
import { AdminUser, AdminStats, adminService, getAdminUserFullName } from '@/features/admin/services/admin.service';
import { AdminUsersTable } from './admin-users-table';
import { FeatureAccessSection } from './admin-feature-access';
import { ToolsSection } from './admin-tools';
import { SeverityRulesSection } from './admin-severity-rules';
import { AdminScansTable } from './admin-scans-table';
import { AdminScheduledTable } from './admin-scheduled-table';

// ── Shared UI ─────────────────────────────────────────────────────────────────

function Toast({ msg, type, onDone }: { msg: string; type: 'success' | 'error'; onDone: () => void }) {
    React.useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, [onDone]);
    return (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 50, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 'var(--radius-md)', fontSize: 13, fontWeight: 500, boxShadow: 'var(--shadow-lg)', backgroundColor: type === 'success' ? 'var(--accent-subtle)' : 'var(--status-error-bg)', border: `1px solid ${type === 'success' ? 'var(--accent-border)' : 'var(--danger-border)'}`, color: type === 'success' ? 'var(--accent-primary)' : 'var(--danger)' }}>
            {type === 'success' ? <CheckCircle2 size={14} /> : '✗'} {msg}
        </div>
    );
}

function ConfirmModal({ title, message, confirmLabel, danger, loading, onConfirm, onCancel }: {
    title: string; message: string; confirmLabel: string; danger?: boolean; loading: boolean;
    onConfirm: () => void; onCancel: () => void;
}) {
    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }} onClick={onCancel}>
            <div style={{ width: '100%', maxWidth: 400, borderRadius: 'var(--radius-lg)', backgroundColor: 'var(--bg-card)', border: `1px solid ${danger ? 'var(--danger-border)' : 'var(--border-default)'}`, boxShadow: 'var(--shadow-xl)' }} onClick={e => e.stopPropagation()}>
                <div style={{ padding: '16px 20px', borderBottom: `1px solid ${danger ? 'var(--danger-border)' : 'var(--border-default)'}` }}>
                    <p style={{ fontSize: 14, fontWeight: 600, color: danger ? 'var(--danger)' : 'var(--text-primary)', margin: 0 }}>{title}</p>
                </div>
                <div style={{ padding: '16px 20px' }}>
                    <p style={{ fontSize: 13, lineHeight: 1.6, color: 'var(--text-secondary)', margin: 0 }}>{message}</p>
                </div>
                <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-default)', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button onClick={onCancel} disabled={loading} style={{ padding: '7px 16px', fontSize: 13, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>Cancel</button>
                    <button onClick={onConfirm} disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 13, fontWeight: 600, borderRadius: 'var(--radius-md)', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1, color: '#fff', backgroundColor: danger ? 'var(--danger)' : 'var(--accent-primary)', border: 'none' }}>
                        {loading && <span style={{ width: 13, height: 13, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'adm-spin 0.7s linear infinite', flexShrink: 0 }} />}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Stats Bar ─────────────────────────────────────────────────────────────────

function StatsBar({ users, stats }: { users: AdminUser[]; stats: AdminStats | null }) {
    const cards = [
        { label: 'Total Users',      value: users.length,             icon: Users,         color: 'var(--text-secondary)' },
        { label: 'Total Scans',      value: stats?.total_scans ?? '—', icon: ScanLine,       color: 'var(--accent-primary)' },
        { label: 'Running Now',      value: stats?.running_scans ?? '—', icon: Activity,     color: 'var(--status-warning)' },
        { label: 'Completed',        value: stats?.completed_scans ?? '—', icon: CheckCircle2, color: 'var(--status-success)' },
        { label: 'Scheduled Active', value: stats ? `${stats.active_scheduled}/${stats.total_scheduled}` : '—', icon: CalendarClock, color: 'var(--accent-primary)' },
    ] as const;

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {cards.map(({ label, value, icon: Icon, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={16} color={color} />
                    </div>
                    <div>
                        <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0, lineHeight: 1 }}>{value}</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0', whiteSpace: 'nowrap' }}>{label}</p>
                    </div>
                </div>
            ))}
        </div>
    );
}

// ── Tab bar ───────────────────────────────────────────────────────────────────

type Tab = 'users' | 'scans' | 'scheduled' | 'tools' | 'features' | 'severity';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'users',    label: 'Users',          icon: Users },
    { id: 'scans',    label: 'All Scans',      icon: ScanLine },
    { id: 'scheduled',label: 'Scheduled',      icon: CalendarClock },
    { id: 'tools',    label: 'Tools',          icon: Wrench },
    { id: 'features', label: 'Feature Access', icon: Shield },
    { id: 'severity', label: 'Severity Rules', icon: ShieldAlert },
];

// ── Users tab ─────────────────────────────────────────────────────────────────

function UsersTab({ users, currentUserId, onRoleChange, onStatusToggle, onDelete }: {
    users: AdminUser[]; currentUserId: string;
    onRoleChange: (u: AdminUser) => void;
    onStatusToggle: (u: AdminUser) => void;
    onDelete: (u: AdminUser) => void;
}) {
    const [search, setSearch]       = useState('');
    const [filterRole, setFilterRole]     = useState<'all' | 'ADMIN' | 'USER'>('all');
    const [filterStatus, setFilterStatus] = useState<'all' | 'ACTIVE' | 'INACTIVE'>('all');

    const filtered = users.filter(u => {
        const q = search.toLowerCase();
        const name = getAdminUserFullName(u).toLowerCase();
        return (!q || name.includes(q) || u.email.toLowerCase().includes(q))
            && (filterRole === 'all' || u.role === filterRole)
            && (filterStatus === 'all' || u.status === filterStatus);
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* User filters */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
                <div style={{ position: 'relative', flex: '1 1 200px', minWidth: 0 }}>
                    <input type="text" placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', fontSize: 13, backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none', boxSizing: 'border-box' }}
                        onFocus={e => e.currentTarget.style.borderColor = 'var(--border-focus)'}
                        onBlur={e => e.currentTarget.style.borderColor = 'var(--border-default)'} />
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                    {(['all', 'ADMIN', 'USER'] as const).map(v => (
                        <button key={v} onClick={() => setFilterRole(v)} style={{ padding: '6px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', border: `1px solid ${filterRole === v ? 'var(--accent-border)' : 'var(--border-default)'}`, backgroundColor: filterRole === v ? 'var(--accent-subtle)' : 'var(--bg-elevated)', color: filterRole === v ? 'var(--accent-primary)' : 'var(--text-muted)', transition: 'all 0.12s' }}>
                            {v === 'all' ? 'All Roles' : v}
                        </button>
                    ))}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                    {(['all', 'ACTIVE', 'INACTIVE'] as const).map(v => (
                        <button key={v} onClick={() => setFilterStatus(v)} style={{ padding: '6px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-md)', cursor: 'pointer', border: `1px solid ${filterStatus === v ? (v === 'INACTIVE' ? 'var(--danger-border)' : 'var(--accent-border)') : 'var(--border-default)'}`, backgroundColor: filterStatus === v ? (v === 'INACTIVE' ? 'var(--status-error-bg)' : 'var(--accent-subtle)') : 'var(--bg-elevated)', color: filterStatus === v ? (v === 'INACTIVE' ? 'var(--danger)' : 'var(--accent-primary)') : 'var(--text-muted)', transition: 'all 0.12s' }}>
                            {v === 'all' ? 'All Status' : v}
                        </button>
                    ))}
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>{filtered.length} of {users.length}</span>
            </div>

            <AdminUsersTable users={filtered} allCount={users.length} currentUserId={currentUserId}
                onRoleChange={onRoleChange} onStatusToggle={onStatusToggle} onDelete={onDelete} />
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminPage() {
    const { user: currentUser } = useAuth();
    const { users, loading, error: fetchError, updateUserRole, updateUserStatus, deleteUser } = useAdminUsers();

    const [activeTab, setActiveTab] = useState<Tab>('users');
    const [stats, setStats]         = useState<AdminStats | null>(null);
    const [toast, setToast]         = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
    const showToast = (msg: string, type: 'success' | 'error' = 'success') => setToast({ msg, type });

    type ConfirmState = { title: string; message: string; confirmLabel: string; danger?: boolean; loading: boolean; action: () => Promise<void> };
    const [confirm, setConfirm] = useState<ConfirmState | null>(null);

    useEffect(() => {
        adminService.getStats().then(setStats).catch(() => {});
    }, []);

    const runConfirm = async () => {
        if (!confirm) return;
        setConfirm(c => c ? { ...c, loading: true } : null);
        await confirm.action();
        setConfirm(null);
    };

    const handleRoleChange = (u: AdminUser) => {
        const newRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
        const name = getAdminUserFullName(u);
        setConfirm({ title: newRole === 'ADMIN' ? 'Promote to Admin' : 'Demote to User', message: `Change ${name}'s role from "${u.role}" to "${newRole}"?`, confirmLabel: newRole === 'ADMIN' ? 'Promote' : 'Demote', loading: false,
            action: async () => {
                const res = await updateUserRole(u.id, newRole as 'USER' | 'ADMIN');
                res.success ? showToast(`${name} is now ${newRole}`) : showToast(res.error ?? 'Failed', 'error');
            },
        });
    };

    const handleStatusToggle = (u: AdminUser) => {
        const next = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        const name = getAdminUserFullName(u);
        setConfirm({ title: next === 'ACTIVE' ? 'Activate User' : 'Deactivate User', message: `${next === 'ACTIVE' ? 'Activate' : 'Deactivate'} account for ${name}?`, confirmLabel: next === 'ACTIVE' ? 'Activate' : 'Deactivate', danger: next !== 'ACTIVE', loading: false,
            action: async () => {
                const res = await updateUserStatus(u.id, next as AdminUser['status']);
                res.success ? showToast(`${name} ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`) : showToast(res.error ?? 'Failed', 'error');
            },
        });
    };

    const handleDelete = (u: AdminUser) => {
        const name = getAdminUserFullName(u);
        setConfirm({ title: 'Delete User', message: `Permanently delete ${name} (${u.email})? All their scans and findings will be deleted.`, confirmLabel: 'Delete', danger: true, loading: false,
            action: async () => {
                const res = await deleteUser(u.id);
                res.success ? showToast(`${name} deleted`) : showToast(res.error ?? 'Failed', 'error');
            },
        });
    };

    if (loading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            <div style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'adm-spin 0.7s linear infinite' }} />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading admin panel…</span>
        </div>
    );

    if (fetchError) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 8 }}>
            <p style={{ fontSize: 14, color: 'var(--danger)', margin: 0 }}>{fetchError}</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Make sure you have admin privileges and the API is reachable.</p>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 40 }}>

            {/* Page header */}
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
                <div style={{ height: 3, background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-primary-hover))' }} />
                <div style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-md)', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <ShieldAlert size={18} color="var(--accent-primary)" />
                        </div>
                        <div>
                            <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Admin Panel</h1>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, marginTop: 2 }}>Manage users, scans, scheduled jobs, tools and platform settings</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats bar */}
            <StatsBar users={users} stats={stats} />

            {/* Tab navigation */}
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <div style={{ display: 'flex', borderBottom: '1px solid var(--border-default)', overflowX: 'auto' }}>
                    {TABS.map(({ id, label, icon: Icon }) => {
                        const active = activeTab === id;
                        return (
                            <button key={id} onClick={() => setActiveTab(id)}
                                style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '13px 18px', fontSize: 13, fontWeight: active ? 600 : 400, whiteSpace: 'nowrap', cursor: 'pointer', border: 'none', borderBottom: `2px solid ${active ? 'var(--accent-primary)' : 'transparent'}`, backgroundColor: active ? 'var(--accent-subtle)' : 'transparent', color: active ? 'var(--accent-primary)' : 'var(--text-muted)', transition: 'all 0.15s', marginBottom: -1 }}
                                onMouseEnter={e => { if (!active) { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; } }}
                                onMouseLeave={e => { if (!active) { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.backgroundColor = 'transparent'; } }}>
                                <Icon size={14} />
                                {label}
                            </button>
                        );
                    })}
                </div>

                {/* Tab content */}
                <div style={{ padding: 20 }}>
                    {activeTab === 'users' && (
                        <UsersTab users={users} currentUserId={currentUser?.id ?? ''}
                            onRoleChange={handleRoleChange} onStatusToggle={handleStatusToggle} onDelete={handleDelete} />
                    )}
                    {activeTab === 'scans' && <AdminScansTable />}
                    {activeTab === 'scheduled' && <AdminScheduledTable />}
                    {activeTab === 'tools' && <ToolsSection />}
                    {activeTab === 'features' && <FeatureAccessSection users={users.filter(u => u.role !== 'ADMIN')} />}
                    {activeTab === 'severity' && <SeverityRulesSection />}
                </div>
            </div>

            {confirm && (
                <ConfirmModal title={confirm.title} message={confirm.message} confirmLabel={confirm.confirmLabel}
                    danger={confirm.danger} loading={confirm.loading} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />
            )}
            {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}

            <style>{`@keyframes adm-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
