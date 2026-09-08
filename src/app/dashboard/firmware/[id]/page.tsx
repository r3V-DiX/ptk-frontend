'use client';

import React, { useState, useEffect } from 'react';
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
  Terminal,
  FolderTree,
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

export default function DashboardFirmwareDetailPage() {
  const params = useParams();
  const auditId = params?.id as string;

  const [activeTab, setActiveTab] = useState<'findings' | 'tree' | 'entropy' | 'mitigations' | 'sbom' | 'logs'>('findings');

  const { audit, loading: auditLoading, isStreaming, connectionMode, refetch: refetchAudit } = useFirmwareAudit(auditId, { poll: true, stream: true });
  const { entropy, loading: entropyLoading, refetch: refetchEntropy } = useFirmwareEntropy(auditId);
  const { findings, loading: findingsLoading, refetch: refetchFindings } = useFirmwareFindings(auditId);
  const { mitigations, loading: mitigationsLoading, refetch: refetchMitigations } = useFirmwareMitigations(auditId);
  const { sbom, loading: sbomLoading, refetch: refetchSbom } = useFirmwareSbom(auditId);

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
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-2xs">
            <span className="size-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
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

  return (
    <div className="flex flex-col gap-6 w-full pb-16">
      {/* ── Top Summary Header ─────────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/firmware/dashboard"
              className="size-10 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-all shadow-2xs shrink-0"
              title="Back to Firmware Dashboard"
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

      {/* ── Real-time Live Execution Tracker ──────────────────────────── */}
      {audit && (audit.status === 'extracting' || audit.status === 'analyzing' || audit.status === 'pending') && (
        <FirmwareLiveExecutionView
          audit={audit}
          isStreaming={isStreaming}
          connectionMode={connectionMode}
          onRefresh={refetchAudit}
        />
      )}

      {/* ── Highlights Metric Tiles ────────────────────────────────────── */}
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

      {/* ── Tabbed Investigation Workspace ─────────────────────────────── */}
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
        </div>
      </section>
    </div>
  );
}

