'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users, Activity, CheckCircle2, XCircle, Clock,
  ShieldAlert, ClipboardList, TrendingUp, UserPlus, ArrowRight,
} from 'lucide-react';
import { adminService, DashboardStats, AdminUser } from '@/features/admin/services/admin.service';
import { StatCard } from '@/components/admin/StatCard';

// ─── Section heading ──────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="admin-section-title" style={{ borderLeft: '3px solid var(--admin-accent)', paddingLeft: 'var(--space-sm)' }}>{title}</h2>
      {children}
    </div>
  );
}

// ─── Recent user row ──────────────────────────────────────────────────────────

function UserRow({ user }: { user: AdminUser }) {
  const initials = `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?';
  const statusVars: Record<string, string> = {
    ACTIVE: 'var(--admin-success)', INACTIVE: 'var(--admin-text-muted)',
    PENDING: 'var(--admin-warning)', SUSPENDED: 'var(--admin-error)',
  };
  const color = statusVars[user.status] ?? 'var(--admin-text-muted)';

  return (
    <div style={{
      display:      'flex',
      alignItems:   'center',
      gap:          'var(--space-sm)',
      padding:      '10px 0',
      borderBottom: '1px solid var(--admin-border)',
    }}>
      <div style={{
        width:          36,
        height:         36,
        borderRadius:   '50%',
        background:     'var(--admin-accent-subtle)',
        border:         '1.5px solid color-mix(in srgb, var(--admin-accent) 20%, transparent)',
        display:        'flex',
        alignItems:     'center',
        justifyContent: 'center',
        fontSize:       'var(--text-xs)',
        fontWeight:     'var(--font-semibold)',
        color:          'var(--admin-accent-text)',
        flexShrink:     0,
      }}>
        {initials}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-medium)', color: 'var(--admin-text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user.firstName} {user.lastName}
        </div>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {user.email}
        </div>
      </div>
      <span className="admin-badge" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}>
        {user.status}
      </span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [stats, setStats]     = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    adminService.getDashboardStats()
      .then(setStats)
      .catch(err => setError(err?.error?.detail ?? err?.message ?? 'Failed to load stats'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, gap: 'var(--space-sm)' }}>
        <div className="admin-spinner" />
        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)' }}>Loading…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-card" style={{ padding: 'var(--space-md) var(--space-lg)', borderColor: 'var(--admin-error)', color: 'var(--admin-error)', fontSize: 'var(--text-sm)' }}>
        {error}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
      {/* Page title */}
      <div>
        <h1 style={{ fontSize: 'var(--text-2xl)', fontWeight: 700, color: 'var(--admin-text-primary)', margin: 0, letterSpacing: '-0.025em' }}>
          Admin Dashboard
        </h1>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-faint)', margin: '8px 0 0' }}>
          Platform overview — live stats
        </p>
      </div>

      {/* Stat cards — two rows side by side */}
      <div className="admin-two-col" style={{ gap: 'var(--space-lg)' }}>
        {/* Users row */}
        <div>
          <h2 className="admin-section-title" style={{ borderLeft: '3px solid var(--admin-accent)', paddingLeft: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>Users</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-sm)' }}>
            <StatCard label="Total Users"  value={stats.users.total}    icon={<Users size={15} />}       accentVar="var(--admin-accent)" href="/admin/users" />
            <StatCard label="Active"       value={stats.users.active}   icon={<CheckCircle2 size={15} />} accentVar="var(--admin-success)" />
            <StatCard label="New Today"    value={stats.users.new_today} icon={<UserPlus size={15} />}    accentVar="var(--admin-info)"   sub={`${stats.users.new_this_week} this week`} />
            <StatCard label="Admins"       value={stats.users.admins}   icon={<ShieldAlert size={15} />}  accentVar="var(--admin-warning)" />
          </div>
        </div>

        {/* Scans row */}
        <div>
          <h2 className="admin-section-title" style={{ borderLeft: '3px solid var(--admin-info)', paddingLeft: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>Scans</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-sm)' }}>
            <StatCard label="Total Scans"  value={stats.scans.total}     icon={<Activity size={15} />}    accentVar="var(--admin-info)" />
            <StatCard label="Running Now"  value={stats.scans.running}   icon={<Clock size={15} />}        accentVar="var(--admin-warning)" />
            <StatCard label="Completed"    value={stats.scans.completed} icon={<CheckCircle2 size={15} />} accentVar="var(--admin-success)" sub={`${stats.scans.today} today`} />
            <StatCard label="Failed"       value={stats.scans.failed}    icon={<XCircle size={15} />}      accentVar="var(--admin-error)"  sub={`${stats.scans.this_week} this week`} />
          </div>
        </div>
      </div>

      {/* Auth events + recent users + quick access — three-column */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 0.8fr', gap: 'var(--space-lg)' }}>
        {/* Auth events 24h */}
        <div>
          <h2 className="admin-section-title" style={{ borderLeft: '3px solid var(--admin-accent)', paddingLeft: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>Auth Events (24h)</h2>
          <div className="admin-card" style={{ overflow: 'hidden' }}>
            {[
              { label: 'Successful Logins', value: stats.auth_events_24h.logins,   color: 'var(--admin-success)', icon: <CheckCircle2 size={15} /> },
              { label: 'Auth Failures',     value: stats.auth_events_24h.failures, color: 'var(--admin-error)',   icon: <XCircle size={15} /> },
              { label: 'OAuth Logins',      value: stats.auth_events_24h.oauth,    color: 'var(--admin-info)',    icon: <TrendingUp size={15} /> },
            ].map((row, i, arr) => (
              <div key={row.label} style={{
                display:      'flex',
                alignItems:   'center',
                gap:          'var(--space-sm)',
                padding:      '12px 16px',
                borderBottom: i < arr.length - 1 ? '1px solid var(--admin-border)' : 'none',
                borderLeft:   `3px solid ${row.color}`,
                transition:   'background var(--transition-fast)',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--admin-surface-2)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
              >
                <span style={{ color: row.color }}>{row.icon}</span>
                <span style={{ flex: 1, fontSize: 'var(--text-sm)', color: 'var(--admin-text-secondary)' }}>{row.label}</span>
                <span style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: row.color }}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent registrations */}
        <div>
          <h2 className="admin-section-title" style={{ borderLeft: '3px solid var(--admin-accent)', paddingLeft: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>Recent Registrations</h2>
          <div className="admin-card" style={{ padding: '4px 18px 8px' }}>
            {stats.recent_users.length === 0
              ? <p style={{ fontSize: 'var(--text-sm)', color: 'var(--admin-text-disabled)', padding: '12px 0' }}>No recent users</p>
              : stats.recent_users.map(u => <UserRow key={u.id} user={u} />)
            }
            <Link href="/admin/users" style={{ display: 'block', textAlign: 'center', padding: '10px 0 4px', fontSize: 'var(--text-xs)', color: 'var(--admin-accent)', textDecoration: 'none' }}>
              View all users →
            </Link>
          </div>
        </div>

        {/* Quick access */}
        <div>
          <h2 className="admin-section-title" style={{ borderLeft: '3px solid var(--admin-accent)', paddingLeft: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>Quick Access</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            {[
              { href: '/admin/system-logs', label: 'System Logs', desc: 'Auth events, logins, OAuth', accentVar: 'var(--admin-accent)', icon: <ShieldAlert size={16} /> },
              { href: '/admin/audit-logs',  label: 'Audit Logs',  desc: 'Platform actions, API calls', accentVar: 'var(--admin-info)',   icon: <ClipboardList size={16} /> },
            ].map(card => (
              <Link key={card.href} href={card.href} style={{ textDecoration: 'none' }}>
                <div
                  className="admin-card"
                  style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', transition: 'all var(--transition-fast)', borderTop: `3px solid ${card.accentVar}` }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; }}
                >
                  <div style={{
                    width: 34, height: 34, borderRadius: 'var(--radius-md)',
                    background: `color-mix(in srgb, ${card.accentVar} 14%, transparent)`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: card.accentVar, flexShrink: 0,
                  }}>
                    {card.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--font-semibold)', color: 'var(--admin-text-primary)' }}>{card.label}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--admin-text-faint)', marginTop: 1 }}>{card.desc}</div>
                  </div>
                  <ArrowRight size={13} style={{ color: 'var(--admin-text-disabled)', flexShrink: 0 }} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
