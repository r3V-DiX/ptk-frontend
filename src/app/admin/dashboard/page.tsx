'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Pulse,
  CheckCircle,
  XCircle,
  Clock,
  ShieldWarning,
  ClipboardText,
  TrendUp,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  type Icon,
} from '@phosphor-icons/react';
import { adminService, DashboardStats, AdminUser } from '@/features/admin/services/admin.service';
import { DashCard } from '@/features/dashboard/components/DashCard';
import CountUp from '@/components/ui/CountUp';
import { cn } from '@/lib/cn';

// ─── Executive Metric Card ───────────────────────────────────────────────────

function MetricBlock({
  label,
  value,
  sub,
  icon: IconComponent,
  href,
}: {
  label: string;
  value: number;
  sub?: string;
  icon: Icon;
  href?: string;
}) {
  const content = (
    <div
      className={cn(
        'group flex min-w-0 flex-col justify-between rounded-lg border border-border bg-card p-4 shadow-card transition-all duration-200',
        'hover:border-[var(--border-strong)] hover:shadow-md',
        href && 'cursor-pointer'
      )}
    >
      <div className="flex items-center justify-between gap-2 text-text-muted">
        <span className="text-xs font-medium text-text-secondary">{label}</span>
        <IconComponent size={16} weight="regular" className="text-text-muted transition-colors group-hover:text-primary" />
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <div className="font-mono text-2xl font-bold tracking-tight text-text-primary">
          <CountUp target={value} />
        </div>
        {sub && (
          <span className="truncate text-[11px] font-medium text-text-muted">
            {sub}
          </span>
        )}
      </div>
    </div>
  );

  return href ? <Link href={href} className="block no-underline">{content}</Link> : content;
}

// ─── Recent user row ──────────────────────────────────────────────────────────

function UserRow({ user }: { user: AdminUser }) {
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?';
  const statusVars: Record<string, { bg: string; color: string }> = {
    ACTIVE:    { bg: 'color-mix(in srgb, var(--status-success) 12%, transparent)', color: 'var(--status-success)' },
    INACTIVE:  { bg: 'color-mix(in srgb, var(--text-muted) 12%, transparent)', color: 'var(--text-muted)' },
    PENDING:   { bg: 'color-mix(in srgb, var(--sev-medium) 12%, transparent)', color: 'var(--sev-medium)' },
    SUSPENDED: { bg: 'color-mix(in srgb, var(--sev-critical) 12%, transparent)', color: 'var(--sev-critical)' },
  };
  const badgeStyle = statusVars[user.status] ?? statusVars.INACTIVE;

  return (
    <div className="flex items-center gap-3 border-b border-border py-2.5 last:border-b-0">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-text-primary">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-text-primary">
          {user.firstName || user.lastName ? `${user.firstName} ${user.lastName}`.trim() : user.email}
        </p>
        <p className="truncate text-[11px] text-text-muted">{user.email}</p>
      </div>
      <span
        className="rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
        style={{ background: badgeStyle.bg, color: badgeStyle.color }}
      >
        {user.status}
      </span>
    </div>
  );
}

// ─── Main Admin Dashboard Page ───────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [stats, setStats]     = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    adminService.getDashboardStats()
      .then(data => setStats(data))
      .catch((err: any) => setError(err?.error?.message ?? err?.message ?? 'Failed to load telemetry stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-60 items-center justify-center gap-2">
        <div className="size-5 animate-spin rounded-full border-2 border-border border-t-primary" />
        <span className="text-sm text-text-muted">Loading telemetry…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
        {error}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="flex flex-col gap-6 py-2">
      {/* Executive Hero Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-lg font-bold tracking-tight text-text-primary">
              System Operations
            </h1>
            <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
              <ShieldCheck size={12} weight="fill" />
              Admin Portal
            </span>
          </div>
          <p className="mt-1 text-xs text-text-muted">
            Platform governance, authentication events, and global scan telemetry
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-[var(--border-strong)] hover:bg-surface-2 hover:text-text-primary"
          >
            <Users size={14} weight="regular" />
            <span>Manage Users</span>
          </Link>
          <Link
            href="/admin/system-logs"
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface-1 px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-[var(--border-strong)] hover:bg-surface-2 hover:text-text-primary"
          >
            <ShieldWarning size={14} weight="regular" />
            <span>System Logs</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Strips — Unified Executive Design */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <MetricBlock label="Total Accounts" value={stats.users.total} icon={Users} href="/admin/users" sub={`${stats.users.active} active`} />
        <MetricBlock label="New This Week" value={stats.users.new_this_week} icon={UserPlus} sub={`${stats.users.new_today} today`} />
        <MetricBlock label="Administrators" value={stats.users.admins} icon={ShieldWarning} sub="Privileged" />
        <MetricBlock label="Total Scans" value={stats.scans.total} icon={Pulse} sub={`${stats.scans.running} active`} />
      </div>

      {/* Secondary Data Grids */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Auth Activity Feed */}
        <DashCard title="Authentication Telemetry" subtitle="24-hour authentication activity">
          <div className="flex flex-col divide-y divide-border">
            {[
              { label: 'Successful Logins', value: stats.auth_events_24h.logins,   color: 'var(--status-success)', icon: CheckCircle },
              { label: 'Failed Attempts',   value: stats.auth_events_24h.failures, color: 'var(--sev-critical)',   icon: XCircle },
              { label: 'OAuth Sessions',    value: stats.auth_events_24h.oauth,    color: 'var(--accent-primary)', icon: TrendUp },
            ].map(row => {
              const RowIcon = row.icon;
              return (
                <div key={row.label} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span style={{ color: row.color }}>
                    <RowIcon size={16} weight="regular" />
                  </span>
                  <span className="flex-1 text-xs text-text-secondary">{row.label}</span>
                  <span className="font-mono text-sm font-semibold text-text-primary">
                    {row.value}
                  </span>
                </div>
              );
            })}
          </div>
        </DashCard>

        {/* Recent Registrations */}
        <DashCard
          title="Recent Registrations"
          subtitle="Latest user onboarding events"
          actions={
            <Link href="/admin/users" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              <span>View all</span>
              <ArrowRight size={12} weight="bold" />
            </Link>
          }
        >
          {stats.recent_users.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">No recent registrations</p>
          ) : (
            <div className="flex flex-col">
              {stats.recent_users.slice(0, 5).map(u => (
                <UserRow key={u.id} user={u} />
              ))}
            </div>
          )}
        </DashCard>

        {/* System & Audit Shortcuts */}
        <DashCard title="Platform Governance" subtitle="Direct access to audit records">
          <div className="flex flex-col gap-2.5">
            <Link
              href="/admin/system-logs"
              className="group flex items-center gap-3 rounded-lg border border-border bg-surface-1 p-3 transition-all hover:border-[var(--border-strong)] hover:bg-surface-2"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded bg-primary/10 text-primary transition-transform group-hover:scale-105">
                <ShieldWarning size={16} weight="regular" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-text-primary">System Telemetry Logs</div>
                <div className="text-[11px] text-text-muted">Real-time authentication & security audits</div>
              </div>
              <ArrowRight size={14} className="text-text-muted transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/admin/audit-logs"
              className="group flex items-center gap-3 rounded-lg border border-border bg-surface-1 p-3 transition-all hover:border-[var(--border-strong)] hover:bg-surface-2"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded bg-primary/10 text-primary transition-transform group-hover:scale-105">
                <ClipboardText size={16} weight="regular" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-text-primary">Audit & RBAC Logs</div>
                <div className="text-[11px] text-text-muted">API actions, role promotions, and changes</div>
              </div>
              <ArrowRight size={14} className="text-text-muted transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </DashCard>
      </div>
    </div>
  );
}
