'use client';

import React, { useRef, useState, useMemo, useEffect } from 'react';
import {
  Terminal,
  Search,
  ArrowDownToLine,
  Copy,
  Check,
  Download,
  Loader2,
} from 'lucide-react';

interface TelemetryLogEntry {
  timestamp: string;
  level: string;
  stage?: number;
  message: string;
}

interface ExecutionTelemetryConsoleProps {
  logs: TelemetryLogEntry[];
  auditId?: string;
}

export function ExecutionTelemetryConsole({ logs, auditId }: ExecutionTelemetryConsoleProps) {
  const [logFilter, setLogFilter] = useState<'ALL' | 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS'>('ALL');
  const [logSearch, setLogSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [copiedLogs, setCopiedLogs] = useState(false);
  const logTerminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll && logTerminalRef.current) {
      logTerminalRef.current.scrollTop = logTerminalRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesLevel = logFilter === 'ALL' || log.level?.toUpperCase() === logFilter;
      const matchesSearch =
        !logSearch ||
        log.message.toLowerCase().includes(logSearch.toLowerCase()) ||
        log.level.toLowerCase().includes(logSearch.toLowerCase()) ||
        log.timestamp.includes(logSearch);
      return matchesLevel && matchesSearch;
    });
  }, [logs, logFilter, logSearch]);

  const handleCopyAllLogs = () => {
    if (logs.length === 0) return;
    const formatted = logs.map((l) => `[${l.timestamp}] [${l.level}] [STAGE ${l.stage}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(formatted);
    setCopiedLogs(true);
    setTimeout(() => setCopiedLogs(false), 2000);
  };

  const handleDownloadLogs = () => {
    if (logs.length === 0) return;
    const formatted = logs.map((l) => `[${l.timestamp}] [${l.level}] [STAGE ${l.stage}] ${l.message}`).join('\n');
    const blob = new Blob([formatted], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `firmware_audit_${auditId || 'logs'}.log`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-md overflow-hidden">
      {/* Terminal Header Bar */}
      <div className="px-5 py-3.5 border-b border-[var(--border-default)] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-3">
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

        {/* Controls Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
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

          <button
            type="button"
            onClick={handleCopyAllLogs}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-mono rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            title="Copy console logs to clipboard"
          >
            {copiedLogs ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
            <span>{copiedLogs ? 'Copied' : 'Copy'}</span>
          </button>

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

      {/* Search inside logs */}
      {logs.length > 5 && (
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

      {/* CRT Display */}
      <div
        ref={logTerminalRef}
        className="p-5 font-mono text-xs max-h-[360px] overflow-y-auto space-y-1.5 bg-[#0b0f19] text-[#e2e8f0] select-text scrollbar-thin border-t border-[var(--border-subtle)]"
      >
        {filteredLogs.length === 0 ? (
          logs.length === 0 ? (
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
  );
}
