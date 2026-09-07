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
  Download,
  Server,
  Zap,
  HardDrive,
  FileCode,
  ShieldAlert,
  Hash,
  Binary,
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
    accentColor: 'indigo',
  },
  {
    id: 2,
    shortName: 'ENTROPY',
    name: 'Shannon Entropy Mapping',
    desc: 'Calculate 1024-byte block entropy curves across binary offsets',
    icon: Activity,
    targetPct: 25,
    accentColor: 'violet',
  },
  {
    id: 3,
    shortName: 'ROOTFS',
    name: 'Filesystem Decompression',
    desc: 'Unpack SquashFS / CramFS / JFFS2 tree into isolated sandbox',
    icon: Layers,
    targetPct: 45,
    accentColor: 'blue',
  },
  {
    id: 4,
    shortName: 'CHECKSEC',
    name: 'Checksec ELF Mitigations',
    desc: 'Audit compiled binaries for NX/DEP, PIE, Stack Canaries, and RELRO',
    icon: ShieldCheck,
    targetPct: 60,
    accentColor: 'emerald',
  },
  {
    id: 5,
    shortName: 'SECRETS',
    name: 'Secret & Credential Hunter',
    desc: 'Scan scripts, configs, and shadow files for leaked keys and passwords',
    icon: Key,
    targetPct: 75,
    accentColor: 'rose',
  },
  {
    id: 6,
    shortName: 'SBOM/RISK',
    name: 'SBOM & Composite Risk Scoring',
    desc: 'Parse package manifests, correlate CVEs, and compute CVSS risk',
    icon: Package,
    targetPct: 100,
    accentColor: 'amber',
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

  const rawLogs = useMemo(() => audit?.execution_logs ?? [], [audit?.execution_logs]);

  // Extract micro-telemetry insights from logs
  const telemetryInsights = useMemo(() => {
    let filesFound = 0;
    let sha256Preview = '';
    let secretsFound = audit?.secrets_count ?? 0;
    let mitigationsFound = audit?.binary_mitigations_pass_rate ?? 0;
    let cvesFound = audit?.total_cves ?? 0;

    for (const log of rawLogs) {
      const msg = log.message;
      if (msg.includes('Extracted') && msg.includes('files')) {
        const match = msg.match(/Extracted\s+([\d,]+)\s+files/i);
        if (match) filesFound = parseInt(match[1].replace(/,/g, ''), 10);
      }
      if (msg.includes('SHA-256:') || msg.includes('SHA256:')) {
        const match = msg.match(/SHA-?256:\s*([a-fA-F0-9]{8})/i);
        if (match) sha256Preview = match[1];
      }
      if (msg.includes('secrets discovered') || msg.includes('secret findings')) {
        const match = msg.match(/(\d+)\s+secret/i);
        if (match) secretsFound = Math.max(secretsFound, parseInt(match[1], 10));
      }
    }

    return {
      filesFound,
      sha256Preview,
      secretsFound,
      mitigationsFound,
      cvesFound,
    };
  }, [rawLogs, audit?.secrets_count, audit?.binary_mitigations_pass_rate, audit?.total_cves]);

  const filteredLogs = useMemo(() => {
    return rawLogs.filter((log) => {
      const matchesLevel = logFilter === 'ALL' || log.level?.toUpperCase() === logFilter;
      const matchesSearch =
        !logSearch ||
        log.message.toLowerCase().includes(logSearch.toLowerCase()) ||
        log.level.toLowerCase().includes(logSearch.toLowerCase()) ||
        log.timestamp.includes(logSearch);
      return matchesLevel && matchesSearch;
    });
  }, [rawLogs, logFilter, logSearch]);

  const handleCopyAllLogs = () => {
    if (rawLogs.length === 0) return;
    const formatted = rawLogs.map((l) => `[${l.timestamp}] [${l.level}] [STAGE ${l.stage}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(formatted);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

  const handleDownloadLogs = () => {
    if (rawLogs.length === 0) return;
    const formatted = rawLogs.map((l) => `[${l.timestamp}] [${l.level}] [STAGE ${l.stage}] ${l.message}`).join('\n');
    const blob = new Blob([formatted], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `firmware_audit_${audit?.id || 'logs'}.log`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isCompleted = audit?.status === 'completed';
  const isFailed = audit?.status === 'failed';

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* ── Top Live Status & Celery Queue HUD ──────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-sm space-y-6">
        {/* Glowing cyber gradient accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            {/* Live Badges Cluster */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Celery Worker Queue Badge */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 shadow-2xs">
                <Server size={12} className="text-indigo-400" />
                <span>CELERY QUEUE: scans.firmware</span>
              </div>

              {/* Stream Status Badge */}
              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border shadow-2xs ${
                isCompleted
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                  : isFailed
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/25'
                  : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25'
              }`}>
                <span className="relative flex size-2">
                  {!isCompleted && !isFailed && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  )}
                  <span className={`relative inline-flex rounded-full size-2 ${
                    isCompleted ? 'bg-emerald-400' : isFailed ? 'bg-rose-400' : 'bg-cyan-400'
                  }`}></span>
                </span>
                <span>{isStreaming ? 'LIVE SSE STREAM' : 'LIVE TELEMETRY HUB'}</span>
              </div>

              <span className="text-xs font-mono text-[var(--text-muted)]">
                Status: <strong className="uppercase text-indigo-400 font-bold">{audit?.status || 'RUNNING'}</strong>
              </span>
            </div>

            {/* Headline Title */}
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-3">
              <span>{currentStageName}</span>
              {!isCompleted && !isFailed && (
                <Loader2 size={20} className="animate-spin text-indigo-400 shrink-0" />
              )}
            </h2>

            {/* Audit Identifier Line */}
            <p className="text-xs text-[var(--text-muted)] font-mono m-0 flex items-center gap-2 flex-wrap">
              <span>Audit ID: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.id}</strong></span>
              <span>•</span>
              <span>Asset: <strong className="text-[var(--text-secondary)] font-semibold">{audit?.asset_id}</strong></span>
              <span>•</span>
              <span>Sandbox Isolation: <strong className="text-emerald-400 font-semibold">Active</strong></span>
            </p>
          </div>

          {/* Metric Telemetry Counters */}
          <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 flex-wrap">
            {/* Elapsed Duration Timer */}
            <div className="flex items-center gap-3 bg-[var(--bg-elevated)] px-4 py-2.5 rounded-xl border border-[var(--border-default)] shadow-2xs">
              <Clock size={16} className={isCompleted ? 'text-emerald-400' : 'text-indigo-400 animate-spin'} style={{ animationDuration: '6s' }} />
              <div>
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">Elapsed Time</span>
                <span className="text-sm font-mono font-bold text-[var(--text-primary)] tabular-nums">
                  {audit?.duration_seconds ? `${audit.duration_seconds.toFixed(1)}s` : `${elapsedSeconds}s`}
                </span>
              </div>
            </div>

            {/* Live Progress Gauge */}
            <div className="flex items-center gap-3 bg-[var(--bg-elevated)] px-4 py-2.5 rounded-xl border border-[var(--border-default)] shadow-2xs">
              <Zap size={16} className="text-cyan-400" />
              <div>
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">Pipeline Progress</span>
                <span className="text-sm font-mono font-bold text-indigo-400 tabular-nums">
                  {progress}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Progress Bar with Multi-Color Shimmer */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[var(--text-secondary)] font-semibold flex items-center gap-1.5">
              <Sparkles size={13} className="text-indigo-400" />
              Automated Decompilation &amp; Security Probing Engine
            </span>
            <span className="text-indigo-400 font-bold text-sm font-mono">{progress}% Complete</span>
          </div>

          <div className="h-3 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-400 transition-all duration-500 shadow-sm shadow-indigo-500/50 relative"
              style={{ width: `${Math.max(5, progress)}%` }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
            </div>
          </div>
        </div>

        {/* ── Visual Stage Pipeline Stream Ribbon ── */}
        <div className="pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 text-[11px] font-mono scrollbar-thin">
            {STAGES.map((s, idx) => {
              const status = getStageStatus(s);
              const isLast = idx === STAGES.length - 1;
              return (
                <React.Fragment key={s.id}>
                  <div
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border shrink-0 transition-all ${
                      status === 'completed'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 font-bold shadow-2xs'
                        : status === 'active'
                        ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40 ring-2 ring-indigo-500/20 font-bold animate-pulse shadow-md'
                        : 'bg-[var(--bg-elevated)]/50 text-[var(--text-muted)] border-[var(--border-subtle)] opacity-70'
                    }`}
                  >
                    {status === 'completed' ? (
                      <CheckCircle2 size={13} className="text-emerald-400" />
                    ) : status === 'active' ? (
                      <Loader2 size={13} className="animate-spin text-indigo-400" />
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

      {/* ── 6-Stage Cybernetic Stepper Grid ─────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {STAGES.map((stage) => {
          const status = getStageStatus(stage);
          const Icon = stage.icon;

          let badgeClass = 'border-[var(--border-default)] bg-[var(--bg-card)] opacity-70';
          let iconBg = 'bg-[var(--bg-elevated)] text-[var(--text-muted)]';
          let statusText = 'Pending Queue';

          if (status === 'completed') {
            badgeClass = 'border-emerald-500/30 bg-[var(--bg-card)] shadow-xs hover:border-emerald-500/50';
            iconBg = 'bg-emerald-500/15 text-emerald-400';
            statusText = 'Completed';
          } else if (status === 'active') {
            badgeClass = 'border-indigo-500/50 bg-[var(--bg-card)] ring-2 ring-indigo-500/25 shadow-md';
            iconBg = 'bg-indigo-500 text-white animate-pulse';
            statusText = 'Active Pipeline';
          }

          return (
            <div
              key={stage.id}
              className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-3 ${badgeClass}`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${iconBg}`}>
                  {status === 'completed' ? (
                    <CheckCircle2 size={20} strokeWidth={2.4} />
                  ) : status === 'active' ? (
                    <Loader2 size={20} strokeWidth={2.4} className="animate-spin" />
                  ) : (
                    <Icon size={20} strokeWidth={2} />
                  )}
                </div>

                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-wider">
                      Stage 0{stage.id}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                        status === 'completed'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : status === 'active'
                          ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 animate-pulse'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate m-0">
                    {stage.name}
                  </h4>
                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 m-0 leading-relaxed">
                    {stage.desc}
                  </p>
                </div>
              </div>

              {/* Stage Micro-Telemetry Footer */}
              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
                {stage.id === 1 && (
                  <>
                    <span>Magic Integrity</span>
                    <span className="text-indigo-400 font-semibold">
                      {status === 'completed' ? 'Verified (0x00-0x10)' : 'Verifying...'}
                    </span>
                  </>
                )}
                {stage.id === 2 && (
                  <>
                    <span>Waveform Entropy</span>
                    <span className="text-violet-400 font-semibold">
                      {status === 'completed' ? 'Mapped (0.0-8.0 b/B)' : 'Measuring Curve...'}
                    </span>
                  </>
                )}
                {stage.id === 3 && (
                  <>
                    <span>Sandbox Extraction</span>
                    <span className="text-blue-400 font-semibold">
                      {telemetryInsights.filesFound > 0 ? `${telemetryInsights.filesFound} files unpacked` : 'SquashFS / Binwalk'}
                    </span>
                  </>
                )}
                {stage.id === 4 && (
                  <>
                    <span>ELF Mitigations</span>
                    <span className="text-emerald-400 font-semibold">
                      {status === 'completed' ? `${telemetryInsights.mitigationsFound}% pass rate` : 'NX, PIE, Canary, RELRO'}
                    </span>
                  </>
                )}
                {stage.id === 5 && (
                  <>
                    <span>Secret Exposures</span>
                    <span className="text-rose-400 font-semibold">
                      {telemetryInsights.secretsFound > 0 ? `${telemetryInsights.secretsFound} detected` : 'Shadow, RSA, Tokens'}
                    </span>
                  </>
                )}
                {stage.id === 6 && (
                  <>
                    <span>SBOM &amp; CVSS</span>
                    <span className="text-amber-400 font-semibold">
                      {status === 'completed' ? 'Risk Matrix Computed' : 'Package Manifest Correlated'}
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Live Streaming CRT Terminal Log Console ─────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-md overflow-hidden">
        {/* Terminal Header Bar */}
        <div className="px-5 py-3.5 border-b border-[var(--border-default)] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-3">
            {/* Terminal Window Dots */}
            <div className="flex items-center gap-1.5 select-none">
              <span className="size-3 rounded-full bg-rose-500/80 inline-block" />
              <span className="size-3 rounded-full bg-amber-500/80 inline-block" />
              <span className="size-3 rounded-full bg-emerald-500/80 inline-block" />
            </div>

            <div className="flex items-center gap-2 pl-2 border-l border-[var(--border-subtle)]">
              <Terminal size={14} className="text-indigo-400" />
              <span className="text-xs font-bold font-mono text-[var(--text-primary)]">
                Sandbox Execution Console Output
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)] tabular-nums">
                {filteredLogs.length} events
              </span>
            </div>
          </div>

          {/* Controls Toolbar: Filters, Auto-scroll Lock, Copy, Download */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Level Filters */}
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
              title="Toggle automatic scroll to bottom"
            >
              <ArrowDownToLine size={11} />
              <span>{autoScroll ? 'Auto-Scroll ON' : 'Scroll Free'}</span>
            </button>

            {/* Copy Logs Button */}
            <button
              type="button"
              onClick={handleCopyAllLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Copy console logs to clipboard"
            >
              {copiedLogs ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
              <span>{copiedLogs ? 'Copied' : 'Copy'}</span>
            </button>

            {/* Download Logs Button */}
            <button
              type="button"
              onClick={handleDownloadLogs}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Download console logs (.log)"
            >
              <Download size={11} />
              <span>Download</span>
            </button>
          </div>
        </div>

        {/* Live Search inside logs */}
        {rawLogs.length > 5 && (
          <div className="px-5 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex items-center gap-2">
            <Search size={12} className="text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search console trace logs (e.g., binwalk, checksec, sha256)..."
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

        {/* CRT Monokai Terminal Display */}
        <div
          ref={logTerminalRef}
          className="p-5 font-mono text-xs max-h-[360px] overflow-y-auto space-y-1.5 bg-[#0b0f19] text-[#e2e8f0] select-text scrollbar-thin border-t border-[var(--border-subtle)]"
        >
          {filteredLogs.length === 0 ? (
            rawLogs.length === 0 ? (
              <div className="text-indigo-400/80 italic flex items-center gap-2 py-4 justify-center">
                <Loader2 size={14} className="animate-spin text-indigo-400" />
                <span>[PTK-KERNEL] Spawning Celery worker thread on 'scans.firmware' and initializing sandbox pipes...</span>
              </div>
            ) : (
              <div className="text-slate-500 italic py-3 text-center text-xs">
                No log entries match the search/filter criteria.
              </div>
            )
          ) : (
            filteredLogs.map((log, idx) => {
              let levelColor = 'text-cyan-400';
              let badgeBg = 'bg-cyan-500/10 border-cyan-500/30';
              if (log.level === 'SUCCESS') {
                levelColor = 'text-emerald-400';
                badgeBg = 'bg-emerald-500/10 border-emerald-500/30';
              } else if (log.level === 'WARN') {
                levelColor = 'text-amber-400';
                badgeBg = 'bg-amber-500/10 border-amber-500/30';
              } else if (log.level === 'ERROR') {
                levelColor = 'text-rose-400';
                badgeBg = 'bg-rose-500/10 border-rose-500/30';
              }

              return (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 leading-relaxed hover:bg-white/[0.04] px-2 py-0.5 rounded transition-colors"
                >
                  <span className="text-slate-500 select-none shrink-0 font-mono text-[11px]">
                    [{log.timestamp}]
                  </span>
                  <span
                    className={`font-bold select-none shrink-0 text-[10px] px-1.5 py-0.2 rounded border font-mono ${badgeBg} ${levelColor}`}
                  >
                    {log.level}
                  </span>
                  {log.stage !== undefined && log.stage > 0 && (
                    <span className="text-indigo-400 select-none shrink-0 text-[10px] font-mono">
                      [S0{log.stage}]
                    </span>
                  )}
                  <span className="text-slate-200 break-all font-mono text-[11.5px]">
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
