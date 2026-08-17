'use client';
// src/features/dashboard/components/DashboardShell.tsx
// FI-3 orchestrator — fetches the dashboard payload, score history, and
// targets in parallel, polls while scans are running, and composes the
// eight FI-3 sections into the executive layout. Handles loading / error /
// empty states. Pure data wiring — no business logic lives here.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/auth-context';
import { getFullName } from '@/features/auth/services/auth.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { dashboardService } from '@/features/dashboard/services/dashboard.service';
import { ONBOARDING_SESSION_KEY } from '@/features/onboarding/onboardingTypes';
import { sessionStore } from '@/lib/store/sessionStore';
import { ptkClient } from '@/lib/api/client';
import { DashboardSkeleton, DashboardEmpty, DashboardNoWorkspace } from './DashboardSkeleton';
import { DashboardHero } from './DashboardHero';
import { QuickActions } from './QuickActions';
import { PlanUsageCard } from './PlanUsageCard';
import { SecurityKpis } from './SecurityKpis';
import { RiskDistribution } from './RiskDistribution';
import { LiveActivity } from './LiveActivity';
import { NeedsAttention } from './NeedsAttention';
import { AiSummary } from './AiSummary';
import { RecentReports } from './RecentReports';
import type { ExtendedDashboardData, DashboardTarget, ScorePoint, RecentScanItem } from './dashboard-types';

type FetchStatus = 'loading' | 'error' | 'done';

const EMPTY_SEVERITY = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };

export function DashboardShell() {
  const { user } = useAuth();
  const fullName = getFullName(user);

  const [data, setData]         = useState<ExtendedDashboardData | null>(null);
  const [targets, setTargets]   = useState<DashboardTarget[]>([]);
  const [scoreHistory, setScoreHistory] = useState<ScorePoint[]>([]);
  const [status, setStatus]     = useState<FetchStatus>('loading');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // V2-CONTEXT-BOOTSTRAP — GET /api/v2/targets 404s WORKSPACE_NOT_FOUND
  // whenever the identity has no active org+workspace (e.g. a personal user
  // who hasn't created/joined an organization — by design, see
  // ContextResolutionService). GET /auth/session resolves the exact same
  // context and is what decides whether targets is even worth calling.
  // Reuses ONBOARDING_SESSION_KEY — the SAME react-query cache entry
  // OnboardingGate already populated moments earlier (staleTime 60s), so this
  // is normally a cache read, not a second network round trip. V1-only
  // sessions (no V2 bearer) are unaffected — this concept is V2-only.
  const hasV2Session = sessionStore.hasSession();
  const sessionQuery = useQuery({
    queryKey: ONBOARDING_SESSION_KEY,
    queryFn: () => authServiceV2.getV2Session(),
    enabled: hasV2Session,
  });
  const workspaceContextResolving = hasV2Session && sessionQuery.isLoading;
  // Fail OPEN on a read error (attempt targets as before — never turn a
  // transient session-read hiccup into a false "no workspace" message) and
  // for V1-only sessions (preserve their existing unconditional behavior).
  const hasWorkspace =
    !hasV2Session || sessionQuery.isError || !!sessionQuery.data?.workspace?.id;

  // Pure fetch — returns results, never sets state. All setState happens in
  // promise callbacks below so the initial effect stays side-effect-free.
  const loadDashboard = useCallback(async (withTargets: boolean) => {
    const [dash, targetsRes, scoreRes] = await Promise.all([
      dashboardService.getDashboard(),
      withTargets
        ? ptkClient.get('/api/v2/targets', { params: { limit: 200 } })
        : Promise.resolve({ data: [] as DashboardTarget[] }),
      ptkClient.get('/api/v2/dashboard/score-history', { params: { days: 30 } }).catch(() => ({ data: [] })),
    ]);
    // V2 /targets has no is_group param yet — filter client-side to preserve
    // the existing is_group=false behavior (dashboard only shows scannable
    // targets, not group nodes).
    const items = (
      Array.isArray(targetsRes.data) ? targetsRes.data : targetsRes.data?.items ?? []
    ).filter((t: DashboardTarget) => !t.is_group) as DashboardTarget[];
    return {
      data: dash as ExtendedDashboardData,
      targets: items,
      scoreHistory: (Array.isArray(scoreRes.data) ? scoreRes.data : scoreRes.data?.data ?? []) as ScorePoint[],
    };
  }, []);

  const applyResults = useCallback((r: { data: ExtendedDashboardData; targets: DashboardTarget[]; scoreHistory: ScorePoint[] }) => {
    setData(r.data);
    setTargets(r.targets);
    setScoreHistory(r.scoreHistory);
    setStatus('done');
  }, []);

  const failLoad = useCallback((err?: unknown) => {
    // Preserve the technical detail (status/code) for debugging even though
    // the card below stays generic — never silently drop it.
    if (err) {
      const e = err as { error?: { code?: string; status_code?: number }; meta?: { request_id?: string | null } };
      console.error('[dashboard] load failed', {
        code: e?.error?.code ?? null,
        status: e?.error?.status_code ?? null,
        request_id: e?.meta?.request_id ?? null,
      });
    }
    // Never drop a dashboard we already rendered — keep last-known data.
    setStatus((prev) => (prev === 'loading' ? 'error' : prev));
  }, []);

  useEffect(() => {
    // Explicit dependency, not a timer — wait for the live workspace-context
    // read to resolve one way or another before firing anything.
    if (workspaceContextResolving) return;
    let cancelled = false;
    loadDashboard(hasWorkspace)
      .then((r) => { if (!cancelled) applyResults(r); })
      .catch((err) => { if (!cancelled) failLoad(err); });
    return () => { cancelled = true; };
  }, [workspaceContextResolving, hasWorkspace, loadDashboard, applyResults, failLoad]);

  // Poll — fast while scans are active, slow otherwise.
  const activeScans = data?.scan_stats?.active_scans ?? 0;
  useEffect(() => {
    if (workspaceContextResolving) return;
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(() => {
      loadDashboard(hasWorkspace).then(applyResults).catch(failLoad);
    }, activeScans > 0 ? 10_000 : 30_000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [activeScans, workspaceContextResolving, hasWorkspace, loadDashboard, applyResults, failLoad]);

  if (workspaceContextResolving || status === 'loading') return <DashboardSkeleton />;

  if (!hasWorkspace) return <DashboardNoWorkspace fullName={fullName} />;

  if (status === 'error' && !data) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-border bg-card px-6 py-14 text-center shadow-card">
        <p className="m-0 text-sm text-[var(--danger-text)]">Failed to load dashboard data</p>
        <button
          type="button"
          onClick={() => { setStatus('loading'); loadDashboard(hasWorkspace).then(applyResults).catch(failLoad); }}
          className="rounded-md border border-border bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:border-[var(--border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          Retry
        </button>
      </div>
    );
  }

  const vuln      = data?.vulnerability_stats;
  const scans     = data?.scan_stats;
  const insights  = data?.quick_insights;
  const totalV    = vuln?.total_vulnerabilities ?? 0;
  const critical  = vuln?.by_severity?.critical ?? 0;
  const high      = vuln?.by_severity?.high ?? 0;
  const score     = Math.round(insights?.security_score ?? 0);

  // Empty first-run state — no scans have ever run.
  if ((scans?.total_scans ?? 0) === 0) {
    return <DashboardEmpty fullName={fullName} />;
  }

  const recentScans = (data?.recent_scans ?? []) as RecentScanItem[];
  const failedScans = recentScans.filter((s) => s.status === 'failed' || s.status === 'timeout');
  const lastScanAt = data?.last_scan_at ?? recentScans.find((s) => s.completed_at)?.completed_at ?? null;

  // Asset types from the target list.
  const typeCount = new Map<string, number>();
  for (const t of targets) {
    const type = t.type || 'unknown';
    typeCount.set(type, (typeCount.get(type) ?? 0) + 1);
  }
  const assetTypes = Array.from(typeCount.entries()).map(([type, count]) => ({ type, count }));

  // FI-3.5 derived metrics — all honest, no new fetches.
  const prevScore = scoreHistory.length >= 2 ? scoreHistory[scoreHistory.length - 2].score : null;
  const assetsScanned = targets.filter((t) => (t.stats?.total_scans ?? 0) > 0).length;
  const atRiskCount = targets.filter(
    (t) => (t.stats?.open_findings_critical ?? 0) > 0 || (t.stats?.open_findings_high ?? 0) > 0 || (t.stats?.total_scans ?? 0) === 0,
  ).length;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="sr-only">Security Dashboard</h1>

      {/* 1 · How healthy are we? */}
      <DashboardHero
        score={score}
        trend={insights?.trend}
        prevScore={prevScore}
        critical={critical}
        high={high}
        totalV={totalV}
        newThisWeek={vuln?.new_this_week ?? 0}
        fixedTotal={vuln?.fixed_vulnerabilities ?? 0}
        scansThisWeek={scans?.this_week ?? 0}
        activeScans={activeScans}
        lastScanAt={lastScanAt}
        assetsScanned={assetsScanned}
        assetsTotal={targets.length}
        scoreHistory={scoreHistory}
      />

      {/* 2 · What can I do right now? */}
      <QuickActions />

      {/* Subscription & Live Usage Quotas */}
      <PlanUsageCard />

      {/* 3 · At-a-glance numbers */}
      <SecurityKpis
        assets={targets.length}
        scans={scans?.total_scans ?? 0}
        findings={totalV}
        critical={critical}
        high={high}
        resolved={vuln?.fixed_vulnerabilities ?? 0}
        newThisWeek={vuln?.new_this_week ?? 0}
        scansThisWeek={scans?.this_week ?? 0}
      />

      {/* 4 · What needs attention? — promoted to a full-width panel */}
      <NeedsAttention
        failedScans={failedScans}
        openFindings={critical + high}
        atRiskCount={atRiskCount}
      />

      {/* 5 · Where is the risk? — operational analytics */}
      <RiskDistribution
        bySeverity={vuln?.by_severity ?? EMPTY_SEVERITY}
        assetTypes={assetTypes}
        scoreHistory={scoreHistory}
      />

      {/* 6 · What is happening now? + 7 · What should we do? */}
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <LiveActivity recentScans={recentScans} className="lg:col-span-1" />
        <AiSummary className="lg:col-span-1" />
      </div>

      {/* 8 · What have we shipped? */}
      <RecentReports />
    </div>
  );
}
