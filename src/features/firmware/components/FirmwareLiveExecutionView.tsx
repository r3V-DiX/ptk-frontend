'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Cpu,
  CheckCircle2,
  Loader2,
  Terminal,
  Activity,
  Layers,
  ShieldCheck,
  Key,
  Package,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { FirmwareAudit } from '../types';

interface FirmwareLiveExecutionViewProps {
  audit: FirmwareAudit | null;
  isStreaming?: boolean;
  onRefresh?: () => void;
}

const STAGES = [
  {
    id: 1,
    name: 'Ingestion & Integrity',
    desc: 'Verify file headers, magic bytes & calculate SHA-256 checksum',
    icon: Cpu,
    targetPct: 10,
  },
  {
    id: 2,
    name: 'Shannon Entropy Mapping',
    desc: 'Calculate 1024-byte block entropy curves across binary offsets',
    icon: Activity,
    targetPct: 25,
  },
  {
    id: 3,
    name: 'Filesystem Decompression',
    desc: 'Unpack SquashFS / CramFS / rootfs tree into isolated sandbox',
    icon: Layers,
    targetPct: 45,
  },
  {
    id: 4,
    name: 'Checksec ELF Mitigations',
    desc: 'Audit compiled binaries for NX/DEP, PIE, Stack Canaries, and RELRO',
    icon: ShieldCheck,
    targetPct: 60,
  },
  {
    id: 5,
    name: 'Secret & Credential Hunter',
    desc: 'Scan scripts, configs, and shadow files for leaked keys and passwords',
    icon: Key,
    targetPct: 75,
  },
  {
    id: 6,
    name: 'SBOM & Composite Risk Scoring',
    desc: 'Parse opkg/dpkg manifests, correlate CVEs, and compute CVSS risk',
    icon: Package,
    targetPct: 100,
  },
];

export function FirmwareLiveExecutionView({ audit, isStreaming = false }: FirmwareLiveExecutionViewProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const logTerminalRef = useRef<HTMLDivElement>(null);

  // Live timer for elapsed time
  useEffect(() => {
    if (!audit?.started_at || audit?.status === 'completed' || audit?.status === 'failed') {
      return;
    }
    const startTime = new Date(audit.started_at).getTime();
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.max(0, Math.floor((now - startTime) / 1000));
      setElapsedSeconds(elapsed);
    }, 500);

    return () => clearInterval(interval);
  }, [audit?.started_at, audit?.status]);

  // Auto-scroll terminal log
  useEffect(() => {
    if (logTerminalRef.current) {
      logTerminalRef.current.scrollTop = logTerminalRef.current.scrollHeight;
    }
  }, [audit?.execution_logs]);

  const progress = audit?.progress_percentage ?? 15;
  const currentStageName = audit?.current_stage ?? 'Initializing Execution Pipeline...';

  // Determine which stage is active based on progress percentage
  const getStageStatus = (stage: typeof STAGES[0]) => {
    if (audit?.status === 'completed') return 'completed';
    if (audit?.status === 'failed') return 'failed';

    if (progress >= stage.targetPct) {
      return 'completed';
    }
    const prevStageTarget = stage.id === 1 ? 0 : STAGES[stage.id - 2].targetPct;
    if (progress > prevStageTarget && progress < stage.targetPct) {
      return 'active';
    }
    if (stage.id === 1 && progress <= 10) return 'active';
    return 'pending';
  };

  const logs = audit?.execution_logs ?? [];

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* ── Top Live Status & Progress HUD ─────────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full size-3 bg-indigo-500"></span>
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 font-mono">
                Static Firmware Pipeline Running
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] m-0 flex items-center gap-2">
              <span>{currentStageName}</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-mono m-0">
              Audit Run ID: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.id}</strong>
              {' • '}
              Asset ID: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.asset_id}</strong>
            </p>
          </div>

          {/* Live Timer Counter */}
          <div className="flex items-center gap-3 self-start md:self-auto bg-[var(--bg-elevated)] px-4 py-2.5 rounded-xl border border-[var(--border-default)] shadow-2xs">
            <Clock size={16} className="text-indigo-400 animate-spin" style={{ animationDuration: '6s' }} />
            <div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">Elapsed Time</span>
              <span className="text-sm font-mono font-bold text-[var(--text-primary)]">
                {audit?.duration_seconds ? `${audit.duration_seconds.toFixed(1)}s` : `${elapsedSeconds}s`}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[var(--text-secondary)] font-semibold flex items-center gap-1.5">
              <Sparkles size={13} className="text-indigo-400" />
              Automated Decompilation &amp; Probing
            </span>
            <span className="text-indigo-400 font-bold text-sm">{progress}%</span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400 transition-all duration-500 shadow-sm shadow-indigo-500/50"
              style={{ width: `${Math.max(5, progress)}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── 6-Stage Stepper Grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {STAGES.map((stage) => {
          const status = getStageStatus(stage);
          const Icon = stage.icon;

          let badgeClass = 'border-[var(--border-default)] bg-[var(--bg-card)] opacity-60';
          let iconBg = 'bg-[var(--bg-elevated)] text-[var(--text-muted)]';
          let statusText = 'Pending';

          if (status === 'completed') {
            badgeClass = 'border-emerald-500/30 bg-[var(--bg-card)] shadow-2xs';
            iconBg = 'bg-emerald-500/15 text-emerald-400';
            statusText = 'Completed';
          } else if (status === 'active') {
            badgeClass = 'border-indigo-500/50 bg-[var(--bg-card)] ring-2 ring-indigo-500/20 shadow-md';
            iconBg = 'bg-indigo-500 text-white animate-pulse';
            statusText = 'Processing...';
          }

          return (
            <div
              key={stage.id}
              className={`p-4 rounded-xl border transition-all flex items-start gap-3.5 ${badgeClass}`}
            >
              <div className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                {status === 'completed' ? (
                  <CheckCircle2 size={18} strokeWidth={2.4} />
                ) : status === 'active' ? (
                  <Loader2 size={18} strokeWidth={2.4} className="animate-spin" />
                ) : (
                  <Icon size={18} strokeWidth={2} />
                )}
              </div>

              <div className="space-y-0.5 flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase">
                    Stage {stage.id}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded ${
                      status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : status === 'active'
                        ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {statusText}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-[var(--text-primary)] truncate m-0">
                  {stage.name}
                </h4>
                <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 m-0 leading-tight">
                  {stage.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Live Streaming Terminal Log Console ─────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--border-default)] flex items-center justify-between bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2">
            <Terminal size={14} className="text-indigo-400" />
            <span className="text-xs font-bold font-mono text-[var(--text-primary)]">
              Sandbox Pipeline Console Output
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)]">
            <span className={`size-1.5 rounded-full ${isStreaming ? 'bg-emerald-400 animate-ping' : 'bg-indigo-400'}`} />
            <span>{isStreaming ? 'Live SSE Stream (Sub-second)' : 'Telemetry Active'}</span>
          </div>
        </div>

        <div
          ref={logTerminalRef}
          className="p-5 font-mono text-xs max-h-[300px] overflow-y-auto space-y-2 bg-[var(--bg-card)] select-text"
        >
          {logs.length === 0 ? (
            <div className="text-[var(--text-muted)] italic flex items-center gap-2 py-2">
              <Loader2 size={13} className="animate-spin text-indigo-500" />
              <span>Spawning sandbox container and attaching analysis pipes...</span>
            </div>
          ) : (
            logs.map((log, idx) => {
              let levelColor = 'text-indigo-400';
              if (log.level === 'SUCCESS') levelColor = 'text-emerald-400';
              if (log.level === 'WARN') levelColor = 'text-amber-400';
              if (log.level === 'ERROR') levelColor = 'text-rose-400';

              return (
                <div key={idx} className="flex items-start gap-3 leading-relaxed hover:bg-[var(--bg-elevated)] px-2 py-1 rounded transition-colors">
                  <span className="text-[var(--text-muted)] select-none shrink-0 font-medium">
                    [{log.timestamp}]
                  </span>
                  <span className={`font-bold select-none shrink-0 w-16 ${levelColor}`}>
                    [{log.level}]
                  </span>
                  <span className="text-[var(--text-primary)] break-all">
                    {log.message}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
