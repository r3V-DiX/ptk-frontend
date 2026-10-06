// Path: src/app/admin/dashboard/page.tsx
// Authoritative Pentoolkit V2 Platform Admin Overview & Control Plane Dashboard (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  usePlatformOverview,
  usePlatformHealth,
  usePlatformAuditLogs,
  usePlatformTools,
  usePlatformPlans,
} from '@/features/platform-admin/hooks/use-platform-admin';
import { useAdminLiveHealth, useAdminLiveScans, useAdminLiveAuditLogs } from '@/features/platform-admin/hooks/use-admin-live-stream';
import { useToast } from '@/contexts/toast-context';

import { DashboardHeader } from './_components/DashboardHeader';
import { DashboardAlertBanner } from './_components/DashboardAlertBanner';
import { DashboardKpiCards } from './_components/DashboardKpiCards';
import { DashboardTelemetryGrid } from './_components/DashboardTelemetryGrid';
import { DashboardBrokerQueues } from './_components/DashboardBrokerQueues';
import { DashboardAuditLogs } from './_components/DashboardAuditLogs';
import { DashboardTechnicalDetails } from './_components/DashboardTechnicalDetails';

export default function AdminDashboardPage() {
  const { success } = useToast();
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Live WebSocket streams for Health, Scans, and Audit Logs
  const { isConnected: isHealthWsConnected, lastHealthAt } = useAdminLiveHealth();
  const { isConnected: isScansWsConnected, lastEventAt: lastScanWsAt } = useAdminLiveScans();
  const { isConnected: isAuditWsConnected, lastAuditAt } = useAdminLiveAuditLogs();

  const isWsLive = isHealthWsConnected || isScansWsConnected || isAuditWsConnected;
  const lastWsStreamAt = [lastHealthAt, lastScanWsAt, lastAuditAt].filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0] || null;

  // Queries
  const {
    data: overview,
    isLoading: overviewLoading,
    error: overviewError,
    refetch: refetchOverview,
    dataUpdatedAt: overviewUpdatedAt,
  } = usePlatformOverview();

  const {
    data: health,
    isLoading: healthLoading,
    refetch: refetchHealth,
    dataUpdatedAt: healthUpdatedAt,
  } = usePlatformHealth({
    refetchInterval: autoRefresh ? (isWsLive ? false : 15_000) : false,
  });

  const {
    data: auditLogs,
    isLoading: logsLoading,
    refetch: refetchLogs,
  } = usePlatformAuditLogs({ limit: 8 });

  const {
    data: tools,
    refetch: refetchTools,
  } = usePlatformTools();

  const {
    data: plans,
    refetch: refetchPlans,
  } = usePlatformPlans();

  // Auto-polling interval for non-health queries (only active during offline fallback)
  useEffect(() => {
    if (!autoRefresh || isWsLive) return;
    const interval = setInterval(() => {
      refetchOverview();
      refetchLogs();
      refetchTools();
    }, 30_000);
    return () => clearInterval(interval);
  }, [autoRefresh, isWsLive, refetchOverview, refetchLogs, refetchTools]);

  const handleManualRefresh = async () => {
    await Promise.all([
      refetchOverview(),
      refetchHealth(),
      refetchLogs(),
      refetchTools(),
      refetchPlans(),
    ]);
    success('Platform Control Plane telemetry synchronized.');
  };

  const metrics = overview?.metrics;
  const status = health?.status ?? overview?.health_summary?.status ?? 'healthy';
  const environment = health?.application?.environment ?? health?.environment ?? 'Production';
  const version = health?.application?.version ?? health?.version ?? '2.0.0';
  const uptime = health?.host?.uptime_formatted ?? health?.application?.uptime_formatted ?? '99.99%';
  const platformAdminsCount = metrics?.platform_admins ?? 0;

  const latestUpdate = Math.max(overviewUpdatedAt || 0, healthUpdatedAt || 0);
  const secondsAgo = latestUpdate ? Math.max(0, Math.floor((Date.now() - latestUpdate) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  const isRefreshing = overviewLoading || healthLoading;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Platform Control Plane Header & Quick Action Dock ───── */}
      <DashboardHeader
        status={status}
        environment={environment}
        version={version}
        uptime={uptime}
        platformAdminsCount={platformAdminsCount}
        autoRefresh={autoRefresh}
        onAutoRefreshToggle={setAutoRefresh}
        onRefresh={handleManualRefresh}
        isLoading={isRefreshing}
        updatedString={updatedString}
        isLive={isWsLive}
        lastStreamAt={lastWsStreamAt}
      />

      {/* ── 2. Error Fallback Banner (if API fails) ────────────────── */}
      {overviewError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={16} className="text-rose-400 shrink-0" />
            <span>
              Failed to load platform overview metrics. Please verify network connectivity and root permissions.
            </span>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="underline font-bold text-xs text-rose-200 hover:text-white shrink-0 ml-4 cursor-pointer"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* ── 3. Operational Alert Area (or Nominal Banner) ──────────── */}
      <DashboardAlertBanner alerts={health?.alerts} />

      {/* ── 4. Core Telemetry KPI Cards (4 Distinct Bold Cards) ─────── */}
      <DashboardKpiCards metrics={metrics} />

      {/* ── 5. Operational Telemetry Grid (Health, Fleet & Plans) ───── */}
      <DashboardTelemetryGrid
        health={health}
        tools={Array.isArray(tools) ? tools : []}
        plans={Array.isArray(plans) ? plans : []}
      />

      {/* ── 6. Scanner Fleet & Broker Queue Execution Telemetry ─────── */}
      <DashboardBrokerQueues health={health} />

      {/* ── 7. Recent Administrative & Security Audit Trail ─────────── */}
      <DashboardAuditLogs
        logs={auditLogs?.items}
        isLoading={logsLoading}
      />

      {/* ── 8. Collapsible Low-Level Infrastructure Specifications ──── */}
      <DashboardTechnicalDetails health={health} />
    </div>
  );
}
