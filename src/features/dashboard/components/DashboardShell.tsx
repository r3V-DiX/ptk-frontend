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
import { logger } from '@/lib/utils/logger';
import { DashboardSkeleton, DashboardEmpty, DashboardNoWorkspace } from './DashboardSkeleton';
import { DashboardHero } from './DashboardHero';
import { PlanUsageCard } from './PlanUsageCard';
import { SecurityKpis } from './SecurityKpis';
import { SecurityExposureAndCoverage } from './SecurityExposureAndCoverage';
import { SeverityDistributionCard } from './RiskDistribution';
import { LiveActivity } from './LiveActivity';
import { NeedsAttention } from './NeedsAttention';
import { AiSummary } from './AiSummary';
import { RecentReports } from './RecentReports';
import type { ExtendedDashboardData, DashboardTarget, ScorePoint, RecentScanItem } from './dashboard-types';

type FetchStatus = 'loading' | 'error' | 'done';

const EMPTY_SEVERITY = { critical: 0, high: 0, medium: 0, low: 0, info: 0 };

export function DashboardShell() {
  const { user, activeOrgId, activeWorkspaceId } = useAuth();
  const fullName = getFullName(user);

  const [data, setData] = useState<ExtendedDashboardData | null>(null);
  const [targets, setTargets] = useState<DashboardTarget[]>([]);
  const [scoreHistory, setScoreHistory] = useState<ScorePoint[]>([]);
  const [status, setStatus] = useState<FetchStatus>('loading');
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
    queryKey: [...ONBOARDING_SESSION_KEY, activeOrgId, activeWorkspaceId],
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
      logger.error('[dashboard] load failed', {
        code: e?.error?.code ?? null,
        status: e?.error?.status_code ?? null,
        request_id: e?.meta?.request_id ?? null,
      });
    }
    // Never drop a dashboard we already rendered — keep last-known data.
    setStatus((prev) => (prev === 'loading' ? 'error' : prev));
  }, []);

  // Reset status to loading during render when org or workspace context changes (React 19 pattern)
  const currentContext = `${activeOrgId ?? ''}:${activeWorkspaceId ?? ''}`;
  const [prevContext, setPrevContext] = useState(currentContext);
  if (prevContext !== currentContext) {
    setPrevContext(currentContext);
    setStatus('loading');
  }

  useEffect(() => {
    if (workspaceContextResolving) return;
    let cancelled = false;
    loadDashboard(hasWorkspace)
      .then((r) => { if (!cancelled) applyResults(r); })
      .catch((err) => { if (!cancelled) failLoad(err); });
    return () => { cancelled = true; };
  }, [workspaceContextResolving, hasWorkspace, activeOrgId, activeWorkspaceId, loadDashboard, applyResults, failLoad]);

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
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-12 text-center shadow-xs">
        <h2 className="text-base font-bold text-[var(--text-primary)]">Unable to load security dashboard</h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">Check your network connection and credentials.</p>
        <button
          type="button"
          onClick={() => { setStatus('loading'); loadDashboard(hasWorkspace).then(applyResults).catch(failLoad); }}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--text-inverse)] transition-all hover:bg-[var(--accent-primary-hover)] shadow-2xs"
        >
          Retry
        </button>
      </div>
    );
  }

  const vuln = data?.vulnerability_stats;
  const scans = data?.scan_stats;
  const insights = data?.quick_insights;
  const totalV = vuln?.total_vulnerabilities ?? 0;
  const critical = vuln?.by_severity?.critical ?? 0;
  const high = vuln?.by_severity?.high ?? 0;
  const hasCompletedScans = (scans?.completed_scans ?? 0) > 0;
  const score = hasCompletedScans && insights?.security_score != null
    ? Math.round(insights.security_score)
    : null;

  if ((scans?.total_scans ?? 0) === 0 && targets.length === 0) {
    return (
      <DashboardEmpty
        fullName={fullName}
        totalTargets={targets.length}
        totalScans={scans?.total_scans ?? 0}
        criticalFindings={critical}
        securityScore={score ?? 0}
      />
    );
  }

  const recentScans = (data?.recent_scans ?? []) as RecentScanItem[];
  const failedScans = recentScans.filter((s) => s.status === 'failed' || s.status === 'timeout');
  const lastScanAt = data?.last_scan_at ?? recentScans.find((s) => s.completed_at)?.completed_at ?? null;

  const prevScore = scoreHistory.length >= 2 ? scoreHistory[scoreHistory.length - 2].score : null;
  const assetsScanned = targets.filter((t) => (t.stats?.total_scans ?? 0) > 0).length;
  const atRiskCount = targets.filter(
    (t) => (t.stats?.open_findings_critical ?? 0) > 0 || (t.stats?.open_findings_high ?? 0) > 0 || (t.stats?.total_scans ?? 0) === 0,
  ).length;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <h1 className="sr-only">Security Dashboard</h1>

      {/* ── ZONE 1: Executive Security Overview (7:5 Primary Posture & Supporting Telemetry) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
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
          className="lg:col-span-7 flex flex-col justify-between"
        />

        <SecurityExposureAndCoverage
          totalV={totalV}
          critical={critical}
          high={high}
          newThisWeek={vuln?.new_this_week ?? 0}
          assetsTotal={targets.length}
          assetsScanned={assetsScanned}
          atRiskAssets={atRiskCount}
          className="lg:col-span-5 flex flex-col justify-between"
        />
      </div>

      {/* ── Executive Security KPI Strip (6-col interactive drilldowns) ── */}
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

      {/* ── ZONE 2: Operational Action & AI Triage Center (7:5 layout) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <NeedsAttention
          failedScans={failedScans}
          openFindings={critical + high}
          criticalCount={critical}
          highCount={high}
          atRiskCount={atRiskCount}
          className="lg:col-span-7 flex flex-col justify-between"
        />

        <AiSummary
          score={score}
          scoreHistory={scoreHistory}
          className="lg:col-span-5 flex flex-col justify-between"
        />
      </div>

      {/* ── ZONE 3: Deep Telemetry & Live Activity Stream (5:7 layout) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <SeverityDistributionCard
          bySeverity={vuln?.by_severity ?? EMPTY_SEVERITY}
          className="lg:col-span-5 flex flex-col justify-between"
        />

        <LiveActivity
          recentScans={recentScans}
          className="lg:col-span-7"
        />
      </div>

      {/* ── ZONE 4: Deliverables & Supporting Capacity ── */}
      <RecentReports className="w-full" />

      <PlanUsageCard />
    </div>
  );
}
