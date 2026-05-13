// Path: src/app/dashboard/admin/page.tsx
'use client';
import React, { useState } from 'react';
import { Users, ShieldAlert, UserCheck, UserX } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useAdminUsers } from '@/features/admin/hooks/use-admin-users';
import { AdminUser, getAdminUserFullName } from '@/features/admin/services/admin.service';
import { AdminUsersTable } from './admin-users-table';
import { FeatureAccessSection } from './admin-feature-access';
import { ToolsSection } from './admin-tools';
import { SeverityRulesSection } from './admin-severity-rules';

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ msg, type, onDone }: { msg: string; type: 'success' | 'error'; onDone: () => void }) {
  React.useEffect(() => {
    const t = setTimeout(onDone, 3500);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="fixed bottom-6 right-6 px-5 py-3 rounded-md text-sm font-medium z-50 flex items-center gap-2"
      style={{ backgroundColor: type === 'success' ? 'var(--accent-subtle)' : 'var(--status-error-bg)', border: `1px solid ${type === 'success' ? 'var(--accent-border)' : 'var(--danger-border)'}`, color: type === 'success' ? 'var(--accent-primary)' : 'var(--danger)', boxShadow: 'var(--shadow-lg)' }}>
      {type === 'success' ? '✓' : '✗'} {msg}
    </div>
  );
}

// ── Confirm Modal ─────────────────────────────────────────────────────────────
function ConfirmModal({ title, message, confirmLabel, danger, loading, onConfirm, onCancel }: {
  title: string; message: string; confirmLabel: string; danger?: boolean; loading: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg-overlay)', backdropFilter: 'blur(4px)' }} onClick={onCancel}>
      <div className="w-full max-w-sm rounded-lg" onClick={e => e.stopPropagation()}
        style={{ backgroundColor: 'var(--bg-card)', border: `1px solid ${danger ? 'var(--danger-border)' : 'var(--border-default)'}`, boxShadow: 'var(--shadow-xl)' }}>
        <div className="px-6 py-4" style={{ borderBottom: `1px solid ${danger ? 'var(--danger-border)' : 'var(--border-default)'}` }}>
          <p className="text-sm font-semibold" style={{ color: danger ? 'var(--danger)' : 'var(--text-primary)' }}>{title}</p>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{message}</p>
        </div>
        <div className="px-6 py-4 flex items-center justify-end gap-3" style={{ borderTop: '1px solid var(--border-default)' }}>
          <button onClick={onCancel} disabled={loading} className="px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50"
            style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>Cancel</button>
          <button onClick={onConfirm} disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold disabled:opacity-40"
            style={{ color: '#fff', backgroundColor: danger ? 'var(--danger)' : 'var(--accent-primary)' }}>
            {loading && <span className="w-3.5 h-3.5 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#fff', borderTopColor: 'transparent' }} />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const { users, loading, error: fetchError, updateUserRole, updateUserStatus, deleteUser } = useAdminUsers();

  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'ADMIN' | 'USER'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'ACTIVE' | 'INACTIVE'>('all');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => setToast({ msg, type });

  type ConfirmState = { title: string; message: string; confirmLabel: string; danger?: boolean; loading: boolean; action: () => Promise<void> };
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);

  const runConfirm = async () => {
    if (!confirm) return;
    setConfirm(c => c ? { ...c, loading: true } : null);
    await confirm.action();
    setConfirm(null);
  };

  const handleRoleChange = (u: AdminUser) => {
    const newRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
    const fullName = getAdminUserFullName(u);
    setConfirm({
      title: newRole === 'ADMIN' ? 'Promote to Admin' : 'Demote to User',
      message: `Change ${fullName}'s role from "${u.role}" to "${newRole}"?`,
      confirmLabel: newRole === 'ADMIN' ? 'Promote' : 'Demote',
      loading: false,
      action: async () => {
        const res = await updateUserRole(u.id, newRole as 'USER' | 'ADMIN');
        res.success ? showToast(`${fullName} is now ${newRole}`) : showToast(res.error ?? 'Failed', 'error');
      },
    });
  };

  const handleStatusToggle = (u: AdminUser) => {
    const next = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const fullName = getAdminUserFullName(u);
    setConfirm({
      title: next === 'ACTIVE' ? 'Activate User' : 'Deactivate User',
      message: `${next === 'ACTIVE' ? 'Activate' : 'Deactivate'} account for ${fullName}?`,
      confirmLabel: next === 'ACTIVE' ? 'Activate' : 'Deactivate',
      danger: next !== 'ACTIVE', loading: false,
      action: async () => {
        const res = await updateUserStatus(u.id, next as AdminUser['status']);
        res.success ? showToast(`${fullName} ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`) : showToast(res.error ?? 'Failed', 'error');
      },
    });
  };

  const handleDelete = (u: AdminUser) => {
    const fullName = getAdminUserFullName(u);
    setConfirm({
      title: 'Delete User',
      message: `Permanently delete ${fullName} (${u.email})? All their scans and findings will be deleted. This cannot be undone.`,
      confirmLabel: 'Delete', danger: true, loading: false,
      action: async () => {
        const res = await deleteUser(u.id);
        res.success ? showToast(`${fullName} deleted`) : showToast(res.error ?? 'Failed', 'error');
      },
    });
  };

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const fullName = getAdminUserFullName(u).toLowerCase();
    return (!q || fullName.includes(q) || u.email.toLowerCase().includes(q))
      && (filterRole === 'all' || u.role === filterRole)
      && (filterStatus === 'all' || u.status === filterStatus);
  });

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === 'ADMIN').length,
    active: users.filter(u => u.status === 'ACTIVE').length,
    inactive: users.filter(u => u.status !== 'ACTIVE').length,
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-40 gap-3">
      <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent-primary)' }} />
      <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading users...</span>
    </div>
  );

  if (fetchError) return (
    <div className="flex flex-col items-center justify-center py-40 gap-3">
      <p className="text-sm" style={{ color: 'var(--danger)' }}>{fetchError}</p>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Make sure you have admin privileges and the API is reachable.</p>
    </div>
  );

  return (
    <div className="p-6 space-y-5 max-w-6xl">

      {/* Header */}
      <div className="rounded-lg overflow-hidden"
        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-primary-hover))' }} />
        <div className="px-6 py-5 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>User Management</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>Manage roles, statuses, and accounts across the platform</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {([
              { label: 'Total', value: stats.total, icon: Users, color: 'var(--text-secondary)' },
              { label: 'Admins', value: stats.admins, icon: ShieldAlert, color: 'var(--status-warning)' },
              { label: 'Active', value: stats.active, icon: UserCheck, color: 'var(--status-success)' },
              { label: 'Inactive', value: stats.inactive, icon: UserX, color: 'var(--danger)' },
            ] as const).map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg"
                style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }}>
                <Icon size={14} color={color} />
                <div>
                  <div className="text-base font-bold leading-none" style={{ color }}>{value}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 px-5 py-3.5 rounded-lg"
        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)' }}>
        <div className="relative flex-1 min-w-48">
          <input type="text" placeholder="Search by name or email..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full"
            style={{ padding: '8px 12px', fontSize: 13, backgroundColor: 'var(--bg-input)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', borderRadius: 'var(--radius-md)', outline: 'none', transition: 'border-color 0.15s' }}
            onFocus={e => { e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; }} />
        </div>
        <div className="flex items-center gap-1">
          {(['all', 'ADMIN', 'USER'] as const).map(v => (
            <button key={v} onClick={() => setFilterRole(v)} className="px-3 py-1.5 rounded-md text-xs font-medium"
              style={{ color: filterRole === v ? 'var(--accent-primary)' : 'var(--text-muted)', backgroundColor: filterRole === v ? 'var(--accent-subtle)' : 'transparent', border: `1px solid ${filterRole === v ? 'var(--accent-border)' : 'var(--border-default)'}`, transition: 'all 0.15s' }}>
              {v === 'all' ? 'All Roles' : v}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {(['all', 'ACTIVE', 'INACTIVE'] as const).map(v => (
            <button key={v} onClick={() => setFilterStatus(v)} className="px-3 py-1.5 rounded-md text-xs font-medium"
              style={{ color: filterStatus === v ? (v === 'INACTIVE' ? 'var(--danger)' : 'var(--accent-primary)') : 'var(--text-muted)', backgroundColor: filterStatus === v ? (v === 'INACTIVE' ? 'var(--status-error-bg)' : 'var(--accent-subtle)') : 'transparent', border: `1px solid ${filterStatus === v ? (v === 'INACTIVE' ? 'var(--danger-border)' : 'var(--accent-border)') : 'var(--border-default)'}`, transition: 'all 0.15s' }}>
              {v === 'all' ? 'All Status' : v}
            </button>
          ))}
        </div>
        <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>{filtered.length} of {users.length} users</span>
      </div>

      {/* Users Table */}
      <AdminUsersTable users={filtered} allCount={users.length} currentUserId={currentUser?.id ?? ''}
        onRoleChange={handleRoleChange} onStatusToggle={handleStatusToggle} onDelete={handleDelete} />

      {/* Feature Access */}
      <FeatureAccessSection users={users.filter(u => u.role !== 'ADMIN')} />

      {/* Tools Management */}
      <ToolsSection />

      {/* Severity Rules */}
      <SeverityRulesSection />

      {confirm && (
        <ConfirmModal title={confirm.title} message={confirm.message} confirmLabel={confirm.confirmLabel}
          danger={confirm.danger} loading={confirm.loading} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />
      )}
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}
