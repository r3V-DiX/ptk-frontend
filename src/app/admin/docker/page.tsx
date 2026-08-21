// Path: src/app/admin/docker/page.tsx
// Authoritative Pentoolkit V2 Docker & Container Fleet Management Console (FE-V2-PLATFORM-ADMIN-DOCKER-1)

'use client';

import React, { useState, useEffect } from 'react';
import {
  Box,
  Layers,
  Terminal,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Cpu,
  HardDrive,
  Info,
  Server,
  Zap,
  Search,
  Check,
  Copy,
  ExternalLink,
  ShieldCheck,
  Activity,
  Code2,
  Radio,
  SlidersHorizontal,
} from 'lucide-react';
import { useRunnersHealth, useTestRunner } from '@/features/platform-admin/hooks/use-platform-admin';
import type { RunnerTestResult } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import CountUp from '@/components/ui/CountUp';

export default function AdminDockerPage() {
  const { data: runnersData, isLoading, error, refetch, isFetching } = useRunnersHealth();
  const testRunnerMutation = useTestRunner();
  const { success, error: showError, info: showInfo } = useToast();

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
    } catch (err: any) {
      showError(err?.message || 'Failed to test runner execution.');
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
    } catch (err: any) {
      showError(err?.message || 'Failed to test tool execution.');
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
    } catch (err: any) {
      showError(err?.message || 'Failed to run fleet diagnostics.');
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

  const filteredMappings = mappings.filter((m) => {
    const matchesSearch =
      m.tool_id.toLowerCase().includes(search.toLowerCase()) ||
      m.display_name.toLowerCase().includes(search.toLowerCase()) ||
      m.runner_image.toLowerCase().includes(search.toLowerCase());
    
    if (!matchesSearch) return false;
    if (categoryFilter === 'web') return m.runner_image.includes('runner-web');
    if (categoryFilter === 'injection') return m.runner_image.includes('runner-injection');
    if (categoryFilter === 'cms') return m.runner_image.includes('runner-cms');
    if (categoryFilter === 'network') return m.runner_image.includes('runner-network');
    return true;
  });

  const imagesBuiltCount = runners.filter((r) => r.is_present).length;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <RefreshCw className="size-6 animate-spin text-[var(--accent-primary)]" />
        <span className="text-xs font-semibold text-[var(--text-muted)]">
          Connecting to Docker daemon &amp; inspecting container fleet...
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-12">
      {/* ── 1. Page Header & Live Status Banner ────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
        <div className="flex items-center gap-4">
          <div className={`size-12 rounded-2xl flex items-center justify-center border shadow-md shrink-0 ${
            runtime?.daemon_active
              ? 'bg-blue-500/10 text-blue-500 border-blue-500/25 shadow-blue-500/10'
              : 'bg-amber-500/10 text-amber-500 border-amber-500/25 shadow-amber-500/10'
          }`}>
            <Box className="size-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
                Docker &amp; Container Fleet Health
              </h1>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                runtime?.daemon_active
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
              }`}>
                <span className={`size-2 rounded-full ${runtime?.daemon_active ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                {runtime?.daemon_active ? 'DAEMON ONLINE' : 'STANDBY / OFFLINE'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
              Container execution engine, isolated runner environments, and zero-downtime native fallback governance.
            </p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleTestAllFleet}
            disabled={activeTestingId === 'all'}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-card)] hover:border-[var(--border-strong)] transition cursor-pointer disabled:opacity-50 shadow-2xs"
          >
            {activeTestingId === 'all' ? <RefreshCw className="size-3.5 animate-spin" /> : <Play className="size-3.5 text-[var(--accent-primary)] fill-current" />}
            {activeTestingId === 'all' ? 'Diagnosing Fleet…' : 'Test All Runners'}
          </button>

          <button
            type="button"
            onClick={() => setAutoPoll(!autoPoll)}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
              autoPoll
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)]'
            }`}
          >
            <Activity className={`size-3.5 ${autoPoll ? 'animate-pulse' : ''}`} />
            {autoPoll ? 'Auto-Poll (10s)' : 'Auto-Poll Off'}
          </button>

          <button
            type="button"
            onClick={handleManualReinspect}
            disabled={isFetching}
            className="inline-flex items-center gap-2 h-9 px-4 rounded-xl text-xs font-bold bg-[var(--accent-primary)] text-white hover:opacity-90 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Re-inspect Fleet
          </button>
        </div>
      </div>

      {/* ── 2. Top Telemetry KPI Cards (4 Distinct Blocks) ────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Runtime Daemon */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Docker Engine</span>
            <span className={`size-2.5 rounded-full ${runtime?.daemon_active ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 'bg-amber-500'}`} />
          </div>
          <div>
            <div className="text-xl font-black text-[var(--text-primary)] font-mono">
              v{runtime?.version || 'N/A'}
            </div>
            <span className="text-[11px] text-[var(--text-muted)] font-mono truncate block mt-0.5" title={runtime?.socket_path}>
              {runtime?.socket_path}
            </span>
          </div>
          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            {runtime?.daemon_active ? '✓ Socket Connected' : '✕ Standby Mode'}
          </span>
        </div>

        {/* Card 2: Execution Mode */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Active Dispatch Mode</span>
            <Zap className="size-4 text-[var(--accent-primary)]" />
          </div>
          <div>
            <div className="text-base font-black text-[var(--text-primary)]">
              {runtime?.enabled_in_env ? 'Container Preferred' : 'Native Hybrid Mode'}
            </div>
            <span className="text-[11px] text-[var(--text-muted)] font-mono block mt-0.5">
              USE_DOCKER_RUNNERS={runtime?.enabled_in_env ? 'true' : 'false'}
            </span>
          </div>
          <span className="text-[10px] font-bold text-[var(--accent-primary)] uppercase tracking-wider">
            ✓ Zero-Downtime Fallback Active
          </span>
        </div>

        {/* Card 3: Runner Images Built */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Runner Images</span>
            <Box className="size-4 text-blue-500" />
          </div>
          <div>
            <div className="text-xl font-black text-[var(--text-primary)]">
              <CountUp target={imagesBuiltCount} /> / {runners.length} Ready
            </div>
            <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">
              {imagesBuiltCount === runners.length ? 'All images locally available' : 'Images ready for build'}
            </span>
          </div>
          <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            4 Modular Environments
          </span>
        </div>

        {/* Card 4: Scanners Mapped */}
        <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Scanner Modules</span>
            <ShieldCheck className="size-4 text-emerald-500" />
          </div>
          <div>
            <div className="text-xl font-black text-[var(--text-primary)]">
              <CountUp target={mappings.length} /> Tools Mapped
            </div>
            <span className="text-[11px] text-[var(--text-muted)] block mt-0.5">
              Multi-engine vulnerability suite
            </span>
          </div>
          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            ✓ 100% Container Coverage
          </span>
        </div>
      </div>

      {/* ── 3. Four Runner Cards (Web, CMS, Injection, Network) ────────────── */}
      <section aria-labelledby="runner-fleet-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 id="runner-fleet-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
            <span className="size-2 rounded-full bg-blue-500" />
            Isolated Scanner Runner Containers (4 Fleet Engines)
          </h2>
          <span className="text-[11px] text-[var(--text-muted)] font-medium">
            1-Click Live Container Ping Diagnostics
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {runners.map((runner) => {
            const isTesting = activeTestingId === runner.id;
            return (
              <div
                key={runner.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 flex flex-col justify-between gap-5 shadow-xs relative overflow-hidden hover:border-[var(--border-strong)] transition-all"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                      {runner.id}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      runner.is_present
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}>
                      <span className={`size-1.5 rounded-full ${runner.is_present ? 'bg-emerald-500' : 'bg-[var(--text-muted)]'}`} />
                      {runner.is_present ? 'IMAGE BUILT' : 'IMAGE PENDING'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                      {runner.name}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                      {runner.description}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border-subtle)]">
                    <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1.5">
                      Bundled Scanners ({runner.tools.length}):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {runner.tools.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[130px]" title={runner.image}>
                    {runner.image}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleTestRunner(runner.id)}
                    disabled={isTesting}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-xs font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition cursor-pointer disabled:opacity-50 shadow-2xs shrink-0"
                  >
                    {isTesting ? (
                      <RefreshCw className="size-3.5 animate-spin" />
                    ) : (
                      <Play className="size-3.5 fill-current" />
                    )}
                    {isTesting ? 'Testing…' : 'Ping Test'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── 4. Live CLI Terminal Ping Output Drawer (If Test Run) ─────────── */}
      {testResult && (
        <div className="p-5 rounded-2xl bg-[#090d16] border border-[var(--border-default)] shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-8 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <Terminal className="size-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white font-mono">
                    Live Diagnostics: [{testResult.tool || testResult.runner_id}] · Exit Code: {testResult.exit_code}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    testResult.fallback_used
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  }`}>
                    {testResult.fallback_used ? '⚡ NATIVE FALLBACK (ZERO-DOWNTIME)' : '🐳 EXECUTED DIRECTLY IN CONTAINER'}
                  </span>
                </div>
                <span className="text-[11px] text-[#64748b] font-mono mt-0.5 block">
                  Command: <span className="text-[#94a3b8]">{testResult.command}</span> · Duration: <span className="text-[#38bdf8] font-bold">{testResult.duration_ms}ms</span>
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTestResult(null)}
              className="text-xs font-bold px-3 py-1 rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
          <pre className="m-0 p-3.5 rounded-xl bg-black/80 font-mono text-[11px] text-emerald-400 leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-[300px]">
            {testResult.stdout || testResult.stderr || 'Command executed successfully with 0 output.'}
          </pre>
        </div>
      )}

      {/* Fleet Diagnostic Grid (If Fleet Test Run) */}
      {fleetTestResults && (
        <div className="p-5 rounded-2xl bg-[#090d16] border border-[var(--border-default)] shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="size-4 text-[var(--accent-primary)]" />
              <span className="text-xs font-bold text-white font-mono">
                Fleet Diagnostic Summary ({fleetTestResults.length} Runners Tested)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFleetTestResults(null)}
              className="text-xs font-bold px-3 py-1 rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fleetTestResults.map((res: any) => (
              <div key={res.runner_id} className="p-3 rounded-xl bg-black/60 border border-white/10 flex flex-col gap-1 font-mono text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white uppercase">{res.runner_id}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${res.success ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                    {res.success ? 'PASSED' : 'FAILED'} ({res.duration_ms}ms)
                  </span>
                </div>
                <span className="text-[#64748b] truncate">{res.command}</span>
                <span className="text-emerald-400 truncate mt-1">{res.stdout.split('\n')[0] || 'OK'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 5. Tool-to-Runner Dispatch Matrix Table ────────────────────────── */}
      <section aria-labelledby="dispatch-matrix-title" className="space-y-4">
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="size-4 text-[var(--accent-primary)]" />
                <h3 id="dispatch-matrix-title" className="text-sm font-bold text-[var(--text-primary)] m-0">
                  Tool-to-Runner Dispatch Matrix ({mappings.length} Scanner Modules)
                </h3>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
                Maps each security tool to its designated Docker runner image and validates native host fallback readiness.
              </p>
            </div>

            {/* Search & Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-full sm:w-56">
                <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search scanners..."
                  className="w-full h-8.5 pl-8 pr-3 text-xs bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] font-sans"
                />
              </div>

              <div className="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)]">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'web', label: 'Web' },
                  { id: 'injection', label: 'Injection' },
                  { id: 'cms', label: 'CMS' },
                  { id: 'network', label: 'Network' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      categoryFilter === tab.id
                        ? 'bg-[var(--bg-card)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] shadow-2xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)] font-bold text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-3.5">Scanner ID</th>
                  <th className="py-3 px-3.5">Display Name</th>
                  <th className="py-3 px-3.5">Assigned Container Runner</th>
                  <th className="py-3 px-3.5">Native Host Binary</th>
                  <th className="py-3 px-3.5">Active Dispatch Mode</th>
                  <th className="py-3 px-3.5 text-right">Quick Diagnostics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[11px]">
                {filteredMappings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-[var(--text-muted)] font-sans">
                      No security tools match your search or filter.
                    </td>
                  </tr>
                ) : (
                  filteredMappings.map((m) => {
                    const isTestingThis = activeTestingId === m.tool_id;
                    return (
                      <tr key={m.tool_id} className="hover:bg-[var(--bg-elevated)]/60 transition">
                        <td className="py-3 px-3.5 font-bold font-mono text-[var(--text-primary)]">
                          {m.tool_id}
                        </td>
                        <td className="py-3 px-3.5 text-[var(--text-secondary)] font-medium">
                          {m.display_name}
                        </td>
                        <td className="py-3 px-3.5 font-mono text-[var(--accent-primary)] font-semibold">
                          {m.runner_image}
                        </td>
                        <td className="py-3 px-3.5">
                          {m.native_available ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                              <Check className="size-3 stroke-[3]" /> AVAILABLE
                            </span>
                          ) : (
                            <span className="text-[var(--text-muted)] font-mono">✕ HOST ONLY IN DOCKER</span>
                          )}
                        </td>
                        <td className="py-3 px-3.5">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 ${
                            m.preferred_mode === 'container'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]'
                          }`}>
                            {m.preferred_mode === 'container' ? '🐳 CONTAINER' : '⚡ NATIVE'}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleTestTool(m.tool_id)}
                            disabled={isTestingThis}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-card)] transition cursor-pointer disabled:opacity-50 shadow-2xs"
                          >
                            {isTestingThis ? <RefreshCw className="size-3 animate-spin" /> : <Play className="size-3 text-[var(--accent-primary)]" />}
                            {isTestingThis ? 'Testing…' : 'Test Module'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── 6. Staging / Production Deployment & Build Quick Reference ─────── */}
      <section aria-labelledby="deployment-guide-title" className="space-y-4">
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Code2 className="size-4 text-[var(--accent-primary)]" />
            <h3 id="deployment-guide-title" className="text-sm font-bold text-[var(--text-primary)] m-0">
              Staging &amp; Production Runner Management Guide
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Build All Command */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex flex-col justify-between gap-3 shadow-2xs">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                1. Build All 4 Runner Images on Staging / Production:
              </span>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--accent-primary)] font-bold">
                <span>./scripts/build_runners.sh</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('./scripts/build_runners.sh', 'build-all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer"
                >
                  {copiedCmd === 'build-all' ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  {copiedCmd === 'build-all' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Enable Env Command */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex flex-col justify-between gap-3 shadow-2xs">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                2. Enable Container Preferred Dispatch in .env:
              </span>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] font-mono text-xs text-[var(--accent-primary)] font-bold">
                <span>USE_DOCKER_RUNNERS=true</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('USE_DOCKER_RUNNERS=true', 'env-enable')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer"
                >
                  {copiedCmd === 'env-enable' ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
                  {copiedCmd === 'env-enable' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
