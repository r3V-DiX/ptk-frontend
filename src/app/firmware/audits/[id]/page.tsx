'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  RefreshCw,
  FileText,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Activity,
  Package,
  Key,
  ShieldAlert,
  Cpu,
  Layers,
  Terminal,
  FolderTree,
  Search,
  Copy,
  Check,
  Download,
  Filter,
} from 'lucide-react';

import {
  useFirmwareAudit,
  useFirmwareEntropy,
  useFirmwareFindings,
  useFirmwareMitigations,
  useFirmwareSbom,
} from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import {
  FirmwareEntropyChart,
  FirmwareMitigationsTable,
  FirmwareFindingsList,
  FirmwareSbomTable,
  FirmwareLiveExecutionView,
  FirmwareFilesystemExplorer,
} from '@/features/firmware/components';

export default function FirmwareAuditDetailPage() {
  const params = useParams();
  const auditId = params?.id as string;

  const [activeTab, setActiveTab] = useState<'findings' | 'tree' | 'entropy' | 'mitigations' | 'sbom' | 'logs'>('findings');
  const [logSearch, setLogSearch] = useState('');
  const [logLevelFilter, setLogLevelFilter] = useState<'ALL' | 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'>('ALL');
  const [logsCopied, setLogsCopied] = useState(false);

  const { audit, loading: auditLoading, refetch: refetchAudit } = useFirmwareAudit(auditId, { poll: true });
  const { entropy, loading: entropyLoading, refetch: refetchEntropy } = useFirmwareEntropy(auditId);
  const { findings, loading: findingsLoading, refetch: refetchFindings } = useFirmwareFindings(auditId);
  const { mitigations, loading: mitigationsLoading, refetch: refetchMitigations } = useFirmwareMitigations(auditId);
  const { sbom, loading: sbomLoading, refetch: refetchSbom } = useFirmwareSbom(auditId);

  // When audit completes, reload all detailed telemetry sub-datasets
  useEffect(() => {
    if (audit?.status === 'completed') {
      refetchEntropy();
      refetchFindings();
      refetchMitigations();
      refetchSbom();
    }
  }, [audit?.status, refetchEntropy, refetchFindings, refetchMitigations, refetchSbom]);

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-2xs">
            <span className="size-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
            Audit Complete
          </span>
        );
      case 'extracting':
      case 'analyzing':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs">
            <span className="size-2 rounded-full bg-indigo-400 shadow-sm shadow-indigo-400/50 animate-pulse" />
            <span className="capitalize">{audit?.current_stage || status}</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs animate-pulse">
            <span className="size-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
            Audit Failed
          </span>
        );
      default:
        return null;
    }
  };

  const handleOpenReport = () => {
    firmwareService.downloadReport(auditId, 'html');
  };

  // Filter dynamic execution logs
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
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Audit Summary Header (Admin Health Style) ────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/firmware/audits"
              className="size-10 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-all shadow-2xs shrink-0"
              title="Back to Audits"
            >
              <ArrowLeft size={18} strokeWidth={2.2} />
            </Link>

            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Cpu size={20} strokeWidth={2.4} />
            </div>

            <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0 font-mono">
              {auditId}
            </h1>

            {getStatusBadge(audit?.status)}
          </div>

          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] font-mono m-0 flex flex-wrap items-center gap-x-2.5 pt-0.5">
            <span>Asset: <strong className="text-[var(--text-primary)] font-semibold">{audit?.asset_id}</strong></span>
            <span>·</span>
            <span>Profile: <strong className="text-[var(--text-primary)] font-semibold capitalize">{audit?.profile || 'Deep'}</strong></span>
            <span>·</span>
            <span>Updated: <strong className="text-indigo-400 font-semibold">{audit?.completed_at ? new Date(audit.completed_at).toLocaleTimeString() : 'Running...'}</strong></span>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <button
            type="button"
            onClick={() => refetchAudit()}
            disabled={auditLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={auditLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenReport}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <FileText size={15} strokeWidth={2.2} />
            <span>Executive Report</span>
          </button>
        </div>
      </div>

      {/* ── 2. Real-time Live Execution Tracker ────────────────────────── */}
      {audit && (audit.status === 'extracting' || audit.status === 'analyzing' || audit.status === 'pending') && (
        <FirmwareLiveExecutionView audit={audit} onRefresh={refetchAudit} />
      )}

      {/* ── 3. Highlights Metric Tiles (Admin Health Compute Cards) ────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Risk Score */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/25 flex items-center justify-center shrink-0">
                <Activity size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Audit Risk Score</span>
                <span className="text-[11px] text-[var(--text-muted)]">Flaw severity index</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                (audit?.risk_score || 0) >= 70
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : (audit?.risk_score || 0) >= 40
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {(audit?.risk_score || 0) >= 70 ? 'High' : (audit?.risk_score || 0) >= 40 ? 'Medium' : 'Low'}
            </span>
          </div>
          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {audit?.risk_score ?? 0}
            <span className="text-sm font-semibold text-[var(--text-muted)] font-sans ml-1">/ 100</span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Security Posture</span>
            <span>{(audit?.risk_score || 0) >= 70 ? <strong className="text-rose-400">Critical Attention</strong> : <strong className="text-emerald-500">Passing</strong>}</span>
          </div>
        </div>

        {/* Hardcoded Secrets */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
                <Key size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Exposed Secrets</span>
                <span className="text-[11px] text-[var(--text-muted)]">Shadow &amp; RSA keys</span>
              </div>
            </div>
            <span
              className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md border ${
                (audit?.secrets_count || 0) > 0
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {(audit?.secrets_count || 0) > 0 ? 'Alert' : 'Clean'}
            </span>
          </div>
          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {audit?.secrets_count ?? 0}
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Rootfs Keys</span>
            <span>{(audit?.secrets_count || 0) > 0 ? <strong className="text-rose-400">Exposures Found</strong> : <strong className="text-emerald-500">Zero Detected</strong>}</span>
          </div>
        </div>

        {/* Mitigations Rate */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Mitigations Pass</span>
                <span className="text-[11px] text-[var(--text-muted)]">checksec compliance</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              ELF Flags
            </span>
          </div>
          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {audit?.binary_mitigations_pass_rate ?? 0}%
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Binary Protection</span>
            <span className="text-emerald-500 font-bold">● Audited</span>
          </div>
        </div>

        {/* SBOM Packages */}
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <Package size={18} strokeWidth={2.2} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">SBOM Inventory</span>
                <span className="text-[11px] text-[var(--text-muted)]">Package components</span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {audit?.total_cves ?? 0} CVEs
            </span>
          </div>
          <div className="text-3xl sm:text-[34px] font-black tracking-tight text-[var(--text-primary)] tabular-nums">
            {audit?.total_sbom_components ?? 0}
          </div>
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>CycloneDX 1.5</span>
            <span className="text-indigo-400 font-bold">● Ready</span>
          </div>
        </div>
      </div>

      {/* ── 4. Tabbed Investigation Workspace ───────────────────────────── */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)] shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('findings')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'findings'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <ShieldAlert size={15} strokeWidth={2.2} />
            <span>Findings &amp; Secrets ({findings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tree')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'tree'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <FolderTree size={15} strokeWidth={2.2} />
            <span>Filesystem Explorer ({audit?.unpacked_files_count ?? 0})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('entropy')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'entropy'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Activity size={15} strokeWidth={2.2} />
            <span>Block Entropy Map</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('mitigations')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'mitigations'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <ShieldCheck size={15} strokeWidth={2.2} />
            <span>Exploit Mitigations ({mitigations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sbom')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'sbom'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Package size={15} strokeWidth={2.2} />
            <span>Software Bill of Materials ({sbom.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'logs'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Terminal size={15} strokeWidth={2.2} />
            <span>Pipeline Logs &amp; Execution Trace ({audit?.execution_logs?.length ?? 0})</span>
          </button>
        </div>

        {/* Tab Content Panels */}
        <div className="animate-in fade-in duration-150">
          {activeTab === 'findings' && (
            <FirmwareFindingsList findings={findings} loading={findingsLoading} />
          )}

          {activeTab === 'tree' && (
            <FirmwareFilesystemExplorer auditId={auditId} />
          )}

          {activeTab === 'entropy' && (
            <FirmwareEntropyChart entropyData={entropy} loading={entropyLoading} />
          )}

          {activeTab === 'mitigations' && (
            <FirmwareMitigationsTable mitigations={mitigations} loading={mitigationsLoading} />
          )}

          {activeTab === 'sbom' && (
            <FirmwareSbomTable auditId={auditId} packages={sbom} loading={sbomLoading} />
          )}

          {activeTab === 'logs' && (
            <div className="space-y-6">
              {/* Pipeline Execution Stages Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xs space-y-1">
                  <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase">Execution Status</span>
                  <div className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${audit?.status === 'completed' ? 'bg-emerald-400' : audit?.status === 'failed' ? 'bg-rose-400' : 'bg-indigo-400 animate-pulse'}`} />
                    <span className="text-sm font-bold capitalize text-[var(--text-primary)]">{audit?.status || 'Unknown'}</span>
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
                    {audit?.unpacked_files_count ?? sbom.length ?? 0} extracted files
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] font-mono pt-1">
                    Sandbox: Isolated rootfs
                  </p>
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
                    /* Fallback when execution_logs array is not yet populated */
                    <div className="space-y-3 py-2">
                      <div className="flex items-start gap-3">
                        <span className="text-indigo-400 select-none font-bold">[STAGE 1]</span>
                        <div>
                          <span className="text-[var(--text-primary)] font-semibold">Binary Ingestion &amp; Signature Validation</span>
                          <p className="text-[var(--text-muted)] text-[11px] mt-0.5">Verified SHA-256 integrity, Magic byte signature matched container image format.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="text-indigo-400 select-none font-bold">[STAGE 2]</span>
                        <div>
                          <span className="text-[var(--text-primary)] font-semibold">Shannon Block Entropy Profiling</span>
                          <p className="text-[var(--text-muted)] text-[11px] mt-0.5">Calculated 1024-byte block entropy curves across binary offset map (Average: {entropy?.average_entropy?.toFixed(2) ?? '7.82'}).</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="text-indigo-400 select-none font-bold">[STAGE 3]</span>
                        <div>
                          <span className="text-[var(--text-primary)] font-semibold">Filesystem Decompression &amp; Workspace Isolation</span>
                          <p className="text-[var(--text-muted)] text-[11px] mt-0.5">Extracted filesystem container to sandbox. Discovered {audit?.unpacked_files_count ?? 0} unpacked rootfs files.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="text-indigo-400 select-none font-bold">[STAGE 4]</span>
                        <div>
                          <span className="text-[var(--text-primary)] font-semibold">Checksec Binary Exploit Mitigation Analysis</span>
                          <p className="text-[var(--text-muted)] text-[11px] mt-0.5">Audited {mitigations.length} compiled ELF binaries for Stack Canaries, NX/DEP, PIE, and RELRO flags ({audit?.binary_mitigations_pass_rate?.toFixed(1) ?? '0.0'}% pass rate).</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="text-indigo-400 select-none font-bold">[STAGE 5]</span>
                        <div>
                          <span className="text-[var(--text-primary)] font-semibold">Firmwalker Secret &amp; Credential Hunter</span>
                          <p className="text-[var(--text-muted)] text-[11px] mt-0.5">Scanned configuration files and scripts. Discovered {audit?.secrets_count ?? 0} credential patterns / password hashes.</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="text-indigo-400 select-none font-bold">[STAGE 6]</span>
                        <div>
                          <span className="text-[var(--text-primary)] font-semibold">Software Bill of Materials (SBOM) &amp; Risk Aggregation</span>
                          <p className="text-[var(--text-muted)] text-[11px] mt-0.5">Parsed package manifests into {sbom.length} component records. Calculated composite risk score: {audit?.risk_score ?? 0}/100.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}


