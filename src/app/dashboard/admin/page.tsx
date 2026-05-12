// Path: src/app/dashboard/admin/page.tsx

'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useAdminUsers } from '@/features/admin/hooks/use-admin-users';
import { AdminUser, getAdminUserFullName } from '@/features/admin/services/admin.service';
import { formatDate } from '@/features/findings/services/findings.service';
import ptkClient from '@/lib/api/client';
import { MoreHorizontal, ShieldCheck, ShieldOff, UserMinus, ChevronUp, ChevronDown, Trash2, Users, UserCheck, UserX, ShieldAlert } from 'lucide-react';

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

// ── Badges ────────────────────────────────────────────────────────────────────
function RoleBadge({ role }: { role: string }) {
  const isAdmin = role === 'ADMIN';
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
      style={{ color: isAdmin ? 'var(--status-warning)' : 'var(--text-muted)', backgroundColor: isAdmin ? 'var(--status-warning-bg)' : 'var(--bg-elevated)', border: `1px solid ${isAdmin ? 'var(--warning-border)' : 'var(--border-default)'}` }}>
      {isAdmin && <ShieldAlert size={11} />}
      {role}
    </span>
  );
}

function StatusBadge({ status }: { status: AdminUser['status'] }) {
  const isActive = status === 'ACTIVE';
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
      style={{ color: isActive ? 'var(--status-success)' : 'var(--danger)', backgroundColor: isActive ? 'var(--status-success-bg)' : 'var(--status-error-bg)', border: `1px solid ${isActive ? 'var(--success-border)' : 'var(--danger-border)'}` }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: isActive ? 'var(--status-success)' : 'var(--danger)' }} />
      {status}
    </span>
  );
}

// ── User Actions Menu (dynamic positioning) ──────────────────────────────────
function UserActionsMenu({ user, currentUserId, onRoleChange, onStatusToggle, onDelete }: {
  user: AdminUser; currentUserId: string;
  onRoleChange: (u: AdminUser) => void;
  onStatusToggle: (u: AdminUser) => void;
  onDelete: (u: AdminUser) => void;
}) {
  const [open, setOpen] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isSelf = user.id === currentUserId;

  useEffect(() => {
    if (open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setDropUp(spaceBelow < 200);
    }
  }, [open]);

  const itemStyle = (color: string): React.CSSProperties => ({
    width: '100%', textAlign: 'left',
    padding: '9px 14px', fontSize: 13, fontWeight: 500,
    background: 'none', border: 'none',
    cursor: isSelf ? 'not-allowed' : 'pointer',
    opacity: isSelf ? 0.35 : 1,
    color,
    display: 'flex', alignItems: 'center', gap: 8,
    transition: 'background 0.12s',
  });

  return (
    <div className="relative">
      <button ref={btnRef} onClick={() => setOpen(v => !v)}
        className="w-8 h-8 rounded-md flex items-center justify-center"
        style={{ color: 'var(--text-muted)', border: '1px solid var(--border-default)', backgroundColor: 'transparent', transition: 'all 0.12s' }}
        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.backgroundColor = 'transparent'; }}>
        <MoreHorizontal size={14} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 w-52 rounded-lg overflow-hidden"
            style={{
              ...(dropUp ? { bottom: '100%', marginBottom: 4 } : { top: '100%', marginTop: 4 }),
              backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-dropdown)',
            }}>
            <div style={{ padding: '4px' }}>
              <button disabled={isSelf} style={itemStyle('var(--text-secondary)')}
                onClick={() => { setOpen(false); onRoleChange(user); }}
                onMouseEnter={e => { if (!isSelf) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                {user.role === 'ADMIN' ? <><ChevronDown size={13} /> Demote to User</> : <><ChevronUp size={13} /> Promote to Admin</>}
              </button>
              <button disabled={isSelf} style={itemStyle(user.status === 'ACTIVE' ? 'var(--status-warning)' : 'var(--status-success)')}
                onClick={() => { setOpen(false); onStatusToggle(user); }}
                onMouseEnter={e => { if (!isSelf) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                {user.status === 'ACTIVE' ? <><ShieldOff size={13} /> Deactivate</> : <><ShieldCheck size={13} /> Activate</>}
              </button>
              <div style={{ height: 1, backgroundColor: 'var(--border-default)', margin: '4px 0' }} />
              <button disabled={isSelf} style={itemStyle('var(--danger)')}
                onClick={() => { setOpen(false); onDelete(user); }}
                onMouseEnter={e => { if (!isSelf) e.currentTarget.style.backgroundColor = 'var(--status-error-bg)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                <Trash2 size={13} /> Delete User
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Feature Access Section ───────────────────────────────────────────────────

interface UserFeatureRow {
  user_id: string;
  email: string;
  first_name: string;
  last_name: string;
  features_enabled: string[];
}

function FeatureAccessSection({ users }: { users: AdminUser[] }) {
  const [rows, setRows] = useState<UserFeatureRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);

  const fetchFeatures = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await ptkClient.get('/api/v1/admin/users/');
      const data = res.data;
      setRows(Array.isArray(data) ? data : (data?.data ?? data?.users ?? []));
    } catch {
      setError('Failed to load feature access data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchFeatures(); }, [fetchFeatures]);

  const toggleFeature = async (userId: string, feature: string, currentFeatures: string[]) => {
    setToggling(`${userId}-${feature}`);
    try {
      const hasFeature = currentFeatures.includes(feature);
      if (hasFeature) {
        await ptkClient.delete(`/api/v1/admin/users/${userId}/features/${feature}`);
      } else {
        await ptkClient.post(`/api/v1/admin/users/${userId}/features`, {
          features: [...currentFeatures, feature],
        });
      }
      await fetchFeatures();
    } catch {
      setError('Failed to update feature.');
    } finally {
      setToggling(null);
    }
  };

  const thStyle: React.CSSProperties = {
    padding: '12px 16px', fontSize: 11, fontWeight: 600,
    letterSpacing: '0.05em', textTransform: 'uppercase',
    color: 'var(--text-muted)', textAlign: 'left',
    borderBottom: '1px solid var(--border-default)',
    backgroundColor: 'var(--bg-elevated)',
  };

  const tdStyle: React.CSSProperties = {
    padding: '14px 16px', fontSize: 13,
    color: 'var(--text-secondary)',
    borderBottom: '1px solid var(--border-subtle)',
    verticalAlign: 'middle',
  };

  if (loading) {
    return (
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Feature Access</span>
        </div>
        <div className="flex items-center justify-center py-12 gap-3">
          <div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
            style={{ borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent-primary)' }} />
          <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading feature data...</span>
        </div>
      </div>
    );
  }

  if (error && rows.length === 0) {
    return (
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border-default)' }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Feature Access</span>
        </div>
        <div className="flex flex-col items-center justify-center py-12 gap-2">
          <p className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>
          <button onClick={fetchFeatures} className="text-sm px-4 py-1.5 rounded-md font-medium"
            style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-default)' }}>
        <div>
          <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>Feature Access</span>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>Control which users can access Clients and Engagements modules</p>
        </div>
      </div>

      {error && (
        <div className="px-6 py-2" style={{ backgroundColor: 'var(--status-error-bg)', borderBottom: '1px solid var(--danger-border)' }}>
          <span className="text-sm" style={{ color: 'var(--danger)' }}>{error}</span>
        </div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={thStyle}>User</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Clients Access</th>
            <th style={{ ...thStyle, textAlign: 'center' }}>Engagements Access</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => {
            const featureRow = rows.find(r => r.user_id === u.id);
            const featuresEnabled = featureRow?.features_enabled ?? [];
            const name = getAdminUserFullName(u);
            const hasClients = featuresEnabled.includes('clients');
            const hasEngagements = featuresEnabled.includes('engagements');

            return (
              <tr key={u.id}>
                <td style={tdStyle}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{u.email}</div>
                  </div>
                </td>
                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <FeatureToggle
                    enabled={hasClients}
                    loading={toggling === `${u.id}-clients`}
                    onToggle={() => toggleFeature(u.id, 'clients', featuresEnabled)}
                  />
                </td>
                <td style={{ ...tdStyle, textAlign: 'center' }}>
                  <FeatureToggle
                    enabled={hasEngagements}
                    loading={toggling === `${u.id}-engagements`}
                    onToggle={() => toggleFeature(u.id, 'engagements', featuresEnabled)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FeatureToggle({ enabled, loading, onToggle }: { enabled: boolean; loading: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      disabled={loading}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '6px 14px', fontSize: 12, fontWeight: 500,
        borderRadius: 'var(--radius-md)',
        cursor: loading ? 'not-allowed' : 'pointer',
        opacity: loading ? 0.5 : 1,
        transition: 'all 0.15s',
        backgroundColor: enabled ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
        border: `1px solid ${enabled ? 'var(--success-border)' : 'var(--border-default)'}`,
        color: enabled ? 'var(--status-success)' : 'var(--text-muted)',
      }}
    >
      <span style={{
        width: 8, height: 8, borderRadius: '50%',
        backgroundColor: enabled ? 'var(--status-success)' : 'var(--border-default)',
        transition: 'background-color 0.15s',
      }} />
      {enabled ? 'Enabled' : 'Disabled'}
    </button>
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
      danger: next !== 'ACTIVE',
      loading: false,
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
      confirmLabel: 'Delete',
      danger: true,
      loading: false,
      action: async () => {
        const res = await deleteUser(u.id);
        res.success ? showToast(`${fullName} deleted`) : showToast(res.error ?? 'Failed', 'error');
      },
    });
  };

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const fullName = getAdminUserFullName(u).toLowerCase();
    const matchSearch = !q || fullName.includes(q) || u.email.toLowerCase().includes(q);
    const matchRole = filterRole === 'all' || u.role === filterRole;
    const matchStatus = filterStatus === 'all' || u.status === filterStatus;
    return matchSearch && matchRole && matchStatus;
  });

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === 'ADMIN').length,
    active: users.filter(u => u.status === 'ACTIVE').length,
    inactive: users.filter(u => u.status !== 'ACTIVE').length,
  };

  const COL = 'minmax(160px,1fr) minmax(180px,1fr) 90px 100px 110px 60px';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-3">
        <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: 'var(--border-strong)', borderTopColor: 'var(--accent-primary)' }} />
        <span className="text-sm" style={{ color: 'var(--text-muted)' }}>Loading users...</span>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="flex flex-col items-center justify-center py-40 gap-3">
        <p className="text-sm" style={{ color: 'var(--danger)' }}>{fetchError}</p>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Make sure you have admin privileges and the API is reachable.</p>
      </div>
    );
  }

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
            onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; }}
          />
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

      {/* Table */}
      <div className="rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="grid items-center px-5 py-3 text-xs uppercase tracking-wide font-semibold"
          style={{ gridTemplateColumns: COL, gap: 12, borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}>
          <span>User</span><span>Email</span><span>Role</span><span>Status</span><span>Joined</span><span style={{ textAlign: 'right' }}>Actions</span>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              {users.length === 0 ? 'No users returned — check API connectivity or admin privileges' : 'No users match your filters'}
            </p>
          </div>
        ) : (
          filtered.map((u, i) => {
            const isSelf = u.id === currentUser?.id;
            const fullName = getAdminUserFullName(u);
            return (
              <div key={u.id} className="grid items-center px-5 py-3.5"
                style={{ gridTemplateColumns: COL, gap: 12, borderBottom: i < filtered.length - 1 ? '1px solid var(--border-subtle)' : 'none', backgroundColor: isSelf ? 'var(--accent-subtle)' : 'transparent', transition: 'background-color 0.12s' }}
                onMouseEnter={e => { if (!isSelf) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = isSelf ? 'var(--accent-subtle)' : 'transparent'; }}>

                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-md flex items-center justify-center text-xs font-semibold flex-shrink-0"
                    style={{ backgroundColor: isSelf ? 'var(--accent-subtle)' : 'var(--bg-elevated)', border: `1px solid ${isSelf ? 'var(--accent-border)' : 'var(--border-default)'}`, color: isSelf ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                    {(u.firstName ?? u.email).charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {fullName}
                      {isSelf && (
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-md"
                          style={{ color: 'var(--accent-primary)', border: '1px solid var(--accent-border)', backgroundColor: 'var(--accent-subtle)' }}>you</span>
                      )}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {u.isEmailVerified ? '✓ verified' : '⚠ unverified'}
                    </p>
                  </div>
                </div>

                <p className="text-xs truncate" style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{u.email}</p>
                <RoleBadge role={u.role} />
                <StatusBadge status={u.status} />
                <p className="text-xs whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>{formatDate(u.createdAt, true)}</p>
                <div className="flex justify-end">
                  <UserActionsMenu user={u} currentUserId={currentUser?.id ?? ''}
                    onRoleChange={handleRoleChange} onStatusToggle={handleStatusToggle} onDelete={handleDelete} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Feature Access */}
      <FeatureAccessSection users={users.filter(u => u.role !== 'ADMIN')} />

      {confirm && (
        <ConfirmModal title={confirm.title} message={confirm.message} confirmLabel={confirm.confirmLabel}
          danger={confirm.danger} loading={confirm.loading} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />
      )}
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}