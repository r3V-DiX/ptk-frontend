// Path: src/app/admin/docker/_components/DockerTerminalDrawer.tsx
// Authoritative Pentoolkit V2 Docker Live Terminal Output & Build Guide

'use client';

import React from 'react';
import { Terminal, Code2, Copy, Check } from 'lucide-react';
import type { RunnerTestResult } from '@/features/platform-admin/types';

interface DockerTerminalDrawerProps {
  testResult: RunnerTestResult | null;
  fleetTestResults: any[] | null;
  copiedCmd: string | null;
  onCloseTestResult: () => void;
  onCloseFleetResults: () => void;
  onCopy: (text: string, id: string) => void;
}

export function DockerTerminalDrawer({
  testResult,
  fleetTestResults,
  copiedCmd,
  onCloseTestResult,
  onCloseFleetResults,
  onCopy,
}: DockerTerminalDrawerProps) {
  return (
    <div className="space-y-6">
      {/* ── 1. Live Terminal Output Drawer (If Individual Test Run) ────── */}
      {testResult && (
        <div className="p-5 sm:p-6 rounded-2xl bg-[#090d16] border border-[var(--border-default)] shadow-2xl flex flex-col gap-3.5 animate-in fade-in duration-200">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
                <Terminal size={18} strokeWidth={2.2} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white font-mono">
                    Live Diagnostics: [{testResult.tool || testResult.runner_id}] · Exit Code: {testResult.exit_code}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                      testResult.fallback_used
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    }`}
                  >
                    {testResult.fallback_used ? '⚡ NATIVE HOST FALLBACK' : '🐳 CONTAINER EXECUTED'}
                  </span>
                </div>
                <span className="text-[11px] text-[#64748b] font-mono mt-0.5 block">
                  Command: <span className="text-[#94a3b8]">{testResult.command}</span> · Duration: <span className="text-sky-400 font-bold">{testResult.duration_ms}ms</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCloseTestResult}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              ✕ Close
            </button>
          </div>

          <pre className="m-0 p-3.5 rounded-xl bg-black/80 font-mono text-[11px] text-emerald-400 leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-[300px] border border-white/5">
            {testResult.stdout || testResult.stderr || 'Command executed successfully with 0 output.'}
          </pre>
        </div>
      )}

      {/* ── 2. Fleet Diagnostic Grid (If Fleet Test Run) ───────────────── */}
      {fleetTestResults && (
        <div className="p-5 sm:p-6 rounded-2xl bg-[#090d16] border border-[var(--border-default)] shadow-2xl flex flex-col gap-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Terminal size={18} className="text-indigo-400" />
              <span className="text-xs font-bold text-white font-mono">
                Full Fleet Diagnostic Summary ({fleetTestResults.length} Runners Tested)
              </span>
            </div>
            <button
              type="button"
              onClick={onCloseFleetResults}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {fleetTestResults.map((res: any) => (
              <div
                key={res.runner_id}
                className="p-3.5 rounded-xl bg-black/60 border border-white/10 flex flex-col gap-1.5 font-mono text-[11px]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white uppercase">{res.runner_id}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                      res.success
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {res.success ? 'PASSED' : 'FAILED'} ({res.duration_ms}ms)
                  </span>
                </div>
                <span className="text-[#64748b] truncate">{res.command}</span>
                <span className="text-emerald-400 truncate">{res.stdout?.split('\n')[0] || 'OK'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. Quick Reference Build & Dispatch Commands ─────────────── */}
      <section aria-labelledby="deployment-guide-title" className="space-y-4">
        <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
              <Code2 size={16} strokeWidth={2.2} />
            </div>
            <h3 id="deployment-guide-title" className="text-sm font-bold text-[var(--text-primary)] m-0">
              Production Runner Management &amp; Orchestration Reference
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Build Runners */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex flex-col justify-between gap-3 shadow-2xs">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                1. Build All 4 Runner Container Pods:
              </span>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-xs text-indigo-400 font-bold">
                <span>./scripts/build_runners.sh</span>
                <button
                  type="button"
                  onClick={() => onCopy('./scripts/build_runners.sh', 'build-all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer"
                >
                  {copiedCmd === 'build-all' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  <span>{copiedCmd === 'build-all' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Enable Container Mode */}
            <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex flex-col justify-between gap-3 shadow-2xs">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                2. Configure Container Preferred Routing in .env:
              </span>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-xs text-indigo-400 font-bold">
                <span>USE_DOCKER_RUNNERS=true</span>
                <button
                  type="button"
                  onClick={() => onCopy('USE_DOCKER_RUNNERS=true', 'env-enable')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer"
                >
                  {copiedCmd === 'env-enable' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  <span>{copiedCmd === 'env-enable' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
