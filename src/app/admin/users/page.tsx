'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  MagnifyingGlass,
  DotsThree,
  ArrowClockwise,
  CheckCircle,
  Clock,
  XCircle,
  Warning,
  ShieldCheck,
  User,
  CaretLeft,
  CaretRight,
} from '@phosphor-icons/react';
import Link from 'next/link';
import { adminService, AdminUser, getAdminUserFullName } from '@/features/admin/services/admin.service';
import { useToast } from '@/contexts/toast-context';
import { FSelect } from '@/components/admin/FSelect';
import { PagBtn } from '@/components/admin/PagBtn';
import { cn } from '@/lib/cn';

// ─── Status / role config ─────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  ACTIVE:    { label: 'Active',    bg: 'color-mix(in srgb, var(--status-success) 12%, transparent)', color: 'var(--status-success)' },
  INACTIVE:  { label: 'Inactive',  bg: 'color-mix(in srgb, var(--text-muted) 12%, transparent)',     color: 'var(--text-muted)' },
  PENDING:   { label: 'Pending',   bg: 'color-mix(in srgb, var(--sev-medium) 12%, transparent)',     color: 'var(--sev-medium)' },
  SUSPENDED: { label: 'Suspended', bg: 'color-mix(in srgb, var(--sev-critical) 12%, transparent)',   color: 'var(--sev-critical)' },
};

const ROLE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  ADMIN: { label: 'Admin', bg: 'color-mix(in srgb, var(--accent-primary) 14%, transparent)', color: 'var(--accent-primary)' },
  USER:  { label: 'User',  bg: 'color-mix(in srgb, var(--text-muted) 10%, transparent)',     color: 'var(--text-secondary)' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, bg: 'color-mix(in srgb, var(--text-muted) 12%, transparent)', color: 'var(--text-muted)' };
  return (
    <span
      className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
      style={{ background: cfg.bg, color: cfg.color }}
    >
      {cfg.label}
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CONFIG[role] ?? { label: role, bg: 'color-mix(in srgb, var(--text-muted) 10%, transparent)', color: 'var(--text-secondary)' };
  return (
    <span
      className="inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
      style={{ background: cfg.bg, color: cfg.color }}
    >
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
      { label: 'Set Active',   status: 'ACTIVE'    as AdminUser['status'], icon: <CheckCircle size={14} weight="regular" /> },
      { label: 'Set Inactive', status: 'INACTIVE'  as AdminUser['status'], icon: <Clock size={14} weight="regular" /> },
      { label: 'Set Pending',  status: 'PENDING'   as AdminUser['status'], icon: <Warning size={14} weight="regular" /> },
      { label: 'Suspend',      status: 'SUSPENDED' as AdminUser['status'], icon: <XCircle size={14} weight="regular" /> },
    ] as { label: string; status: AdminUser['status']; icon: React.ReactNode }[]
  ).filter(a => a.status !== user.status);

  return (
    <div className="relative flex items-center justify-end">
      <button
        onClick={() => setOpen(p => !p)}
        className="flex size-7 items-center justify-center rounded border border-border bg-surface-1 text-text-muted transition-colors hover:border-[var(--border-strong)] hover:bg-surface-2 hover:text-text-primary"
        aria-label="User actions"
      >
        <DotsThree size={18} weight="bold" />
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} className="fixed inset-0 z-30" />
          <div className="absolute right-0 top-full z-40 mt-1 min-w-[180px] overflow-hidden rounded-lg border border-border bg-card py-1 shadow-lg">
            {/* Status actions */}
            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Change Status
            </div>
            {statusActions.map(a => (
              <button
                key={a.status}
                className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-text-primary transition-colors hover:bg-surface-2"
                onClick={async () => { setOpen(false); await onStatusChange(user.id, a.status); }}
              >
                {a.icon}
                <span>{a.label}</span>
              </button>
            ))}

            <div className="my-1 border-t border-border" />

            {/* Role actions */}
            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Role
            </div>
            {user.role === 'ADMIN' ? (
              <button
                className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-text-primary transition-colors hover:bg-surface-2"
                onClick={async () => { setOpen(false); await onRoleChange(user.id, 'USER'); }}
              >
                <User size={14} weight="regular" />
                <span>Demote to User</span>
              </button>
            ) : (
              <button
                className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-primary transition-colors hover:bg-surface-2"
                onClick={async () => { setOpen(false); await onRoleChange(user.id, 'ADMIN'); }}
              >
                <ShieldCheck size={14} weight="regular" />
                <span>Promote to Admin</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const PAGE_SIZE = 50;

export default function AdminUsersPage() {
  const [users, setUsers]               = useState<AdminUser[]>([]);
  const [total, setTotal]               = useState(0);
  const [offset, setOffset]             = useState(0);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter]     = useState('');
  const { success, error: showError }   = useToast();
  const debounceRef                     = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback(async (off = 0) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listUsersPaginated({
        skip:   off,
        limit:  PAGE_SIZE,
        search: search  || undefined,
        status: statusFilter || undefined,
        role:   roleFilter   || undefined,
      });
      setUsers(res.items);
      setTotal(res.total);
      setOffset(off);
    } catch (err: unknown) {
      const e = err as { error?: { detail?: string }; message?: string };
      setError(e?.error?.detail ?? e?.message ?? 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, roleFilter]);

  // Debounce on filter changes
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(0), search ? 400 : 0);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, statusFilter, roleFilter]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const formatDate = (d: string) => {
    try { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
    catch { return d; }
  };

  const totalPages  = Math.ceil(total / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const hasFilters  = !!(search || statusFilter || roleFilter);

  return (
    <div className="flex flex-col gap-6 py-2">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">
            Users
          </h1>
          <p className="mt-0.5 text-xs text-text-muted">
            {total.toLocaleString()} total registered user accounts
          </p>
        </div>
        <button
          onClick={() => load(offset)}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-[var(--border-strong)] hover:bg-surface-2 hover:text-text-primary"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-card">
        <div className="relative min-w-[240px] flex-1">
          <MagnifyingGlass size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="w-full rounded-md border border-border bg-surface-1 py-1.5 pl-9 pr-3 text-xs text-text-primary outline-none transition-colors placeholder:text-text-disabled focus:border-primary"
          />
        </div>
        <FSelect value={statusFilter} onChange={setStatusFilter} opts={['', ...Object.keys(STATUS_CONFIG)]} label="All Status" minWidth={120} />
        <FSelect value={roleFilter} onChange={setRoleFilter} opts={['', 'USER', 'ADMIN']} label="All Roles" minWidth={110} />
        {hasFilters && (
          <button
            onClick={() => { setSearch(''); setStatusFilter(''); setRoleFilter(''); }}
            className="rounded-md px-2.5 py-1.5 text-xs text-text-muted hover:text-text-primary"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
        {loading ? (
          <div className="flex h-48 items-center justify-center gap-2">
            <div className="size-5 animate-spin rounded-full border-2 border-border border-t-primary" />
            <span className="text-xs text-text-muted">Loading users…</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-red-500">{error}</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-xs text-text-muted">No users found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  <th className="px-5 py-3">User</th>
                  <th className="hidden px-5 py-3 md:table-cell">Email</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="hidden px-5 py-3 md:table-cell">Role</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Joined</th>
                  <th className="w-10 px-5 py-3 text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map(user => {
                  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?';
                  return (
                    <tr key={user.id} className="transition-colors hover:bg-surface-1">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-text-primary">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-text-primary">
                              {getAdminUserFullName(user)}
                            </div>
                            <div className="truncate text-[11px] text-text-muted md:hidden">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-5 py-3.5 text-text-muted md:table-cell">
                        {user.email}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={user.status} />
                      </td>
                      <td className="hidden px-5 py-3.5 md:table-cell">
                        <RoleBadge role={user.role} />
                      </td>
                      <td className="hidden px-5 py-3.5 text-text-muted lg:table-cell">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <ActionMenu user={user} onStatusChange={handleStatusChange} onRoleChange={handleRoleChange} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {!loading && total > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-text-muted">
            <span>
              {offset + 1}–{Math.min(offset + PAGE_SIZE, total)} of {total.toLocaleString()}
            </span>
            <div className="flex items-center gap-1">
              <PagBtn disabled={currentPage === 1} onClick={() => load(0)}>First</PagBtn>
              <PagBtn disabled={currentPage === 1} onClick={() => load(offset - PAGE_SIZE)}>‹ Prev</PagBtn>
              <PagBtn disabled={currentPage === totalPages} onClick={() => load(offset + PAGE_SIZE)}>Next ›</PagBtn>
              <PagBtn disabled={currentPage === totalPages} onClick={() => load((totalPages - 1) * PAGE_SIZE)}>Last</PagBtn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
