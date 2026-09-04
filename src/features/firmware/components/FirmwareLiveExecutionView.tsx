'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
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
  Search,
  Filter,
  ArrowDownToLine,
  Copy,
  Check,
  Radio,
  ChevronRight,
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
    shortName: 'INGEST',
    name: 'Ingestion & Integrity',
    desc: 'Verify file headers, magic bytes & calculate SHA-256 checksum',
    icon: Cpu,
    targetPct: 10,
  },
  {
    id: 2,
    shortName: 'ENTROPY',
    name: 'Shannon Entropy Mapping',
    desc: 'Calculate 1024-byte block entropy curves across binary offsets',
    icon: Activity,
    targetPct: 25,
  },
  {
    id: 3,
    shortName: 'ROOTFS',
    name: 'Filesystem Decompression',
    desc: 'Unpack SquashFS / CramFS / rootfs tree into isolated sandbox',
    icon: Layers,
    targetPct: 45,
  },
  {
    id: 4,
    shortName: 'CHECKSEC',
    name: 'Checksec ELF Mitigations',
    desc: 'Audit compiled binaries for NX/DEP, PIE, Stack Canaries, and RELRO',
    icon: ShieldCheck,
    targetPct: 60,
  },
  {
    id: 5,
    shortName: 'SECRETS',
    name: 'Secret & Credential Hunter',
    desc: 'Scan scripts, configs, and shadow files for leaked keys and passwords',
    icon: Key,
    targetPct: 75,
  },
  {
    id: 6,
    shortName: 'SBOM/RISK',
    name: 'SBOM & Composite Risk Scoring',
    desc: 'Parse opkg/dpkg manifests, correlate CVEs, and compute CVSS risk',
    icon: Package,
    targetPct: 100,
  },
];

export function FirmwareLiveExecutionView({ audit, isStreaming = false }: FirmwareLiveExecutionViewProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [logFilter, setLogFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS'>('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedLogs, setCopiedLogs] = useState(false);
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

  // Auto-scroll terminal log when autoScroll is active
  useEffect(() => {
    if (autoScroll && logTerminalRef.current) {
      logTerminalRef.current.scrollTop = logTerminalRef.current.scrollHeight;
    }
  }, [audit?.execution_logs, autoScroll]);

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

  const rawLogs = audit?.execution_logs ?? [];

  const filteredLogs = useMemo(() => {
    return rawLogs.filter((log) => {
      const matchesLevel = logFilter === 'ALL' || log.level?.toUpperCase() === logFilter;
      const matchesSearch = !logSearch || log.message.toLowerCase().includes(logSearch.toLowerCase()) || log.level.toLowerCase().includes(logSearch.toLowerCase());
      return matchesLevel && matchesSearch;
    });
  }, [rawLogs, logFilter, logSearch]);

  const handleCopyAllLogs = () => {
    if (rawLogs.length === 0) return;
    const formatted = rawLogs.map((l) => `[${l.timestamp}] [${l.level}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(formatted);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(null as any), 2000);
  };

  const isCompleted = audit?.status === 'completed';

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-200">
      {/* ── Top Live Status & Progress HUD ─────────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Real-Time Live HUD Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shadow-xs">
                <span className="relative flex size-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full size-2.5 bg-emerald-500"></span>
                </span>
                <span>{isStreaming ? '● LIVE SSE STREAM' : '● LIVE TELEMETRY • 2.5s SYNC'}</span>
              </div>

              <span className="text-xs font-mono text-[var(--text-muted)]">
                Status: <strong className="uppercase text-indigo-400 font-bold">{audit?.status || 'RUNNING'}</strong>
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-[var(--text-primary)] m-0 flex items-center gap-2">
              <span>{currentStageName}</span>
            </h2>

            <p className="text-xs text-[var(--text-muted)] font-mono m-0 flex items-center gap-2 flex-wrap">
              <span>Audit Run: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.id?.slice(0, 16)}...</strong></span>
              <span>•</span>
              <span>Asset ID: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.asset_id?.slice(0, 16)}...</strong></span>
            </p>
          </div>

          {/* Live Timer Counter */}
          <div className="flex items-center gap-3 self-start md:self-auto bg-[var(--bg-elevated)] px-4 py-2.5 rounded-xl border border-[var(--border-default)] shadow-2xs">
            <Clock size={16} className={isCompleted ? 'text-emerald-400' : 'text-indigo-400 animate-spin'} style={{ animationDuration: '6s' }} />
            <div>
              <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">Elapsed Duration</span>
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
              Automated Decompilation &amp; Probing Pipeline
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

        {/* ── Visual Stage Pipeline Stream Ribbon ── */}
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 text-[11px] font-mono">
            {STAGES.map((s, idx) => {
              const status = getStageStatus(s);
              const isLast = idx === STAGES.length - 1;
              return (
                <React.Fragment key={s.id}>
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shrink-0 transition-all ${
                      status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 font-bold'
                        : status === 'active'
                        ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40 ring-2 ring-indigo-500/20 font-bold animate-pulse'
                        : 'bg-[var(--bg-elevated)]/50 text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {status === 'completed' ? (
                      <CheckCircle2 size={12} className="text-emerald-400" />
                    ) : status === 'active' ? (
                      <Loader2 size={12} className="animate-spin text-indigo-400" />
                    ) : (
                      <span className="size-2 rounded-full bg-[var(--text-muted)]/40" />
                    )}
                    <span>{s.shortName}</span>
                  </div>
                  {!isLast && (
                    <ChevronRight size={14} className="text-[var(--text-muted)]/40 shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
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
        <div className="px-5 py-3 border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2">
            <Terminal size={14} className="text-indigo-400" />
            <span className="text-xs font-bold font-mono text-[var(--text-primary)]">
              Sandbox Pipeline Console Output
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
              {filteredLogs.length} events
            </span>
          </div>

          {/* Controls: Log Level Filters, Auto-scroll Lock, Copy */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Log Level Filter Chips */}
            <div className="flex items-center bg-[var(--bg-card)] p-0.5 rounded-lg border border-[var(--border-default)] text-[10px] font-mono">
              {(['ALL', 'INFO', 'WARN', 'ERROR', 'SUCCESS'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogFilter(lvl)}
                  className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                    logFilter === lvl
                      ? 'bg-indigo-500 text-white font-bold shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {/* Auto-scroll Lock Toggle */}
            <button
              type="button"
              onClick={() => setAutoScroll((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono rounded-lg border transition-colors cursor-pointer ${
                autoScroll
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-default)]'
              }`}
              title="Toggle automatic follow-to-bottom as new log lines arrive"
            >
              <ArrowDownToLine size={11} />
              <span>{autoScroll ? 'Auto-Scroll ON' : 'Scroll Free'}</span>
            </button>

            {/* Copy Logs */}
            <button
              type="button"
              onClick={handleCopyAllLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Copy raw logs to clipboard"
            >
              {copiedLogs ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
              <span>{copiedLogs ? 'Copied' : 'Copy Logs'}</span>
            </button>
          </div>
        </div>

        {/* Search inside logs toolbar if logs present */}
        {rawLogs.length > 5 && (
          <div className="px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center gap-2">
            <Search size={12} className="text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Filter log messages..."
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              className="w-full bg-transparent text-[11px] font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
            />
            {logSearch && (
              <button
                type="button"
                onClick={() => setLogSearch('')}
                className="text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)] font-mono cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        )}

        <div
          ref={logTerminalRef}
          className="p-5 font-mono text-xs max-h-[340px] overflow-y-auto space-y-2 bg-[var(--bg-card)] select-text"
        >
          {filteredLogs.length === 0 ? (
            rawLogs.length === 0 ? (
              <div className="text-[var(--text-muted)] italic flex items-center gap-2 py-2">
                <Loader2 size={13} className="animate-spin text-indigo-500" />
                <span>Spawning sandbox container and attaching analysis pipes...</span>
              </div>
            ) : (
              <div className="text-[var(--text-muted)] italic py-2 text-center text-xs">
                No log entries match the current filter criteria.
              </div>
            )
          ) : (
            filteredLogs.map((log, idx) => {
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
