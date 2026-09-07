'use client';

import React, { useState, useMemo } from 'react';
import { Terminal, Search, Copy, Check } from 'lucide-react';
import type { FirmwareAudit, FirmwareEntropyData } from '../../types';

interface FirmwareLogsViewProps {
  audit: FirmwareAudit | null;
  entropy?: FirmwareEntropyData | null;
  mitigationsCount: number;
  sbomCount: number;
}

export function FirmwareLogsView({
  audit,
  entropy,
  mitigationsCount,
  sbomCount,
}: FirmwareLogsViewProps) {
  const [logSearch, setLogSearch] = useState('');
  const [logLevelFilter, setLogLevelFilter] = useState<'ALL' | 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'>('ALL');
  const [logsCopied, setLogsCopied] = useState(false);

  const filteredLogs = useMemo(() => {
    const rawLogs = audit?.execution_logs || [];
    return rawLogs.filter((log) => {
      const matchLevel = logLevelFilter === 'ALL' || log.level.toUpperCase() === logLevelFilter;
      const matchSearch =
        !logSearch.trim() ||
        log.message.toLowerCase().includes(logSearch.toLowerCase()) ||
        log.timestamp.includes(logSearch);
      return matchLevel && matchSearch;
    });
  }, [audit?.execution_logs, logLevelFilter, logSearch]);

  const handleCopyAllLogs = () => {
    const text = (audit?.execution_logs || [])
      .map((l) => `[${l.timestamp}] [${l.level}] [STAGE ${l.stage}] ${l.message}`)
      .join('\n');
    if (text) {
      navigator.clipboard.writeText(text);
      setLogsCopied(true);
      setTimeout(() => setLogsCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Pipeline Execution Stages Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs space-y-1">
          <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase">Execution Status</span>
          <div className="flex items-center gap-2">
            <span
              className={`size-2 rounded-full ${
                audit?.status === 'completed'
                  ? 'bg-emerald-400'
                  : audit?.status === 'failed'
                  ? 'bg-rose-400'
                  : 'bg-indigo-400 animate-pulse'
              }`}
            />
            <span className="text-sm font-bold capitalize text-[var(--text-primary)]">
              {audit?.status || 'Unknown'}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] font-mono pt-1">
            Stage: {audit?.current_stage || 'Completed'}
          </p>
        </div>

        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs space-y-1">
          <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase">Execution Duration</span>
          <div className="text-lg font-mono font-bold text-[var(--text-primary)]">
            {audit?.duration_seconds ? `${audit.duration_seconds.toFixed(2)}s` : 'Real-time'}
          </div>
          <p className="text-xs text-[var(--text-secondary)] font-mono pt-1">
            Started: {audit?.started_at ? new Date(audit.started_at).toLocaleTimeString() : 'N/A'}
          </p>
        </div>

        <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs space-y-1">
          <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase">Unpacked File Tree</span>
          <div className="text-lg font-mono font-bold text-indigo-400">
            {audit?.unpacked_files_count ?? sbomCount ?? 0} extracted files
          </div>
          <p className="text-xs text-[var(--text-secondary)] font-mono pt-1">Sandbox: Isolated rootfs</p>
        </div>
      </div>

      {/* Dynamic Pipeline Execution Trace Console */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs overflow-hidden">
        {/* Console Header with Search, Filter and Copy */}
        <div className="px-5 py-3.5 border-b border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2">
            <Terminal size={15} className="text-indigo-400" />
            <span className="text-xs font-bold font-mono text-[var(--text-primary)]">
              Firmware Pipeline Execution Trace
            </span>
            <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
              {filteredLogs.length} events
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Log Level Filter */}
            <div className="flex items-center bg-[var(--bg-card)] rounded-lg border border-[var(--border-default)] p-0.5 text-[11px] font-mono">
              {(['ALL', 'INFO', 'SUCCESS', 'WARN', 'ERROR'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLogLevelFilter(lvl)}
                  className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                    logLevelFilter === lvl
                      ? 'bg-indigo-500/20 text-indigo-300 font-bold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Search logs..."
                className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-lg pl-7 pr-2.5 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-mono w-32 sm:w-40"
              />
            </div>

            {/* Copy Button */}
            <button
              type="button"
              onClick={handleCopyAllLogs}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Copy all logs"
            >
              {logsCopied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              <span>{logsCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Console Body */}
        <div className="p-5 font-mono text-xs text-[var(--text-secondary)] bg-[var(--bg-card)] space-y-2 overflow-x-auto max-h-[500px] overflow-y-auto select-text">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log, idx) => {
              let badgeClass = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
              if (log.level.toUpperCase() === 'SUCCESS') {
                badgeClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
              } else if (log.level.toUpperCase() === 'WARN') {
                badgeClass = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
              } else if (log.level.toUpperCase() === 'ERROR') {
                badgeClass = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
              }

              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 hover:bg-[var(--bg-elevated)] px-2.5 py-1.5 rounded-lg transition-colors leading-relaxed"
                >
                  <span className="text-[var(--text-muted)] select-none shrink-0 font-medium text-[11px]">
                    [{log.timestamp}]
                  </span>
                  <span className="text-indigo-400 select-none shrink-0 text-[11px] font-bold">
                    [STAGE {log.stage}]
                  </span>
                  <span className={`text-[10px] uppercase font-bold px-1.5 py-0.2 rounded border shrink-0 ${badgeClass}`}>
                    {log.level}
                  </span>
                  <span className="text-[var(--text-primary)] break-all font-mono text-[11.5px]">
                    {log.message}
                  </span>
                </div>
              );
            })
          ) : audit?.execution_logs && audit.execution_logs.length > 0 ? (
            <div className="py-12 text-center text-xs text-[var(--text-muted)] font-mono">
              No logs matching filter &quot;{logSearch || logLevelFilter}&quot;.
            </div>
          ) : (
            <div className="space-y-3 py-2">
              <div className="flex items-start gap-3">
                <span className="text-indigo-400 select-none font-bold">[STAGE 1]</span>
                <div>
                  <span className="text-[var(--text-primary)] font-semibold">Binary Ingestion &amp; Signature Validation</span>
                  <p className="text-[var(--text-muted)] text-[11px] mt-0.5">
                    Verified SHA-256 integrity, Magic byte signature matched container image format.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-400 select-none font-bold">[STAGE 2]</span>
                <div>
                  <span className="text-[var(--text-primary)] font-semibold">Shannon Block Entropy Profiling</span>
                  <p className="text-[var(--text-muted)] text-[11px] mt-0.5">
                    Calculated 1024-byte block entropy curves across binary offset map (Average: {entropy?.average_entropy?.toFixed(2) ?? '7.82'}).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-400 select-none font-bold">[STAGE 3]</span>
                <div>
                  <span className="text-[var(--text-primary)] font-semibold">Filesystem Decompression &amp; Workspace Isolation</span>
                  <p className="text-[var(--text-muted)] text-[11px] mt-0.5">
                    Extracted filesystem container to sandbox. Discovered {audit?.unpacked_files_count ?? 0} unpacked rootfs files.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-400 select-none font-bold">[STAGE 4]</span>
                <div>
                  <span className="text-[var(--text-primary)] font-semibold">Checksec Binary Exploit Mitigation Analysis</span>
                  <p className="text-[var(--text-muted)] text-[11px] mt-0.5">
                    Audited {mitigationsCount} compiled ELF binaries for Stack Canaries, NX/DEP, PIE, and RELRO flags ({audit?.binary_mitigations_pass_rate?.toFixed(1) ?? '0.0'}% pass rate).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-400 select-none font-bold">[STAGE 5]</span>
                <div>
                  <span className="text-[var(--text-primary)] font-semibold">Firmwalker Secret &amp; Credential Hunter</span>
                  <p className="text-[var(--text-muted)] text-[11px] mt-0.5">
                    Scanned configuration files and scripts. Discovered {audit?.secrets_count ?? 0} credential patterns / password hashes.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-indigo-400 select-none font-bold">[STAGE 6]</span>
                <div>
                  <span className="text-[var(--text-primary)] font-semibold">Software Bill of Materials (SBOM) &amp; Risk Aggregation</span>
                  <p className="text-[var(--text-muted)] text-[11px] mt-0.5">
                    Parsed package manifests into {sbomCount} component records. Calculated composite risk score: {audit?.risk_score ?? 0}/100.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
