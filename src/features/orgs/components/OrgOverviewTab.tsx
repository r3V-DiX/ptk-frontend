'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Crosshair, ScanSearch, FileText, Briefcase, Users,
  Shield, AlertTriangle, CheckCircle2, Info, ChevronRight,
  Activity,
} from 'lucide-react';
import { orgService, type Org, type OrgStats, type OrgActivityEvent } from '../services/org.service';
import { ActivityTimeline, relativeTime, type ActivityFilterId } from './OrgOverviewActivity';
import { OrgOverviewSidebar } from './OrgOverviewSidebar';

// ─── Plan limits (mirrors backend PLAN_DEFAULTS) ───────────────────────────────

const PLAN_LIMITS: Record<string, { max_members: number | null; max_targets: number | null; max_scans: number | null }> = {
  free:       { max_members: 3,    max_targets: 10,  max_scans: 50   },
  pro:        { max_members: 10,   max_targets: 50,  max_scans: 500  },
  team:       { max_members: 50,   max_targets: 200, max_scans: 2000 },
  enterprise: { max_members: null, max_targets: null, max_scans: null },
};

// ─── Layer 1: Workspace Hero ───────────────────────────────────────────────────

function Dot() {
  return <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--border-strong)', flexShrink: 0 }} />;
}

function WorkspaceHero({ org, myRole, stats }: { org: Org; myRole: string; stats: OrgStats | null }) {
  const lastActivity = stats?.last_scan_at;
  const plan         = org.plan ?? 'free';

  const STATUS_COLOR: Record<string, string> = {
    free: '#94a3b8', pro: 'var(--accent-primary)', team: '#8b5cf6', enterprise: '#f59e0b',
  };
  const planColor = STATUS_COLOR[plan] ?? '#94a3b8';

  return (
    <div style={{ marginBottom: 24, paddingBottom: 20, borderBottom: '1px solid var(--border-subtle)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.04em', lineHeight: 1.1, fontFamily: 'var(--font-sans)' }}>
            {org.name}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
              <Shield size={11} strokeWidth={1.8} style={{ color: '#f59e0b' }} />{myRole}
            </span>
            <Dot />
            <span style={{ fontSize: 12, fontWeight: 700, color: planColor, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{plan} plan</span>
            {org.industry && (<><Dot /><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{org.industry}</span></>)}
            {lastActivity && (
              <><Dot />
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)' }}>
                <Activity size={10} strokeWidth={1.8} />Last activity {relativeTime(lastActivity)}
              </span></>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 99, flexShrink: 0 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#34d399', boxShadow: '0 0 0 2px rgba(52,211,153,0.2)' }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>Operational</span>
        </div>
      </div>
    </div>
  );
}

// ─── Layer 2: Needs Attention ──────────────────────────────────────────────────

interface AttentionItem {
  level:     'critical' | 'warning' | 'info';
  message:   string;
  action?:   string;
  href?:     string;
  onAction?: () => void;
}

const LEVEL_CFG = {
  critical: { color: 'var(--sev-high-text)',       bg: 'var(--sev-high-bg)',    border: 'var(--sev-high-border)', Icon: AlertTriangle },
  warning:  { color: '#f59e0b',                    bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.22)',  Icon: AlertTriangle },
  info:     { color: 'var(--accent-primary-text)', bg: 'var(--accent-subtle)',  border: 'var(--accent-border)',   Icon: Info          },
} as const;

function NeedsAttention({ items }: { items: AttentionItem[] }) {
  if (!items.length) return null;
  return (
    <div style={{ marginBottom: 20 }}>
      <SectionHeader label="Needs Attention" accentColor="var(--sev-high-text)" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {items.map((item, i) => {
          const { color, bg, border, Icon } = LEVEL_CFG[item.level];
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', background: bg, border: `1px solid ${border}`, borderRadius: 'var(--radius-lg)' }}>
              <Icon size={13} style={{ color, flexShrink: 0 }} strokeWidth={2} />
              <span style={{ flex: 1, fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.4 }}>{item.message}</span>
              {item.action && (
                <a href={item.href ?? '#'}
                  onClick={item.onAction ? (e) => { e.preventDefault(); item.onAction!(); } : undefined}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color, textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {item.action} <ChevronRight size={10} strokeWidth={2.5} />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Layer 3: Workspace Status ─────────────────────────────────────────────────

function WorkspaceStatus({ stats, loading }: { stats: OrgStats | null; loading: boolean }) {
  if (loading || !stats) return null;
  const critical = stats.findings_by_severity?.critical ?? 0;
  const high      = stats.findings_by_severity?.high     ?? 0;
  const lines: { ok: boolean; text: string }[] = [];

  if (critical > 0) {
    lines.push({ ok: false, text: `${critical} critical finding${critical !== 1 ? 's' : ''} require immediate review` });
  } else if (high > 0) {
    lines.push({ ok: false, text: `${high} high-severity finding${high !== 1 ? 's' : ''} require review` });
  } else if (stats.findings > 0) {
    lines.push({ ok: true,  text: `${stats.findings} findings on record — no critical or high severity` });
  } else {
    lines.push({ ok: true,  text: 'No findings recorded yet' });
  }

  if (stats.last_scan_at) {
    lines.push({ ok: true, text: `Last scan completed ${relativeTime(stats.last_scan_at)}${stats.last_scan_tool ? ` via ${stats.last_scan_tool}` : ''}` });
  } else {
    lines.push({ ok: false, text: 'No scans completed yet — run your first scan to get started' });
  }

  if (stats.pending_invites > 0) {
    lines.push({ ok: false, text: `${stats.pending_invites} pending invitation${stats.pending_invites !== 1 ? 's' : ''} awaiting response` });
  } else {
    lines.push({ ok: true, text: 'Team is fully synced — no pending invitations' });
  }

  return (
    <div style={{ marginBottom: 20, padding: '14px 18px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-xl)' }}>
      <SectionHeader label="Workspace Status" accentColor="var(--accent-primary)" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
            <div style={{ width: 16, height: 16, borderRadius: '50%', flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: l.ok ? 'rgba(52,211,153,0.12)' : 'rgba(248,113,113,0.1)', border: `1px solid ${l.ok ? 'rgba(52,211,153,0.25)' : 'rgba(248,113,113,0.25)'}` }}>
              {l.ok
                ? <CheckCircle2 size={9} strokeWidth={2.5} style={{ color: '#34d399' }} />
                : <AlertTriangle size={9} strokeWidth={2.5} style={{ color: '#f87171' }} />
              }
            </div>
            <span style={{ fontSize: 13, color: l.ok ? 'var(--text-secondary)' : 'var(--text-primary)', lineHeight: 1.45 }}>{l.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Layer 4: Operational Metrics ─────────────────────────────────────────────

function MetricCard({ label, value, Icon, accent, context, href }: {
  label: string; value: number; Icon: React.ElementType;
  accent: string; context?: string[]; href?: string;
}) {
  const [hov, setHov] = useState(false);
  const Tag = (href ? 'a' : 'div') as React.ElementType;
  return (
    <Tag {...(href ? { href } : {})}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{ display: 'block', textDecoration: 'none', position: 'relative', overflow: 'hidden', padding: '16px 18px 14px', background: 'var(--bg-card)', border: `1px solid ${hov && href ? accent + '44' : 'var(--border-default)'}`, borderRadius: 'var(--radius-lg)', boxShadow: hov && href ? `0 4px 16px ${accent}10` : 'none', transition: 'border-color 0.15s, box-shadow 0.15s', cursor: href ? 'pointer' : 'default' }}>
      <div style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: 3, background: accent, borderRadius: '0 3px 3px 0', opacity: hov && href ? 1 : 0.45, transition: 'opacity 0.15s' }} />
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ width: 30, height: 30, borderRadius: 'var(--radius-md)', background: `${accent}14`, border: `1px solid ${accent}24`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={13} style={{ color: accent }} strokeWidth={1.7} />
        </div>
        {href && <ChevronRight size={12} strokeWidth={1.8} style={{ color: accent, opacity: hov ? 0.65 : 0.15, transition: 'opacity 0.15s', marginTop: 1 }} />}
      </div>
      <div style={{ fontSize: 28, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.06em', lineHeight: 1, marginBottom: 3, fontFamily: 'var(--font-sans)' }}>
        {value.toLocaleString()}
      </div>
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: context?.length ? 6 : 0 }}>
        {label}
      </div>
      {context?.map((line, i) => (
        <div key={i} style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.5 }}>{line}</div>
      ))}
    </Tag>
  );
}

function MetricsSection({ stats, loading }: { stats: OrgStats | null; loading: boolean }) {
  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 20 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={{ height: 100, background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', padding: '16px 18px' }}>
            <div style={{ width: 30, height: 30, borderRadius: 'var(--radius-md)', background: 'var(--bg-elevated)', marginBottom: 10 }} />
            <div style={{ height: 18, width: '50%', borderRadius: 4, background: 'var(--bg-elevated)', marginBottom: 6 }} />
            <div style={{ height: 8,  width: '35%', borderRadius: 3, background: 'var(--bg-elevated)' }} />
          </div>
        ))}
      </div>
    );
  }
  if (!stats) return null;

  const critical = stats.findings_by_severity?.critical ?? 0;
  const high      = stats.findings_by_severity?.high     ?? 0;
  const medium    = stats.findings_by_severity?.medium   ?? 0;
  const owners    = stats.members_by_role?.owner          ?? 0;
  const admins    = stats.members_by_role?.admin          ?? 0;
  const analysts  = stats.members_by_role?.analyst        ?? 0;

  const findingsCtx: string[] = [];
  if (critical) findingsCtx.push(`${critical} critical`);
  if (high)     findingsCtx.push(`${high} high`);
  if (medium)   findingsCtx.push(`${medium} medium`);

  const scansCtx   = stats.last_scan_at ? [`Last: ${relativeTime(stats.last_scan_at)}`] : [];
  const membersCtx: string[] = [];
  if (owners)   membersCtx.push(`${owners} owner${owners     !== 1 ? 's' : ''}`);
  if (admins)   membersCtx.push(`${admins} admin${admins     !== 1 ? 's' : ''}`);
  if (analysts) membersCtx.push(`${analysts} analyst${analysts !== 1 ? 's' : ''}`);

  const METRICS = [
    { label: 'Findings',    value: stats.findings,    Icon: AlertTriangle, accent: '#f87171', context: findingsCtx.length ? findingsCtx : undefined, href: '/dashboard/findings'    },
    { label: 'Scans',       value: stats.scans,       Icon: ScanSearch,    accent: '#818cf8', context: scansCtx.length   ? scansCtx   : undefined, href: '/dashboard/scans'       },
    { label: 'Targets',     value: stats.targets,     Icon: Crosshair,     accent: '#60a5fa', context: undefined,                                   href: '/dashboard/targets'     },
    { label: 'Reports',     value: stats.reports,     Icon: FileText,      accent: '#a78bfa', context: undefined,                                   href: '/dashboard/reports'     },
    { label: 'Engagements', value: stats.engagements, Icon: Briefcase,     accent: '#34d399', context: undefined,                                   href: '/dashboard/engagements' },
    { label: 'Members',     value: stats.members,     Icon: Users,         accent: '#94a3b8', context: membersCtx.length ? membersCtx : undefined, href: undefined                },
  ];

  return (
    <div style={{ marginBottom: 20 }}>
      <SectionHeader label="Operational Metrics" accentColor="#818cf8" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {METRICS.map(m => <MetricCard key={m.label} {...m} />)}
      </div>
    </div>
  );
}

// ─── Shared section header ─────────────────────────────────────────────────────

function SectionHeader({ label, accentColor }: { label: string; accentColor: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
      <div style={{ width: 3, height: 13, background: accentColor, borderRadius: 2 }} />
      <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</span>
    </div>
  );
}

// ─── Main export ───────────────────────────────────────────────────────────────

export function OrgOverviewTab({ org, myRole, onTabChange }: {
  org:          Org;
  myRole:       string;
  onTabChange?: (tab: string) => void;
}) {
  const [stats,      setStats]      = useState<OrgStats | null>(null);
  const [activity,   setActivity]   = useState<OrgActivityEvent[] | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState<ActivityFilterId>('all');

  const canManage = myRole === 'owner' || myRole === 'admin';

  useEffect(() => {
    let dead = false;
    setLoading(true);
    Promise.all([orgService.getStats(org.id), orgService.getActivity(org.id, 30)])
      .then(([s, a]) => { if (!dead) { setStats(s); setActivity(a); } })
      .catch(() => { if (!dead) { setStats(null); setActivity([]); } })
      .finally(() => { if (!dead) setLoading(false); });
    return () => { dead = true; };
  }, [org.id]);

  const doRefresh = useCallback(() => {
    setRefreshing(true);
    orgService.getActivity(org.id, 30).then(setActivity).finally(() => setRefreshing(false));
  }, [org.id]);

  // Build attention items from live stats
  const attentionItems: AttentionItem[] = [];
  if (!loading && stats) {
    const critical = stats.findings_by_severity?.critical ?? 0;
    if (critical > 0) {
      attentionItems.push({ level: 'critical', message: `${critical} critical finding${critical !== 1 ? 's' : ''} require immediate review`, action: 'View findings', href: '/dashboard/findings' });
    }
    if (stats.pending_invites > 0 && canManage) {
      attentionItems.push({ level: 'warning', message: `${stats.pending_invites} invitation${stats.pending_invites !== 1 ? 's' : ''} pending — team members haven't accepted yet`, action: 'Manage', onAction: () => onTabChange?.('members') });
    }
    const plan      = org.plan ?? 'free';
    const limits    = PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
    const maxMembers = org.limits?.max_members ?? limits.max_members;
    if (maxMembers !== null && stats.members >= maxMembers) {
      attentionItems.push({ level: 'warning', message: `Member limit reached (${stats.members}/${maxMembers}) — upgrade to invite more people`, action: 'Upgrade', onAction: () => onTabChange?.('billing') });
    }
  }

  return (
    <div>
      {/* Layer 1: Workspace Hero */}
      <WorkspaceHero org={org} myRole={myRole} stats={stats} />

      {/* Two-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 236px', gap: 20, alignItems: 'start' }}>
        <div>
          {/* Layer 2: Needs Attention */}
          <NeedsAttention items={attentionItems} />

          {/* Layer 3: Workspace Status */}
          <WorkspaceStatus stats={stats} loading={loading} />

          {/* Layer 4: Operational Metrics */}
          <MetricsSection stats={stats} loading={loading} />

          {/* Layer 5: Activity Timeline */}
          <ActivityTimeline
            events={activity} orgId={org.id} orgName={org.name}
            loading={loading} filter={filter} setFilter={setFilter}
            onRefresh={doRefresh} refreshing={refreshing}
          />
        </div>

        {/* Layer 6: Right sidebar */}
        <OrgOverviewSidebar org={org} stats={stats} onTabChange={onTabChange} />
      </div>
    </div>
  );
}
