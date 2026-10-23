// Path: src/components/admin/DockerRunnersHealthPanel.tsx
// Authoritative Docker Container Runtime & Scanner Runner Observability Panel

'use client';

import React, { useState } from 'react';
import {
  Layers,
  Terminal,
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Box,
  HardDrive,
  Cpu,
  Info,
  Server,
  Zap,
} from 'lucide-react';
import { useRunnersHealth, useTestRunner } from '@/features/platform-admin/hooks/use-platform-admin';
import type { RunnerTestResult } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';

export function DockerRunnersHealthPanel() {
  const { data: runnersData, isLoading, error, refetch } = useRunnersHealth();
  const testRunnerMutation = useTestRunner();
  const { success, error: showError, info: showInfo } = useToast();

  const [activeTestRunner, setActiveTestRunner] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<RunnerTestResult | null>(null);

  const handleTestRunner = async (runnerId: string) => {
    setActiveTestRunner(runnerId);
    try {
      const res = await testRunnerMutation.mutateAsync(runnerId);
      setTestResult(res);
      if (res.success) {
        success(`Runner [${runnerId}] test passed in ${res.duration_ms}ms`);
      } else {
        showError(`Runner [${runnerId}] test failed with exit code ${res.exit_code}`);
      }
    } catch (err) {
      showError(extractApiError(err, 'Failed to test runner execution.'));
    } finally {
      setActiveTestRunner(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center gap-3">
        <RefreshCw className="size-5 animate-spin text-[var(--accent-primary)]" />
        <span className="text-xs text-[var(--text-muted)]">Inspecting container runners & runtime...</span>
      </div>
    );
  }

  const runtime = runnersData?.docker_runtime;
  const runners = runnersData?.runners || [];
  const mappings = runnersData?.tool_mappings || [];

  return (
    <div className="flex flex-col gap-5">
      {/* ── Top Runtime Header ────────────────────────────────────────────── */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`size-11 rounded-xl flex items-center justify-center border shadow-2xs ${
            runtime?.daemon_active
              ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
              : 'bg-amber-500/10 text-amber-500 border-amber-500/25'
          }`}>
            <Box className="size-5" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                Docker Container Runtime
              </h3>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                runtime?.daemon_active
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
              }`}>
                <span className={`size-1.5 rounded-full ${runtime?.daemon_active ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {runtime?.daemon_active ? 'DAEMON ONLINE' : 'DAEMON OFFLINE / STANDBY'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
              Engine Version: <span className="font-mono text-[var(--text-primary)]">{runtime?.version || 'N/A'}</span> · Socket: <span className="font-mono">{runtime?.socket_path}</span> · Mode: <span className="font-semibold text-[var(--accent-primary)]">{runtime?.enabled_in_env ? 'CONTAINER PREFERRED' : 'NATIVE HYBRID (FALLBACK ACTIVE)'}</span>
            </p>
          </div>
        </div>

        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-primary)] transition cursor-pointer"
        >
          <RefreshCw className="size-3.5" />
          Refresh Fleet
        </button>
      </div>

      {/* ── 4 Runner Cards Grid ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {runners.map((runner) => {
          const isTesting = activeTestRunner === runner.id;
          return (
            <div
              key={runner.id}
              className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 flex flex-col justify-between gap-4 shadow-xs relative overflow-hidden"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    {runner.id}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    runner.is_present
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                  }`}>
                    {runner.is_present ? 'IMAGE BUILT' : 'IMAGE PENDING'}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] m-0">
                    {runner.name}
                  </h4>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1 line-clamp-2 leading-relaxed">
                    {runner.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)]">
                  <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1.5">
                    Bundled Scanners:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {runner.tools.map((t) => (
                      <span
                        key={t}
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[130px]">
                  {runner.image}
                </span>
                <button
                  onClick={() => handleTestRunner(runner.id)}
                  disabled={isTesting}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition cursor-pointer disabled:opacity-50"
                  title="Run 1-second ping test inside container"
                >
                  {isTesting ? <RefreshCw className="size-3 animate-spin" /> : <Play className="size-3 fill-current" />}
                  {isTesting ? 'Testing…' : 'Ping Test'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Test Output Modal/Drawer if test was run ──────────────────────── */}
      {testResult && (
        <div className="p-4 rounded-2xl bg-[#090d16] border border-[var(--border-default)] shadow-lg flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="size-4 text-[var(--accent-primary)]" />
              <span className="text-xs font-bold text-white font-mono">
                Ping Result: [{testResult.runner_id}] · Exit Code: {testResult.exit_code} ({testResult.duration_ms}ms)
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                testResult.fallback_used ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}>
                {testResult.fallback_used ? '⚡ NATIVE FALLBACK' : '🐳 CONTAINER DIRECT'}
              </span>
            </div>
            <button
              onClick={() => setTestResult(null)}
              className="text-xs text-[var(--text-muted)] hover:text-white cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
          <pre className="m-0 p-3 rounded-lg bg-black/60 font-mono text-[11px] text-emerald-400 leading-relaxed overflow-x-auto whitespace-pre-wrap">
            {testResult.stdout || testResult.stderr || 'Command executed with 0 output.'}
          </pre>
        </div>
      )}

      {/* ── Tool to Runner Mapping Matrix ─────────────────────────────────── */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-[var(--accent-primary)]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Tool-to-Runner Dispatch Matrix ({mappings.length} Scanner Modules)
            </h3>
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            Auto-Fallback Enabled
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-default)] text-[var(--text-muted)] font-semibold">
                <th className="py-2.5 px-3">Scanner ID</th>
                <th className="py-2.5 px-3">Display Name</th>
                <th className="py-2.5 px-3">Assigned Container Runner</th>
                <th className="py-2.5 px-3">Native Host Binary</th>
                <th className="py-2.5 px-3">Active Dispatch Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
              {mappings.map((m) => (
                <tr key={m.tool_id} className="hover:bg-[var(--bg-elevated)]/50 transition">
                  <td className="py-2.5 px-3 font-bold text-[var(--text-primary)]">{m.tool_id}</td>
                  <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">{m.display_name}</td>
                  <td className="py-2.5 px-3 text-[var(--accent-primary)]">{m.runner_image}</td>
                  <td className="py-2.5 px-3">
                    {m.native_available ? (
                      <span className="text-emerald-500 font-bold">✓ AVAILABLE</span>
                    ) : (
                      <span className="text-[var(--text-muted)]">✕ HOST ONLY IN DOCKER</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      m.preferred_mode === 'container'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]'
                    }`}>
                      {m.preferred_mode === 'container' ? '🐳 CONTAINER' : '⚡ NATIVE'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
