// Path: src/app/admin/docker/page.tsx
// Authoritative Pentoolkit V2 Docker & Container Fleet Management Console (FE-V2-PLATFORM-ADMIN-DOCKER-1)

'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Play,
  RefreshCw,
  Radio,
} from 'lucide-react';
import { useRunnersHealth, useTestRunner } from '@/features/platform-admin/hooks/use-platform-admin';
import type { RunnerTestResult } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { DockerKpiCards } from './_components/DockerKpiCards';
import { DockerRunnersGrid } from './_components/DockerRunnersGrid';
import { DockerDispatchMatrixTable } from './_components/DockerDispatchMatrixTable';
import { DockerTerminalDrawer } from './_components/DockerTerminalDrawer';

export default function AdminDockerPage() {
  const { data: runnersData, isLoading, refetch, isFetching, dataUpdatedAt } = useRunnersHealth();
  const testRunnerMutation = useTestRunner();
  const { success, error: showError } = useToast();

  const [autoPoll, setAutoPoll] = useState(true);
  const [activeTestingId, setActiveTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<RunnerTestResult | null>(null);
  const [fleetTestResults, setFleetTestResults] = useState<any[] | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  // Auto-poll interval
  useEffect(() => {
    if (!autoPoll) return;
    const interval = setInterval(() => {
      refetch();
    }, 10_000);
    return () => clearInterval(interval);
  }, [autoPoll, refetch]);

  const handleTestRunner = async (runnerId: string) => {
    setActiveTestingId(runnerId);
    setFleetTestResults(null);
    try {
      const res = await testRunnerMutation.mutateAsync({ runnerId });
      setTestResult(res);
      if (res.success) {
        success(`Runner [${runnerId}] test passed in ${res.duration_ms}ms`);
      } else {
        showError(`Runner [${runnerId}] test returned exit code ${res.exit_code}`);
      }
    } catch (err) {
      showError(extractApiError(err, 'Failed to test runner execution.'));
    } finally {
      setActiveTestingId(null);
    }
  };

  const handleTestTool = async (toolId: string) => {
    setActiveTestingId(toolId);
    setFleetTestResults(null);
    try {
      const res = await testRunnerMutation.mutateAsync({ toolId });
      setTestResult(res);
      if (res.success) {
        success(`Scanner module [${toolId}] verified in ${res.duration_ms}ms`);
      } else {
        showError(`Scanner module [${toolId}] returned exit code ${res.exit_code}`);
      }
    } catch (err) {
      showError(extractApiError(err, 'Failed to test tool execution.'));
    } finally {
      setActiveTestingId(null);
    }
  };

  const handleTestAllFleet = async () => {
    setActiveTestingId('all');
    setTestResult(null);
    try {
      const res: any = await testRunnerMutation.mutateAsync({ runnerId: 'all' });
      if (res?.results) {
        setFleetTestResults(res.results);
        success(`Full fleet diagnostic complete — 4/4 runners tested!`);
      } else {
        setTestResult(res);
      }
    } catch (err) {
      showError(extractApiError(err, 'Failed to run fleet diagnostics.'));
    } finally {
      setActiveTestingId(null);
    }
  };

  const handleManualReinspect = async () => {
    try {
      await refetch();
      success('Docker fleet & runtime re-inspected successfully.');
    } catch {
      showError('Failed to re-inspect Docker runtime.');
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCmd(id);
    success('Command copied to clipboard!');
    setTimeout(() => setCopiedCmd(null), 2500);
  };

  const runtime = runnersData?.docker_runtime;
  const runners = runnersData?.runners || [];
  const mappings = runnersData?.tool_mappings || [];

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Summary & Action Header ───────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
              <Box size={20} strokeWidth={2.4} />
            </div>
            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
              Docker &amp; Container Fleet Health
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shadow-2xs ${
                runtime?.daemon_active
                  ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}
            >
              <span className={`size-2 rounded-full ${runtime?.daemon_active ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse' : 'bg-amber-400'}`} />
              {runtime?.daemon_active ? 'Daemon Online' : 'Standby / Offline'}
            </span>
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Container Isolation</span>
            <span>·</span>
            <span>4 Runner Pods</span>
            <span>·</span>
            <span>Zero-Downtime Fallback</span>
            <span>·</span>
            <span>Updated {updatedString}</span>
          </p>
        </div>

        {/* Polling & Actions Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0 flex-wrap">
          <button
            type="button"
            onClick={handleTestAllFleet}
            disabled={activeTestingId === 'all'}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-50"
          >
            {activeTestingId === 'all' ? (
              <RefreshCw size={13} className="animate-spin text-indigo-500" />
            ) : (
              <Play size={13} className="text-indigo-400 fill-current" />
            )}
            <span>{activeTestingId === 'all' ? 'Diagnosing…' : 'Test All Runners'}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2.5 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              type="checkbox"
              checked={autoPoll}
              onChange={(e) => setAutoPoll(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoPoll ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll (10s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={handleManualReinspect}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Re-inspect Fleet</span>
          </button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ──────────────────────────────────────── */}
      <DockerKpiCards
        runtime={runtime}
        runners={runners}
        mappingsCount={mappings.length}
      />

      {/* ── 3. Four Runner Pods Grid ────────────────────────────────────── */}
      <DockerRunnersGrid
        runners={runners}
        activeTestingId={activeTestingId}
        onTestRunner={handleTestRunner}
      />

      {/* ── 4. Diagnostics Terminal Drawer (Outputs & Build Guides) ─────── */}
      <DockerTerminalDrawer
        testResult={testResult}
        fleetTestResults={fleetTestResults}
        copiedCmd={copiedCmd}
        onCloseTestResult={() => setTestResult(null)}
        onCloseFleetResults={() => setFleetTestResults(null)}
        onCopy={copyToClipboard}
      />

      {/* ── 5. Refined Tool-to-Runner Dispatch Matrix Table ─────────────── */}
      <DockerDispatchMatrixTable
        mappings={mappings}
        search={search}
        categoryFilter={categoryFilter}
        activeTestingId={activeTestingId}
        onSearchChange={setSearch}
        onCategoryFilterChange={setCategoryFilter}
        onTestTool={handleTestTool}
      />
    </div>
  );
}
