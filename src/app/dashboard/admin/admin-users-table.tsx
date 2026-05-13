// Path: src/app/dashboard/admin/admin-users-table.tsx
'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  MoreHorizontal, ShieldCheck, ShieldOff,
  ChevronUp, ChevronDown, Trash2, ShieldAlert,
} from 'lucide-react';
import { AdminUser, getAdminUserFullName } from '@/features/admin/services/admin.service';
import { formatDate } from '@/features/findings/services/findings.service';

export function RoleBadge({ role }: { role: string }) {
  const isAdmin = role === 'ADMIN';
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
      style={{
        color: isAdmin ? 'var(--status-warning)' : 'var(--text-muted)',
        backgroundColor: isAdmin ? 'var(--status-warning-bg)' : 'var(--bg-elevated)',
        border: `1px solid ${isAdmin ? 'var(--warning-border)' : 'var(--border-default)'}`,
      }}>
      {isAdmin && <ShieldAlert size={11} />}
      {role}
    </span>
  );
}

export function StatusBadge({ status }: { status: AdminUser['status'] }) {
  const isActive = status === 'ACTIVE';
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium"
      style={{
        color: isActive ? 'var(--status-success)' : 'var(--danger)',
        backgroundColor: isActive ? 'var(--status-success-bg)' : 'var(--status-error-bg)',
        border: `1px solid ${isActive ? 'var(--success-border)' : 'var(--danger-border)'}`,
      }}>
      <span className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: isActive ? 'var(--status-success)' : 'var(--danger)' }} />
      {status}
    </span>
  );
}

export function UserActionsMenu({ user, currentUserId, onRoleChange, onStatusToggle, onDelete }: {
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
      setDropUp(window.innerHeight - rect.bottom < 200);
    }
  }, [open]);

  const itemStyle = (color: string): React.CSSProperties => ({
    width: '100%', textAlign: 'left', padding: '9px 14px',
    fontSize: 13, fontWeight: 500, background: 'none', border: 'none',
    cursor: isSelf ? 'not-allowed' : 'pointer', opacity: isSelf ? 0.35 : 1,
    color, display: 'flex', alignItems: 'center', gap: 8, transition: 'background 0.12s',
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
            style={{ ...(dropUp ? { bottom: '100%', marginBottom: 4 } : { top: '100%', marginTop: 4 }), backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-dropdown)' }}>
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

const COL = 'minmax(160px,1fr) minmax(180px,1fr) 90px 100px 110px 60px';

export function AdminUsersTable({ users, allCount, currentUserId, onRoleChange, onStatusToggle, onDelete }: {
  users: AdminUser[]; allCount: number; currentUserId: string;
  onRoleChange: (u: AdminUser) => void;
  onStatusToggle: (u: AdminUser) => void;
  onDelete: (u: AdminUser) => void;
}) {
  return (
    <div className="rounded-lg overflow-hidden"
      style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', boxShadow: 'var(--shadow-sm)' }}>
      <div className="grid items-center px-5 py-3 text-xs uppercase tracking-wide font-semibold"
        style={{ gridTemplateColumns: COL, gap: 12, borderBottom: '1px solid var(--border-default)', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)' }}>
        <span>User</span><span>Email</span><span>Role</span><span>Status</span><span>Joined</span>
        <span style={{ textAlign: 'right' }}>Actions</span>
      </div>
      {users.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            {allCount === 0 ? 'No users returned — check API connectivity or admin privileges' : 'No users match your filters'}
          </p>
        </div>
      ) : users.map((u, i) => {
        const isSelf = u.id === currentUserId;
        return (
          <div key={u.id} className="grid items-center px-5 py-3.5"
            style={{ gridTemplateColumns: COL, gap: 12, borderBottom: i < users.length - 1 ? '1px solid var(--border-subtle)' : 'none', backgroundColor: isSelf ? 'var(--accent-subtle)' : 'transparent', transition: 'background-color 0.12s' }}
            onMouseEnter={e => { if (!isSelf) e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = isSelf ? 'var(--accent-subtle)' : 'transparent'; }}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-md flex items-center justify-center text-xs font-semibold flex-shrink-0"
                style={{ backgroundColor: isSelf ? 'var(--accent-subtle)' : 'var(--bg-elevated)', border: `1px solid ${isSelf ? 'var(--accent-border)' : 'var(--border-default)'}`, color: isSelf ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                {(u.firstName ?? u.email).charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {getAdminUserFullName(u)}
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
              <UserActionsMenu user={u} currentUserId={currentUserId}
                onRoleChange={onRoleChange} onStatusToggle={onStatusToggle} onDelete={onDelete} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
