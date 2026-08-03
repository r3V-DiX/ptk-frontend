'use client';

import { ScanSearch, FileText, AlertTriangle, UserPlus, Target, TrendingUp, ChevronRight } from 'lucide-react';
import type { Org, OrgStats } from '../services/org.service';

// ─── Plan defaults ─────────────────────────────────────────────────────────────

const PLAN_LIMITS: Record<string, { max_members: number | null; max_targets: number | null; max_scans: number | null }> = {
  free:       { max_members: 3,    max_targets: 10,  max_scans: 50   },
  pro:        { max_members: 10,   max_targets: 50,  max_scans: 500  },
  team:       { max_members: 50,   max_targets: 200, max_scans: 2000 },
  enterprise: { max_members: null, max_targets: null, max_scans: null },
};

// ─── MiniUsageBar ──────────────────────────────────────────────────────────────

function MiniUsageBar({ used, limit, color }: { used: number; limit: number | null; color: string }) {
  if (limit === null) {
    return (
      <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
        <div style={{ width: '20%', height: '100%', background: color, borderRadius: 99, opacity: 0.4 }} />
      </div>
    );
  }
  const pct      = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  const barColor = pct >= 95 ? '#f87171' : pct >= 80 ? '#f59e0b' : color;
  return (
    <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: 99, transition: 'width 0.4s ease' }} />
    </div>
  );
}

// ─── Quick action list ─────────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  { label: 'New scan',        Icon: ScanSearch,    href: '/dashboard/scans/new', accent: '#818cf8', tabChange: undefined   },
  { label: 'Add target',      Icon: Target,        href: '/dashboard/targets',   accent: '#60a5fa', tabChange: undefined   },
  { label: 'View findings',   Icon: AlertTriangle, href: '/dashboard/findings',  accent: '#f87171', tabChange: undefined   },
  { label: 'Generate report', Icon: FileText,      href: '/dashboard/reports',   accent: '#a78bfa', tabChange: undefined   },
  { label: 'Invite member',   Icon: UserPlus,      href: '#',                    accent: '#34d399', tabChange: 'members'   },
] as const;

// ─── OrgOverviewSidebar ────────────────────────────────────────────────────────

export function OrgOverviewSidebar({ org, stats, onTabChange }: {
  org:          Org;
  stats:        OrgStats | null;
  onTabChange?: (tab: string) => void;
}) {
  const plan        = (org.plan ?? 'free') as string;
  const limits      = PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
  const orgLimits   = org.limits;

  const effectiveLimits = {
    max_members: orgLimits?.max_members           ?? limits.max_members,
    max_targets: orgLimits?.max_targets           ?? limits.max_targets,
    max_scans:   orgLimits?.max_scans_per_month   ?? limits.max_scans,
  };

  const USAGE = [
    { label: 'Members', used: stats?.members ?? 0, limit: effectiveLimits.max_members, color: 'var(--accent-primary)' },
    { label: 'Targets', used: stats?.targets ?? 0, limit: effectiveLimits.max_targets, color: '#8b5cf6'              },
    { label: 'Scans',   used: stats?.scans   ?? 0, limit: effectiveLimits.max_scans,   color: '#06b6d4'              },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* Plan usage widget */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
        <div style={{ padding: '10px 14px 8px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Plan usage</span>
          <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--accent-primary-text)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{plan}</span>
        </div>
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {USAGE.map(u => (
            <div key={u.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>{u.label}</span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                  {u.used}{u.limit !== null ? ` / ${u.limit}` : ''}
                </span>
              </div>
              <MiniUsageBar used={u.used} limit={u.limit} color={u.color} />
            </div>
          ))}
        </div>
        {plan === 'free' && (
          <div style={{ padding: '0 14px 12px' }}>
            <button
              onClick={() => onTabChange?.('billing')}
              style={{ width: '100%', padding: '7px 0', background: 'var(--accent-primary)', border: 'none', borderRadius: 'var(--radius-md)', color: '#fff', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <TrendingUp size={11} strokeWidth={2.5} /> Upgrade plan
            </button>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
        <div style={{ padding: '10px 14px 8px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-elevated)' }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Quick actions</span>
        </div>
        <div style={{ padding: '6px 0' }}>
          {QUICK_ACTIONS.map(({ label, Icon, href, accent, tabChange }) => (
            <a key={label} href={href}
              onClick={tabChange && onTabChange ? (e) => { e.preventDefault(); onTabChange(tabChange); } : undefined}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', textDecoration: 'none', transition: 'background 0.1s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'none'; }}>
              <div style={{ width: 26, height: 26, borderRadius: 'var(--radius-sm)', background: `${accent}14`, border: `1px solid ${accent}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={12} style={{ color: accent }} strokeWidth={1.7} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)' }}>{label}</span>
              <ChevronRight size={10} strokeWidth={2} style={{ color: 'var(--text-muted)', marginLeft: 'auto', opacity: 0.5 }} />
            </a>
          ))}
        </div>
      </div>

      {/* Pending invites nudge */}
      {stats && stats.pending_invites > 0 && (
        <div style={{ padding: '11px 14px', background: 'rgba(244,114,182,0.06)', border: '1px solid rgba(244,114,182,0.2)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <UserPlus size={13} style={{ color: '#f472b6', flexShrink: 0 }} strokeWidth={1.8} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
              {stats.pending_invites} pending invite{stats.pending_invites !== 1 ? 's' : ''}
            </p>
            <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>Awaiting response</p>
          </div>
          <button onClick={() => onTabChange?.('members')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f472b6', padding: 2 }}>
            <ChevronRight size={13} strokeWidth={2} />
          </button>
        </div>
      )}
    </div>
  );
}
