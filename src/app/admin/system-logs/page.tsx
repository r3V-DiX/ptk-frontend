// Path: src/app/admin/system-logs/page.tsx
// Authoritative Pentoolkit V2 Platform System Logs & Diagnostics Console

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Terminal,
  RefreshCw,
  Download,
  Search,
  Filter,
  Sliders,
  Radio,
  Copy,
  Check,
  RotateCcw,
  AlertOctagon,
  AlertTriangle,
  Info,
  Bug,
  Activity,
  Layers,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  usePlatformSystemLogs,
  useSystemLogLevels,
  useSetSystemLogLevel,
} from '@/features/platform-admin/hooks/use-platform-admin';
import { platformAdminAPI } from '@/features/platform-admin/services/platform-admin.service';
import type { PlatformSystemLogItem, LoggerLevelItem } from '@/features/platform-admin/types';
import { useToast } from '@/contexts/toast-context';

const LEVELS = ['ALL', 'CRITICAL', 'ERROR', 'WARNING', 'INFO', 'DEBUG'] as const;

export default function AdminSystemLogsPage() {
  const toast = useToast();

  const [autoRefresh, setAutoRefresh] = useState(true);
  const [pollInterval, setPollInterval] = useState<number>(5000);
  const [level, setLevel] = useState<string>('ALL');
  const [loggerName, setLoggerName] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [requestId, setRequestId] = useState<string>('');
  const [scanId, setScanId] = useState<string>('');
  const [limit, setLimit] = useState<number>(200);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showLevelModal, setShowLevelModal] = useState(false);

  // System logs query
  const {
    data: logData,
    isLoading,
    isFetching,
    refetch,
    dataUpdatedAt,
  } = usePlatformSystemLogs({
    limit,
    level: level !== 'ALL' ? level : undefined,
    logger_name: loggerName !== 'ALL' ? loggerName : undefined,
    search: search.trim() || undefined,
    request_id: requestId.trim() || undefined,
    scan_id: scanId.trim() || undefined,
  });

  // Logger levels query & mutation
  const { data: loggerLevels, refetch: refetchLevels } = useSystemLogLevels();
  const setLogLevelMutation = useSetSystemLogLevel();

  // Auto-polling effect
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      refetch();
    }, pollInterval);
    return () => clearInterval(interval);
  }, [autoRefresh, pollInterval, refetch]);

  const items = logData?.items ?? [];
  const totalScanned = logData?.total_scanned ?? 0;
  const returnedCount = logData?.returned_count ?? 0;
  const fileSizeKB = logData?.file_size_bytes ? (logData.file_size_bytes / 1024).toFixed(1) : '0';
  const availableLoggers = logData?.available_loggers ?? [];

  // Copy single raw log line
  const handleCopyLine = async (line: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(line);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  // Copy entire visible buffer
  const handleCopyAll = async () => {
    if (items.length === 0) return;
    try {
      const fullText = items.map((i) => i.raw_line).join('\n');
      await navigator.clipboard.writeText(fullText);
      toast.success(`Copied ${items.length} log lines to clipboard`);
    } catch {
      toast.error('Failed to copy buffer');
    }
  };

  // Download raw .log file
  const handleDownloadLog = async () => {
    try {
      setIsDownloading(true);
      const blob = await platformAdminAPI.systemLogs.download();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `pentoolkit-system-logs-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.log`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Raw log file downloaded successfully');
    } catch {
      toast.error('Failed to download system log file');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleClearFilters = () => {
    setLevel('ALL');
    setLoggerName('ALL');
    setSearch('');
    setRequestId('');
    setScanId('');
    setLimit(200);
  };

  const secondsAgo = dataUpdatedAt ? Math.max(0, Math.floor((Date.now() - dataUpdatedAt) / 1000)) : 0;
  const updatedString = secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`;

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* ── 1. Header & Quick Actions ───────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20 flex items-center justify-center">
              <Terminal size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0 flex items-center gap-2.5">
                Platform System Logs
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  LIVE STREAM
                </span>
              </h1>
              <p className="text-xs text-[var(--text-muted)] m-0">
                Operational server logs, background Celery tasks, exception traces, and ambient trace correlation.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Refresh interval / auto poll toggle */}
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-elevated)] px-3 py-2 border border-[var(--border-default)] rounded-xl shadow-2xs hover:bg-[var(--bg-hover)] transition-colors">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-[var(--border-default)] text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span className="flex items-center gap-1.5">
              <Radio size={13} className={autoRefresh ? 'text-emerald-500 animate-pulse' : 'text-[var(--text-muted)]'} />
              <span>Auto-poll ({pollInterval / 1000}s)</span>
            </span>
          </label>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={isFetching || isLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLevelModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
          >
            <Sliders size={14} className="text-amber-500" />
            <span>Log Levels</span>
          </button>

          <button
            type="button"
            onClick={handleCopyAll}
            disabled={items.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-40"
          >
            <Copy size={14} className="text-indigo-400" />
            <span>Copy All</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadLog}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer disabled:opacity-40"
          >
            <Download size={14} className={isDownloading ? 'animate-bounce text-emerald-500' : 'text-emerald-500'} />
            <span>{isDownloading ? 'Downloading...' : 'Download .log'}</span>
          </button>
        </div>
      </div>

      {/* ── 2. Metric HUD Bar ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">Buffer Lines</span>
            <span className="text-2xl font-black text-[var(--text-primary)] tabular-nums">{returnedCount}</span>
          </div>
          <Activity size={20} className="text-indigo-400" />
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">Scanned Tail</span>
            <span className="text-2xl font-black text-[var(--text-primary)] tabular-nums">{totalScanned}</span>
          </div>
          <Layers size={20} className="text-cyan-400" />
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">File Size</span>
            <span className="text-2xl font-black text-[var(--text-primary)] tabular-nums">{fileSizeKB} <span className="text-xs font-normal text-[var(--text-muted)]">KB</span></span>
          </div>
          <Download size={20} className="text-emerald-400" />
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">Last Synced</span>
            <span className="text-lg font-black text-[var(--text-primary)]">{updatedString}</span>
          </div>
          <RefreshCw size={20} className="text-violet-400" />
        </div>
      </div>

      {/* ── 3. Filters & Subsystem Bar ──────────────────────────────────── */}
      <div className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs space-y-4">
        {/* Severity Level Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-muted)] mr-1">Severity:</span>
          {LEVELS.map((lvl) => {
            const active = level === lvl;
            let activeColor = 'bg-indigo-600 text-white';
            if (lvl === 'CRITICAL') activeColor = 'bg-fuchsia-600 text-white';
            if (lvl === 'ERROR') activeColor = 'bg-rose-600 text-white';
            if (lvl === 'WARNING') activeColor = 'bg-amber-600 text-white';
            if (lvl === 'INFO') activeColor = 'bg-emerald-600 text-white';
            if (lvl === 'DEBUG') activeColor = 'bg-cyan-600 text-white';

            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  active
                    ? `${activeColor} shadow-xs`
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Subsystem / Logger */}
          <div className="relative">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Subsystem</label>
            <select
              value={loggerName}
              onChange={(e) => setLoggerName(e.target.value)}
              className="w-full h-10 px-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs text-[var(--text-primary)] font-medium focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="ALL">All Subsystems</option>
              {availableLoggers.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          {/* Search */}
          <div className="relative">
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Search Content</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-3 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search messages, errors..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs text-[var(--text-primary)] focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Trace Request ID */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Request ID</label>
            <input
              type="text"
              placeholder="e.g. req_59a423a0"
              value={requestId}
              onChange={(e) => setRequestId(e.target.value)}
              className="w-full h-10 px-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs font-mono text-[var(--text-primary)] focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Scan ID */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Scan ID</label>
            <input
              type="text"
              placeholder="e.g. scn_nuclei_99"
              value={scanId}
              onChange={(e) => setScanId(e.target.value)}
              className="w-full h-10 px-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs font-mono text-[var(--text-primary)] focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Line Limit & Reset */}
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1 block">Lines</label>
              <select
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full h-10 px-3 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-xl text-xs text-[var(--text-primary)] font-medium focus:ring-1 focus:ring-indigo-500 cursor-pointer"
              >
                <option value={50}>50 lines</option>
                <option value={100}>100 lines</option>
                <option value={200}>200 lines</option>
                <option value={500}>500 lines</option>
                <option value={1000}>1,000 lines</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleClearFilters}
              title="Reset Filters"
              className="h-10 px-3 flex items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Monospace Terminal Stream Viewer ─────────────────────────── */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
        {/* Terminal Title Bar */}
        <div className="px-4 py-2.5 bg-zinc-900/90 border-b border-zinc-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-3 rounded-full bg-rose-500/80" />
            <div className="size-3 rounded-full bg-amber-500/80" />
            <div className="size-3 rounded-full bg-emerald-500/80" />
            <span className="ml-2 text-xs font-mono text-zinc-400 font-semibold">pentoolkit@prod-cluster: logs/app.log (tail)</span>
          </div>
          <span className="text-[11px] font-mono text-zinc-500">
            {returnedCount} entries rendered
          </span>
        </div>

        {/* Log Stream Output */}
        <div className="p-4 font-mono text-xs overflow-x-auto max-h-[750px] overflow-y-auto space-y-1 divide-y divide-zinc-900/50">
          {isLoading && (
            <div className="py-20 flex flex-col items-center justify-center text-zinc-500 gap-3">
              <RefreshCw size={24} className="animate-spin text-indigo-400" />
              <span>Loading log buffer...</span>
            </div>
          )}

          {!isLoading && items.length === 0 && (
            <div className="py-20 flex flex-col items-center justify-center text-zinc-500 gap-2">
              <Terminal size={32} className="text-zinc-600" />
              <span className="font-semibold text-zinc-400">No matching log records found in tail buffer</span>
              <span className="text-[11px] text-zinc-600">Try adjusting your filters or increasing line scan window.</span>
            </div>
          )}

          {!isLoading &&
            items.map((entry, idx) => {
              const isCopied = copiedIndex === idx;

              // Colorize level badge
              let badgeColor = 'bg-zinc-800 text-zinc-300';
              if (entry.level === 'CRITICAL') badgeColor = 'bg-fuchsia-950 text-fuchsia-300 border border-fuchsia-800/50';
              if (entry.level === 'ERROR') badgeColor = 'bg-rose-950 text-rose-300 border border-rose-800/50';
              if (entry.level === 'WARNING') badgeColor = 'bg-amber-950 text-amber-300 border border-amber-800/50';
              if (entry.level === 'INFO') badgeColor = 'bg-emerald-950 text-emerald-300 border border-emerald-800/50';
              if (entry.level === 'DEBUG') badgeColor = 'bg-cyan-950 text-cyan-300 border border-cyan-800/50';

              return (
                <div
                  key={idx}
                  className="group pt-1 pb-1 hover:bg-zinc-900/40 rounded px-2 flex items-start gap-3 transition-colors text-zinc-300"
                >
                  {/* Line Number */}
                  <span className="select-none text-zinc-600 text-[10px] w-8 text-right shrink-0 pt-0.5">
                    {idx + 1}
                  </span>

                  {/* Timestamp */}
                  {entry.timestamp && (
                    <span className="text-zinc-500 shrink-0 text-[11px] pt-0.5">
                      {entry.timestamp.replace('Z', '').split('T')[1] || entry.timestamp}
                    </span>
                  )}

                  {/* Level Badge */}
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 uppercase tracking-wide ${badgeColor}`}>
                    {entry.level}
                  </span>

                  {/* Logger Name */}
                  <span className="text-indigo-400 shrink-0 font-semibold max-w-[140px] truncate text-[11px] pt-0.5" title={entry.logger}>
                    [{entry.logger}]
                  </span>

                  {/* Correlation Tags */}
                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    {entry.request_id && (
                      <span
                        onClick={() => setRequestId(entry.request_id!)}
                        title={`Filter by request ID: ${entry.request_id}`}
                        className="text-[10px] bg-sky-950/80 text-sky-300 px-1.5 py-0.2 rounded border border-sky-800/40 cursor-pointer hover:bg-sky-900"
                      >
                        req:{entry.request_id.slice(0, 8)}
                      </span>
                    )}
                    {entry.scan_id && (
                      <span
                        onClick={() => setScanId(entry.scan_id!)}
                        title={`Filter by scan ID: ${entry.scan_id}`}
                        className="text-[10px] bg-cyan-950/80 text-cyan-300 px-1.5 py-0.2 rounded border border-cyan-800/40 cursor-pointer hover:bg-cyan-900"
                      >
                        scn:{entry.scan_id.slice(0, 8)}
                      </span>
                    )}
                  </div>

                  {/* Log Message */}
                  <div className="flex-1 min-w-0 break-words whitespace-pre-wrap text-[11.5px] leading-relaxed pt-0.5">
                    {entry.message}
                  </div>

                  {/* Quick Copy Action */}
                  <button
                    type="button"
                    onClick={() => handleCopyLine(entry.raw_line, idx)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-zinc-200 transition-opacity p-1 cursor-pointer"
                    title="Copy Line"
                  >
                    {isCopied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  </button>
                </div>
              );
            })}
        </div>
      </div>

      {/* ── 5. Runtime Log Level Management Modal ───────────────────────── */}
      {showLevelModal && (
        <div
          role="presentation"
          onClick={() => setShowLevelModal(false)}
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
          >
            <div className="p-6 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]/50">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center">
                  <Sliders size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)] m-0">
                    Dynamic Runtime Log Level Control
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0">
                    Elevate module log levels in-memory for deep debugging without server restarts.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowLevelModal(false)}
                className="size-8 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 max-h-[480px] overflow-y-auto space-y-3">
              {loggerLevels && loggerLevels.length > 0 ? (
                loggerLevels.map((lg) => (
                  <div
                    key={lg.name}
                    className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex items-center justify-between gap-4"
                  >
                    <div>
                      <span className="text-xs font-mono font-bold text-[var(--text-primary)] block">
                        {lg.name}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Current: <strong className="text-indigo-400 font-mono">{lg.level}</strong> (Configured: {lg.configured_level})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {(['DEBUG', 'INFO', 'WARNING', 'ERROR'] as const).map((lvl) => {
                        const isCurrent = lg.level === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            disabled={setLogLevelMutation.isPending || isCurrent}
                            onClick={async () => {
                              try {
                                await setLogLevelMutation.mutateAsync({ loggerName: lg.name, level: lvl });
                                toast.success(`Logger ${lg.name} updated to ${lvl}`);
                                refetchLevels();
                              } catch {
                                toast.error(`Failed to update logger ${lg.name}`);
                              }
                            }}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${
                              isCurrent
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            } disabled:opacity-50`}
                          >
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                  Loading registered loggers...
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 flex justify-end">
              <button
                type="button"
                onClick={() => setShowLevelModal(false)}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
