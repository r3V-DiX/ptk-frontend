'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronDown, MoreHorizontal, RefreshCw, CheckCircle2, Clock, XCircle, AlertTriangle, Zap, ShieldCheck, User as UserIcon } from 'lucide-react';
import Link from 'next/link';
import { adminService, AdminUser, getAdminUserFullName } from '@/features/admin/services/admin.service';
import { useToast } from '@/contexts/toast-context';

// ─── Status / role config ─────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; colorVar: string }> = {
  ACTIVE:    { label: 'Active',    colorVar: 'var(--admin-success)' },
  INACTIVE:  { label: 'Inactive',  colorVar: 'var(--admin-text-muted)' },
  PENDING:   { label: 'Pending',   colorVar: 'var(--admin-warning)' },
  SUSPENDED: { label: 'Suspended', colorVar: 'var(--admin-error)' },
};

const ROLE_CONFIG: Record<string, { label: string; colorVar: string }> = {
  ADMIN: { label: 'Admin', colorVar: 'var(--admin-accent)' },
  USER:  { label: 'User',  colorVar: 'var(--admin-text-faint)' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, colorVar: 'var(--admin-text-muted)' };
  return (
    <span className="admin-badge" style={{
      background: `color-mix(in srgb, ${cfg.colorVar} 14%, transparent)`,
      color: cfg.colorVar,
    }}>
      {cfg.label}
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CONFIG[role] ?? { label: role, colorVar: 'var(--admin-text-faint)' };
  return (
    <span className="admin-badge" style={{
      background: `color-mix(in srgb, ${cfg.colorVar} 14%, transparent)`,
      color: cfg.colorVar,
    }}>
      {cfg.label}
    </span>
  );
}

// ─── Action dropdown ──────────────────────────────────────────────────────────

function ActionMenu({ user, onStatusChange, onRoleChange }: {
  user: AdminUser;
  onStatusChange: (id: string, status: AdminUser['status']) => Promise<void>;
  onRoleChange:   (id: string, role: AdminUser['role'])     => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  const statusActions = (
    [
      { label: 'Set Active',   status: 'ACTIVE'    as AdminUser['status'], icon: <CheckCircle2 size={13} /> },
      { label: 'Set Inactive', status: 'INACTIVE'  as AdminUser['status'], icon: <Clock size={13} /> },
      { label: 'Set Pending',  status: 'PENDING'   as AdminUser['status'], icon: <AlertTriangle size={13} /> },
      { label: 'Suspend',      status: 'SUSPENDED' as AdminUser['status'], icon: <XCircle size={13} /> },
    ] as { label: string; status: AdminUser['status']; icon: React.ReactNode }[]
  ).filter(a => a.status !== user.status);

  const menuItemStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 'var(--space-sm)',
    width: '100%', padding: '9px 14px', background: 'none', border: 'none',
    cursor: 'pointer', fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)',
    fontFamily: 'var(--font-sans)', textAlign: 'left', transition: 'background var(--transition-fast)',
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(p => !p)}
        className="admin-btn admin-btn-ghost"
        style={{ padding: '4px 6px' }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface)'; }}
      >
        <MoreHorizontal size={15} />
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 'var(--z-raised)' }} />
          <div style={{
            position: 'absolute', right: 0, top: '100%', marginTop: 4,
            zIndex: 'var(--z-overlay)', background: 'var(--admin-surface)',
            border: '1px solid var(--admin-border-ui)', borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--admin-shadow-dropdown)', minWidth: 180, overflow: 'hidden',
          }}>
            {/* Status actions */}
            {statusActions.map(a => {
              const colorVar = STATUS_CONFIG[a.status]?.colorVar ?? 'var(--admin-text-secondary)';
              return (
                <button key={a.status} style={menuItemStyle}
                  onClick={async () => { setOpen(false); await onStatusChange(user.id, a.status); }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
                >
                  <span style={{ color: colorVar }}>{a.icon}</span>
                  {a.label}
                </button>
              );
            })}

            {/* Divider */}
            <div style={{ height: 1, background: 'var(--admin-border)', margin: '4px 0' }} />

            {/* Role toggle */}
            {user.role === 'USER' ? (
              <button style={menuItemStyle}
                onClick={async () => { setOpen(false); await onRoleChange(user.id, 'ADMIN'); }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
              >
                <span style={{ color: 'var(--admin-accent)' }}><ShieldCheck size={13} /></span>
                Promote to Admin
              </button>
            ) : (
              <button style={menuItemStyle}
                onClick={async () => { setOpen(false); await onRoleChange(user.id, 'USER'); }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
              >
                <span style={{ color: 'var(--admin-text-muted)' }}><UserIcon size={13} /></span>
                Demote to User
              </button>
            )}

            {/* Divider */}
            <div style={{ height: 1, background: 'var(--admin-border)', margin: '4px 0' }} />

            {/* Features link */}
            <Link href={`/admin/features?user=${user.id}`} onClick={() => setOpen(false)}
              style={{ ...menuItemStyle, textDecoration: 'none', display: 'flex' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
            >
              <span style={{ color: 'var(--admin-accent)' }}><Zap size={13} /></span>
              Manage Features
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminUsersPage() {
  const [users, setUsers]             = useState<AdminUser[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter]   = useState('');
  const { success, error: showError } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await adminService.listUsers(0, 200));
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStatusChange = async (userId: string, status: AdminUser['status']) => {
    try {
      await adminService.updateStatus(userId, status);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status } : u));
      success(`Status updated to ${status}`);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string } };
      showError(e?.error?.detail ?? 'Failed to update status');
    }
  };

  const handleRoleChange = async (userId: string, role: AdminUser['role']) => {
    try {
      await adminService.updateRole(userId, role);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role } : u));
      success(`Role updated to ${role}`);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string } };
      showError(e?.error?.detail ?? 'Failed to update role');
    }
  };

  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const matchSearch = !q
      || u.email.toLowerCase().includes(q)
      || `${u.firstName} ${u.lastName}`.toLowerCase().includes(q);
    return matchSearch
      && (!statusFilter || u.status === statusFilter)
      && (!roleFilter   || u.role   === roleFilter);
  });

  const formatDate = (d: string) => {
    try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
    catch { return d; }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)', maxWidth: 'var(--content-max-width)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
            Users
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '5px 0 0' }}>
            {filtered.length} of {users.length}
          </p>
        </div>
        <button className="admin-btn admin-btn-ghost" onClick={load}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="admin-filter-bar">
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="admin-input"
            style={{ width: '100%', paddingLeft: 32, boxSizing: 'border-box' }}
          />
        </div>

        {/* Status */}
        <div style={{ position: 'relative' }}>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="admin-select" style={{ minWidth: 120 }}>
            <option value="">All Status</option>
            {Object.entries(STATUS_CONFIG).map(([v, c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
          <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
        </div>

        {/* Role */}
        <div style={{ position: 'relative' }}>
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="admin-select" style={{ minWidth: 110 }}>
            <option value="">All Roles</option>
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
          </select>
          <ChevronDown size={12} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--admin-text-faint)', pointerEvents: 'none' }} />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-sm)', padding: 'var(--space-2xl) 0' }}>
          <div className="admin-spinner" />
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading users…</span>
        </div>
      ) : error ? (
        <div className="admin-card" style={{ padding: 'var(--space-md) var(--space-lg)', borderColor: 'var(--admin-error)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      ) : (
        <div className="admin-card" style={{ overflow: 'hidden' }}>
          {/* Header row */}
          <div className="admin-users-grid admin-table-header">
            <span>User</span>
            <span className="admin-users-hide-md">Email</span>
            <span>Status</span>
            <span className="admin-users-hide-md">Role</span>
            <span className="admin-users-hide-md">Joined</span>
            <span />
          </div>

          {filtered.length === 0 ? (
            <div style={{ padding: 'var(--space-xl) var(--space-lg)', textAlign: 'center', color: 'var(--admin-text-disabled)', fontSize: 'var(--text-sm)' }}>
              No users found
            </div>
          ) : (
            filtered.map(user => {
              const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?';
              return (
                <div
                  key={user.id}
                  className="admin-users-grid"
                  style={{ padding: '12px var(--space-lg)', borderBottom: '1px solid var(--admin-border)', alignItems: 'center', fontSize: 'var(--text-sm)', transition: 'background var(--transition-fast)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: '50%',
                      background: 'var(--admin-accent-subtle)',
                      border: '1px solid color-mix(in srgb, var(--admin-accent) 20%, transparent)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '11px', fontWeight: 700,
                      color: 'var(--admin-accent-text)', flexShrink: 0,
                      letterSpacing: '0.02em',
                    }}>
                      {initials}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ color: 'var(--admin-text-primary)', fontWeight: 'var(--font-semibold)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 'var(--text-sm)' }}>
                        {getAdminUserFullName(user)}
                      </div>
                      <div className="admin-users-hide-md" style={{ color: 'var(--admin-text-faint)', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>
                        {user.email}
                      </div>
                    </div>
                  </div>
                  <span className="admin-users-hide-md" style={{ color: 'var(--admin-text-muted)', fontSize: 'var(--text-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.email}
                  </span>
                  <div><StatusBadge status={user.status} /></div>
                  <div className="admin-users-hide-md"><RoleBadge role={user.role} /></div>
                  <span className="admin-users-hide-md" style={{ color: 'var(--admin-text-faint)', fontSize: 'var(--text-sm)' }}>{formatDate(user.createdAt)}</span>
                  <ActionMenu user={user} onStatusChange={handleStatusChange} onRoleChange={handleRoleChange} />
                </div>
              );
            })
          )}
        </div>
      )}

    </div>
  );
}
