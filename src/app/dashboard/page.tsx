'use client';
import React from 'react';
import { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Play, TrendingUp, TrendingDown, Minus, Activity, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { dashboardService, DashboardData } from '@/features/dashboard/services/dashboard.service';
import { ptkClient } from '@/lib/api/client';
import { DashboardSkeleton, DashboardEmpty } from '@/features/dashboard/components/DashboardSkeleton';
import { DashboardLeftCol }  from '@/features/dashboard/components/DashboardLeftCol';
import { DashboardRightCol } from '@/features/dashboard/components/DashboardRightCol';
import { TeamWelcomeBanner } from '@/features/dashboard/components/TeamWelcomeBanner';
import DashboardBriefing     from '@/components/dashboard/DashboardBriefing';
import { timeAgo } from '@/lib/utils/time';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const POSTURE_LABEL = (s: number) =>
  s >= 90 ? 'Excellent' : s >= 75 ? 'Good' : s >= 60 ? 'Fair' : s >= 40 ? 'Poor' : 'Critical';
const POSTURE_COLOR = (s: number) =>
  s >= 90 ? 'var(--score-excellent)' : s >= 75 ? 'var(--score-good)' : s >= 60
    ? 'var(--score-fair)' : s >= 40 ? 'var(--score-poor)' : 'var(--score-critical)';

// ─── PostureHero ──────────────────────────────────────────────────────────────

interface PostureProps {
  score: number; trend?: string;
  criticalCount: number; highCount: number; mediumCount: number; totalV: number;
  newThisWeek: number; fixedTotal: number; scansThisWeek: number; activeScans: number;
}

function PostureHero({ score, trend, criticalCount, highCount, mediumCount, totalV, newThisWeek, fixedTotal, scansThisWeek, activeScans }: PostureProps) {
  const color  = POSTURE_COLOR(score);
  const label  = POSTURE_LABEL(score);
  const TrendIcon = trend === 'improving' ? TrendingUp : (trend === 'declining' || trend === 'worsening') ? TrendingDown : Minus;
  const trendClr  = trend === 'improving' ? 'var(--score-up)' : (trend === 'declining' || trend === 'worsening') ? 'var(--score-down)' : 'var(--text-muted)';

  const headline =
    criticalCount > 0 ? `${criticalCount} critical issue${criticalCount !== 1 ? 's' : ''} require${criticalCount === 1 ? 's' : ''} immediate action`
    : highCount > 0   ? `${highCount} high-severity issue${highCount !== 1 ? 's' : ''} need${highCount === 1 ? 's' : ''} attention`
    : totalV > 0      ? `${totalV} open findings — no critical issues`
    :                   'No open vulnerabilities detected';

  return (
    <div className="posture-hero" style={{ display: 'flex', alignItems: 'stretch', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: `3px solid ${color}`, borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', overflow: 'hidden' }}>

      {/* Score segment */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '18px 22px', borderRight: '1px solid var(--border-default)', flexShrink: 0, gap: 3, minWidth: 92 }}>
        <span style={{ fontSize: 46, fontWeight: 700, color, lineHeight: 1, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>{score}</span>
        <span style={{ fontSize: 9, fontWeight: 700, color, letterSpacing: '0.1em', textTransform: 'uppercase' as const }}>{label}</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
          <TrendIcon size={10} color={trendClr} strokeWidth={2.5} />
          <span style={{ fontSize: 10, color: trendClr }}>{trend ?? 'stable'}</span>
        </div>
      </div>

      {/* Primary statement */}
      <div style={{ flex: 1, padding: '16px 20px', borderRight: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: criticalCount > 0 ? 'var(--sev-critical-text)' : 'var(--text-primary)', letterSpacing: '-0.01em', lineHeight: 1.3 }}>
          {headline}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' as const }}>
          {criticalCount > 0 && (
            <Link href="/dashboard/findings?severity=critical" style={{ display: 'inline-flex', alignItems: 'center', fontSize: 11, fontWeight: 700, color: 'var(--sev-critical-text)', background: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)', borderRadius: 4, padding: '2px 7px', textDecoration: 'none' }}>
              {criticalCount} Critical
            </Link>
          )}
          {highCount > 0 && (
            <Link href="/dashboard/findings?severity=high" style={{ display: 'inline-flex', alignItems: 'center', fontSize: 11, fontWeight: 700, color: 'var(--sev-high-text)', background: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 4, padding: '2px 7px', textDecoration: 'none' }}>
              {highCount} High
            </Link>
          )}
          {mediumCount > 0 && (
            <Link href="/dashboard/findings?severity=medium" style={{ display: 'inline-flex', fontSize: 11, color: 'var(--sev-medium-text)', background: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', borderRadius: 4, padding: '2px 7px', textDecoration: 'none' }}>
              {mediumCount} Med
            </Link>
          )}
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>·  {totalV} total open</span>
          {activeScans > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--status-success)' }}>
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--status-success)', display: 'inline-block', animation: 'ptk-ping 1.2s ease-out infinite' }} />
              {activeScans} running
            </span>
          )}
        </div>
      </div>

      {/* Delta */}
      <div style={{ padding: '16px 20px', borderRight: '1px solid var(--border-default)', flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 5, minWidth: 152 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: newThisWeek > 0 ? 'var(--sev-critical)' : 'var(--border-strong)', flexShrink: 0, display: 'block' }} />
          <span style={{ color: newThisWeek > 0 ? 'var(--sev-critical-text)' : 'var(--text-muted)' }}>
            {newThisWeek > 0 ? `+${newThisWeek} new this week` : 'No new findings'}
          </span>
        </div>
        {fixedTotal > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--status-success)', flexShrink: 0, display: 'block' }} />
            <span style={{ color: 'var(--status-success)' }}>{fixedTotal} resolved</span>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--accent-primary)', opacity: 0.6, flexShrink: 0, display: 'block' }} />
          <span style={{ color: 'var(--text-muted)' }}>{scansThisWeek} scan{scansThisWeek !== 1 ? 's' : ''} this week</span>
        </div>
      </div>

      {/* Actions */}
      <div style={{ padding: '16px 20px', flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
        <Link href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-md)', textDecoration: 'none', whiteSpace: 'nowrap' as const, transition: 'opacity 0.12s' }}
          onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
          onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
          <Play size={11} fill="currentColor" /> New Scan
        </Link>
        {criticalCount > 0 ? (
          <Link href="/dashboard/findings?severity=critical" style={{ display: 'inline-flex', alignItems: 'center', padding: '7px 14px', fontSize: 12, fontWeight: 500, color: 'var(--sev-critical-text)', backgroundColor: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)', borderRadius: 'var(--radius-md)', textDecoration: 'none', whiteSpace: 'nowrap' as const }}>
            View critical →
          </Link>
        ) : (
          <Link href="/dashboard/findings" style={{ display: 'inline-flex', alignItems: 'center', padding: '7px 14px', fontSize: 12, color: 'var(--text-secondary)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', textDecoration: 'none', whiteSpace: 'nowrap' as const }}>
            All findings →
          </Link>
        )}
      </div>
    </div>
  );
}

// ─── OperationsRail ───────────────────────────────────────────────────────────

interface OpScan { id: string; target: string; status: string; started_at: string; tools_used?: string[] }

function OperationsRail({ running, failed }: { running: OpScan[]; failed: OpScan[] }) {
  if (running.length === 0 && failed.length === 0) return null;
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-card)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderBottom: '1px solid var(--border-subtle)' }}>
        <Activity size={11} color="var(--text-muted)" />
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' as const }}>Active Operations</span>
        {failed.length > 0 && (
          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--status-error)', background: 'var(--status-error-bg)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 3, padding: '1px 5px' }}>
            {failed.length} failed
          </span>
        )}
        {running.length > 0 && (
          <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--status-success)', background: 'var(--status-running-bg)', border: '1px solid var(--status-running-border)', borderRadius: 3, padding: '1px 5px' }}>
            {running.length} running
          </span>
        )}
      </div>
      <div style={{ padding: '8px 12px', display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none' as const }}>
        {failed.map(scan => (
          <Link key={scan.id} href={`/dashboard/scans/${scan.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: '10px 14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--status-error-bg)', border: '1px solid rgba(239,68,68,0.25)', textDecoration: 'none', flexShrink: 0, minWidth: 200, maxWidth: 260 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <XCircle size={11} color="var(--status-error)" strokeWidth={2} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>{scan.target}</span>
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>failed · {timeAgo(scan.started_at)}</span>
          </Link>
        ))}
        {running.map(scan => (
          <Link key={scan.id} href={`/dashboard/scans/${scan.id}`} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '10px 14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textDecoration: 'none', flexShrink: 0, minWidth: 200, maxWidth: 260 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--status-success)', display: 'block', flexShrink: 0, animation: 'ptk-ping 1.2s ease-out infinite' }} />
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'var(--font-mono)' }}>{scan.target}</span>
            </div>
            <div style={{ height: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: 'var(--bg-hover)', position: 'relative' }}>
              <div style={{ position: 'absolute', height: '100%', borderRadius: 2, width: '45%', backgroundColor: 'var(--accent-primary)', animation: 'dash-scan-progress 2s ease-in-out infinite' }} />
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>started {timeAgo(scan.started_at)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExtendedDashboardData extends DashboardData {
  scheduled_scans?: { total: number; active: number };
  top_targets?:     { target: string; scan_count: number; total_findings: number }[];
  last_scan_at?:    string | null;
  tool_usage?:      { tool: string; count: number; percent: number }[];
}

interface SavedTarget {
  id: string; host: string; is_group: boolean;
  open_findings_critical?: number;
  open_findings_high?:     number;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { user } = useAuth();
  const [data,         setData]         = useState<ExtendedDashboardData | null>(null);
  const [targets,      setTargets]      = useState<SavedTarget[]>([]);
  const [isLoading,    setIsLoading]    = useState(true);
  const [error,        setError]        = useState('');
  const [targetIdMap,  setTargetIdMap]  = useState<Record<string, string>>({});
  const [scoreHistory, setScoreHistory] = useState<{ score: number; recorded_at: string }[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [dash, targetsRes, scoreRes] = await Promise.all([
        dashboardService.getDashboard(),
        ptkClient.get('/api/v1/targets', { params: { limit: 200, is_group: false } }),
        ptkClient.get('/api/v1/dashboard/score-history').catch(() => ({ data: [] })),
      ]);
      setData(dash as ExtendedDashboardData);
      setScoreHistory(Array.isArray(scoreRes.data) ? scoreRes.data : (scoreRes.data?.data ?? []));
      const items: SavedTarget[] = Array.isArray(targetsRes.data) ? targetsRes.data : (targetsRes.data?.items ?? []);
      setTargets(items);
      const map: Record<string, string> = {};
      items.forEach(t => { map[t.host.toLowerCase().trim()] = t.id; });
      setTargetIdMap(map);
    } catch {
      if (!silent) setError('Failed to load dashboard data');
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const activeScans = data?.scan_stats?.active_scans ?? 0;
  useEffect(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => fetchDashboard(true), activeScans > 0 ? 10_000 : 30_000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeScans, fetchDashboard]);

  if (isLoading) return <DashboardSkeleton />;

  const fullName   = getFullName(user);

  // Show error banner + retry when the API failed and we have no cached data
  if (error && !data) {
    return (
      <div style={{ padding: '48px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, fontFamily: 'var(--font-sans)' }}>
        <p style={{ fontSize: 14, color: 'var(--danger)', margin: 0 }}>{error}</p>
        <button
          onClick={() => fetchDashboard()}
          style={{ fontSize: 12, padding: '7px 16px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', cursor: 'pointer' }}
        >
          Retry
        </button>
      </div>
    );
  }

  const vuln       = data?.vulnerability_stats;
  const scans      = data?.scan_stats;
  const insights   = data?.quick_insights;
  const totalV     = vuln?.total_vulnerabilities ?? 0;
  const score      = Math.round(insights?.security_score ?? 0);
  const recentScans  = data?.recent_scans ?? [];
  const activityTrend = data?.activity_trend ?? [];

  const hasAnyData = (scans?.total_scans ?? 0) > 0;
  if (!hasAnyData) return <DashboardEmpty fullName={fullName} />;

  const criticalCount = vuln?.by_severity?.critical ?? 0;
  const highCount     = vuln?.by_severity?.high     ?? 0;
  const mediumCount   = vuln?.by_severity?.medium   ?? 0;
  const newThisWeek   = vuln?.new_this_week         ?? 0;
  const fixedTotal    = vuln?.fixed_vulnerabilities ?? 0;
  const scansThisWeek = scans?.this_week            ?? 0;

  const ACTIVE_STATUSES = new Set(['queued', 'initializing', 'running', 'cancelling']);
  const FAILED_STATUSES = new Set(['failed', 'timeout']);
  const runningScans = recentScans.filter((s: any) => ACTIVE_STATUSES.has(s.status));
  const failedScans  = recentScans.filter((s: any) => FAILED_STATUSES.has(s.status));

  const needsAttention: { target: string; id?: string; critical: number; high: number; total: number }[] = [];
  for (const t of targets) {
    const crit = t.open_findings_critical ?? 0;
    const high = t.open_findings_high ?? 0;
    if (crit > 0 || high > 0) needsAttention.push({ target: t.host, id: t.id, critical: crit, high, total: crit + high });
  }
  const topTargets = data?.top_targets ?? [];
  const attentionList = needsAttention.length > 0
    ? needsAttention.slice(0, 5)
    : topTargets.filter(t => t.total_findings > 0).slice(0, 5)
        .map(t => ({ target: t.target, id: targetIdMap[t.target.toLowerCase().trim()], critical: 0, high: 0, total: t.total_findings }));

  return (
    <div style={{ backgroundColor: 'var(--bg-primary)', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)', maxWidth: 'var(--content-max-width)', margin: '0 auto', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      <h1 style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap', border: 0 }}>Dashboard</h1>
      <style>{`
        @keyframes dash-scan-progress { 0% { transform: translateX(-100%); width: 45%; } 100% { transform: translateX(260%); width: 45%; } }
        @keyframes dash-spin { 100% { transform: rotate(360deg); } }
        .soc-grid { display: grid; grid-template-columns: minmax(0,1.38fr) minmax(0,1fr); gap: 16px; align-items: start; }
        .posture-hero { flex-wrap: wrap; }
        @media (max-width: 900px) { .soc-grid { grid-template-columns: 1fr !important; } }
        @media (max-width: 740px) { .posture-hero { flex-direction: column !important; } }
      `}</style>

      {error && (
        <div style={{ fontSize: 12, padding: '8px 14px', borderRadius: 'var(--radius-md)', border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-dim)', color: 'var(--danger-text)' }}>
          {error}
        </div>
      )}

      <TeamWelcomeBanner />
      <DashboardBriefing />

      <PostureHero
        score={score} trend={insights?.trend}
        criticalCount={criticalCount} highCount={highCount} mediumCount={mediumCount} totalV={totalV}
        newThisWeek={newThisWeek} fixedTotal={fixedTotal} scansThisWeek={scansThisWeek} activeScans={activeScans}
      />

      <OperationsRail running={runningScans as any} failed={failedScans as any} />

      <div className="soc-grid">
        <DashboardLeftCol recentScans={recentScans as any} activityTrend={activityTrend} />
        <DashboardRightCol
          totalV={totalV} vulnBySeverity={vuln?.by_severity ?? {}}
          attentionList={attentionList} scoreHistory={scoreHistory}
        />
      </div>
    </div>
  );
}
