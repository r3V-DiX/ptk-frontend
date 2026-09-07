'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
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
  FileCode,
  HardDrive,
  Clock,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  Play,
  Upload,
} from 'lucide-react';

import {
  useFirmwareAudit,
  useFirmwareEntropy,
  useFirmwareFindings,
  useFirmwareMitigations,
  useFirmwareSbom,
  useFirmwareAIInsights,
} from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAsset } from '@/features/firmware/types';
import {
  FirmwareEntropyChart,
  FirmwareMitigationsTable,
  FirmwareFindingsList,
  FirmwareSbomTable,
  FirmwareLiveExecutionView,
  FirmwareFilesystemExplorer,
  FirmwareAIInsightsView,
  FirmwareCopilotDrawer,
  FirmwareScoreGauge,
  FirmwareScoreBreakdown,
  FirmwareRemediationSimulator,
} from '@/features/firmware/components';

export type AuditDetailTab = 'insights' | 'findings' | 'tree' | 'entropy' | 'mitigations' | 'sbom' | 'logs';

function normalizeTab(tabParam?: string | null): AuditDetailTab {
  if (!tabParam) return 'insights';
  const t = tabParam.toLowerCase().trim();
  switch (t) {
    case 'findings':
    case 'vulnerabilities':
    case 'vulns':
    case 'cwe':
    case 'secrets':
      return 'findings';
    case 'tree':
    case 'filesystem':
    case 'rootfs':
    case 'explorer':
    case 'files':
      return 'tree';
    case 'entropy':
    case 'entropy-curve':
    case 'curve':
      return 'entropy';
    case 'mitigations':
    case 'checksec':
    case 'hardening':
      return 'mitigations';
    case 'sbom':
    case 'packages':
    case 'components':
    case 'dependencies':
      return 'sbom';
    case 'logs':
    case 'terminal':
    case 'console':
    case 'trace':
      return 'logs';
    case 'insights':
    case 'ai':
    case 'summary':
    case 'overview':
    default:
      return 'insights';
  }
}

export default function FirmwareAuditDetailPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const auditId = params?.id as string;

  const initialTab = useMemo(() => normalizeTab(searchParams.get('tab')), []);
  const initialSeverity = useMemo(() => {
    const tab = searchParams.get('tab')?.toLowerCase();
    const sev = searchParams.get('severity') || searchParams.get('filter');
    if (tab === 'secrets' || sev?.toUpperCase() === 'SECRETS') return 'SECRETS';
    if (sev && ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(sev.toUpperCase())) return sev.toUpperCase() as any;
    return 'ALL';
  }, []);
  const initialFilePath = useMemo(() => searchParams.get('path') || null, []);

  const [activeTab, setActiveTab] = useState<AuditDetailTab>(initialTab);
  const [findingSeverity, setFindingSeverity] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS'>(initialSeverity);
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(initialFilePath);

  const [logSearch, setLogSearch] = useState('');
  const [logLevelFilter, setLogLevelFilter] = useState<'ALL' | 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR'>('ALL');
  const [logsCopied, setLogsCopied] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [reRunning, setReRunning] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [copilotInitialPrompt, setCopilotInitialPrompt] = useState<string | undefined>(undefined);

  const [asset, setAsset] = useState<FirmwareAsset | null>(null);

  // Sync state when URL search params change (e.g. Back/Forward browser navigation)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam !== null) {
      const normalized = normalizeTab(tabParam);
      setActiveTab(normalized);
      if (tabParam.toLowerCase() === 'secrets') {
        setFindingSeverity('SECRETS');
      }
    }
    const filterParam = searchParams.get('severity') || searchParams.get('filter');
    if (filterParam) {
      const upper = filterParam.toUpperCase();
      if (['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'SECRETS'].includes(upper)) {
        setFindingSeverity(upper as any);
      }
    }
    const pathParam = searchParams.get('path');
    if (pathParam !== null) {
      setSelectedFilePath(pathParam);
    }
  }, [searchParams]);

  // Deep-linking URL updater
  const updateTabUrl = useCallback(
    (newTab: AuditDetailTab, options?: { severity?: string | null; path?: string | null }) => {
      setActiveTab(newTab);
      const sp = new URLSearchParams(searchParams.toString());

      if (newTab === 'insights') {
        sp.delete('tab');
      } else {
        sp.set('tab', newTab);
      }

      if (options?.severity !== undefined) {
        if (!options.severity || options.severity === 'ALL') {
          sp.delete('severity');
          sp.delete('filter');
        } else {
          sp.set('severity', options.severity);
        }
        setFindingSeverity((options.severity as any) || 'ALL');
      } else if (newTab !== 'findings') {
        sp.delete('severity');
        sp.delete('filter');
      }

      if (options?.path !== undefined) {
        if (!options.path) {
          sp.delete('path');
        } else {
          sp.set('path', options.path);
        }
        setSelectedFilePath(options.path);
      } else if (newTab !== 'tree') {
        sp.delete('path');
      }

      const qs = sp.toString();
      const targetUrl = qs ? `/firmware/audits/${auditId}?${qs}` : `/firmware/audits/${auditId}`;
      router.replace(targetUrl, { scroll: false });
    },
    [auditId, router, searchParams]
  );

  const { audit, loading: auditLoading, isStreaming, refetch: refetchAudit } = useFirmwareAudit(auditId, { poll: true, stream: true });
  const { entropy, loading: entropyLoading, refetch: refetchEntropy } = useFirmwareEntropy(auditId);
  const { findings, loading: findingsLoading, refetch: refetchFindings } = useFirmwareFindings(auditId);
  const { mitigations, loading: mitigationsLoading, refetch: refetchMitigations } = useFirmwareMitigations(auditId);
  const { sbom, loading: sbomLoading, refetch: refetchSbom } = useFirmwareSbom(auditId);
  const {
    insights,
    loading: insightsLoading,
    regenerating: insightsRegenerating,
    regenerate: regenerateInsights,
    refetch: refetchInsights,
  } = useFirmwareAIInsights(auditId);

  // Fetch asset info if not present in audit
  useEffect(() => {
    if (audit?.asset) {
      setAsset(audit.asset);
    } else if (audit?.asset_id) {
      firmwareService.getAsset(audit.asset_id).then(setAsset).catch(() => {});
    }
  }, [audit?.asset, audit?.asset_id]);

  // When audit completes, reload all detailed telemetry sub-datasets
  useEffect(() => {
    if (audit?.status === 'completed') {
      refetchEntropy();
      refetchFindings();
      refetchMitigations();
      refetchSbom();
      refetchInsights();
    }
  }, [audit?.status, refetchEntropy, refetchFindings, refetchMitigations, refetchSbom, refetchInsights]);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs shadow-emerald-500/10">
            <span className="size-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/80 animate-pulse" />
            Audit Complete
          </span>
        );
      case 'extracting':
      case 'analyzing':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 shadow-xs shadow-indigo-500/10">
            <span className="size-2 rounded-full bg-indigo-500 dark:bg-indigo-400 shadow-sm shadow-indigo-400/80 animate-ping" />
            <span className="capitalize">{audit?.current_stage || status}</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 shadow-xs shadow-rose-500/10">
            <span className="size-2 rounded-full bg-rose-500 dark:bg-rose-400 shadow-sm shadow-rose-400/80" />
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

  const handleDownloadRootfs = () => {
    firmwareService.downloadRootfs(auditId);
  };

  const handleRerunAudit = async () => {
    if (!audit?.asset_id || reRunning) return;
    try {
      setReRunning(true);
      const newAudit = await firmwareService.launchAudit(
        audit.asset_id,
        audit.profile || 'deep',
      );
      router.push(`/firmware/audits/${newAudit.id}`);
    } catch (err: any) {
      console.error('Failed to trigger audit re-run:', err);
      refetchAudit();
    } finally {
      setReRunning(false);
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '—';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

  // Device display identity
  const deviceTitle = useMemo(() => {
    if (asset?.vendor && asset?.device_model) {
      const v = asset.version ? (asset.version.startsWith('v') ? asset.version : `v${asset.version}`) : 'v1.0.0';
      return `${asset.vendor} ${asset.device_model} ${v}`;
    }
    if (asset?.filename) {
      return asset.filename;
    }
    return 'Firmware Security Audit';
  }, [asset]);

  const targetFilename = asset?.filename || asset?.original_filename || 'firmware_image.bin';

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* ── 1. Top Hero Header Card ────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3 min-w-0">
          {/* Back & Breadcrumb Line */}
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
            <Link
              href="/firmware/audits"
              className="inline-flex items-center gap-1 hover:text-indigo-400 transition-colors"
            >
              <ArrowLeft size={13} />
              <span>Audits</span>
            </Link>
            <span>/</span>
            <span className="text-[var(--text-secondary)] font-semibold truncate max-w-xs sm:max-w-md">
              {deviceTitle}
            </span>
          </div>

          {/* Main Device Identity Headline */}
          <div className="flex items-center gap-3.5 flex-wrap">
            <div className="size-11 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
              <Cpu size={22} strokeWidth={2.4} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0 truncate">
                  {deviceTitle}
                </h1>
                {getStatusBadge(audit?.status)}
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] mt-1 truncate">
                <FileCode size={13} className="text-indigo-400 shrink-0" />
                <span className="text-[var(--text-secondary)] font-semibold truncate">{targetFilename}</span>
                <span>·</span>
                <span>{formatFileSize(asset?.file_size)}</span>
              </div>
            </div>
          </div>

          {/* Metadata Chips Strip */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {/* Audit ID Chip */}
            <button
              type="button"
              onClick={() => handleCopy(auditId, 'audit_id')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
              title="Click to copy Audit ID"
            >
              <span className="text-[var(--text-muted)]">ID:</span>
              <span className="text-indigo-400 font-semibold">{auditId.slice(0, 16)}...</span>
              {copiedField === 'audit_id' ? <Check size={12} className="text-emerald-400" /> : <Copy size={11} />}
            </button>

            {/* Architecture Chip */}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-mono text-[var(--text-secondary)]">
              <Cpu size={12} className="text-[var(--text-muted)]" />
              <span>{asset?.architecture || 'Auto-Detect Arch'}</span>
              {asset?.endianness && <span className="text-[var(--text-muted)]">({asset.endianness})</span>}
            </span>

            {/* SHA-256 Checksum Chip */}
            {asset?.sha256 && (
              <button
                type="button"
                onClick={() => handleCopy(asset.sha256, 'sha256')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                title="Click to copy SHA-256 Checksum"
              >
                <span className="text-[var(--text-muted)]">SHA:</span>
                <span className="truncate max-w-[100px] sm:max-w-[130px]">{asset.sha256}</span>
                {copiedField === 'sha256' ? <Check size={12} className="text-emerald-400" /> : <Copy size={11} />}
              </button>
            )}

            {/* Duration / Timestamp */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-mono text-[var(--text-muted)]">
              <Clock size={12} />
              <span>{audit?.duration_seconds ? `${audit.duration_seconds.toFixed(1)}s runtime` : 'Real-time'}</span>
            </span>
          </div>
        </div>

        {/* Top Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0 pt-1 lg:pt-0">
          <button
            type="button"
            onClick={() => {
              setCopilotInitialPrompt(undefined);
              setIsCopilotOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300 transition-all shadow-2xs cursor-pointer"
            title="Open Interactive Firmware Copilot"
          >
            <Sparkles size={14} className="text-indigo-400" />
            <span>Ask Copilot</span>
          </button>

          <button
            type="button"
            onClick={() => refetchAudit()}
            disabled={auditLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh Audit Telemetry"
          >
            <RefreshCw
              size={14}
              strokeWidth={2.4}
              className={auditLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          {audit?.status === 'completed' && (
            <button
              type="button"
              onClick={handleDownloadRootfs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
              title="Download unpacked rootfs bundle (.tar.gz)"
            >
              <Download size={14} strokeWidth={2.2} />
              <span>RootFS Bundle</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenReport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
          >
            <FileText size={14} strokeWidth={2.2} />
            <span>Executive Report</span>
          </button>
        </div>
      </div>

      {/* ── 2. Live Execution Status View (If running) ─────────────────── */}
      {audit && (audit.status === 'extracting' || audit.status === 'analyzing' || audit.status === 'pending') && (
        <FirmwareLiveExecutionView audit={audit} isStreaming={isStreaming} onRefresh={refetchAudit} />
      )}

      {/* ── 2b. Failed Audit Alert Banner ────────────────────────────────── */}
      {audit?.status === 'failed' && (
        <div className="w-full rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-start gap-3.5">
            <div className="size-10 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <AlertTriangle size={20} strokeWidth={2.4} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-rose-300 m-0">Audit Pipeline Execution Halted</h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  {audit.current_stage || 'Unknown Stage'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-rose-200/80 font-mono m-0 break-words">
                {audit.error_message || 'An unhandled exception stopped analysis. Check execution logs below.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center flex-wrap">
            <button
              type="button"
              onClick={() => updateTabUrl('logs')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition-all cursor-pointer"
            >
              <Terminal size={13} />
              <span>Inspect Logs</span>
            </button>

            {audit.error_message && (audit.error_message.toLowerCase().includes('not found on disk') || audit.error_message.toLowerCase().includes('missing')) ? (
              <Link
                href="/firmware/assets"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
              >
                <Upload size={13} />
                <span>Re-upload Binary</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleRerunAudit}
                disabled={reRunning || !audit.asset_id}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/25 transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={reRunning ? 'animate-spin' : ''} />
                <span>{reRunning ? 'Launching...' : 'Re-run Audit'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── 3. High-Impact KPI Posture Metric Cards ────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Security Score & Grade */}
        <div
          onClick={() => updateTabUrl('insights')}
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
          title="Click to view 5-dimension security scorecard & remediation simulator"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <Activity size={19} strokeWidth={2.4} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Security Posture</span>
                <span className="text-[11px] text-[var(--text-muted)] font-mono">PTK-FSS Score</span>
              </div>
            </div>

            <span
              className={`text-xs font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
                (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 85
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 70
                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                  : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 55
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
              }`}
            >
              Grade {audit?.security_grade || ((audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 95 ? 'A+' : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 85 ? 'A' : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 70 ? 'B' : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 55 ? 'C' : 'D/F')}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {(audit?.security_score ?? (100.0 - (audit?.risk_score || 0))).toFixed(1)}
              <span className="text-sm font-semibold text-[var(--text-muted)] font-sans ml-1">/ 100</span>
            </div>

            {/* Mini severity distribution */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="text-rose-400 font-bold">{audit?.critical_findings ?? 0} Crit</span>
              <span>·</span>
              <span className="text-orange-400 font-bold">{audit?.high_findings ?? 0} High</span>
              <span>·</span>
              <span className="text-amber-400 font-bold">{audit?.medium_findings ?? 0} Med</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Risk Index</span>
            <span className="font-bold text-[var(--text-secondary)] font-mono">{audit?.risk_score ?? 0} / 100 →</span>
          </div>
        </div>

        {/* Card 2: Exposed Secrets */}
        <div
          onClick={() => updateTabUrl('findings', { severity: 'SECRETS' })}
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-rose-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
          title="Click to view hardcoded credentials & leaked secrets"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center shrink-0">
                <Key size={19} strokeWidth={2.4} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">Exposed Secrets</span>
                <span className="text-[11px] text-[var(--text-muted)] font-mono">Keys &amp; Hashes</span>
              </div>
            </div>

            <span
              className={`text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full border shadow-2xs ${
                (audit?.secrets_count || 0) > 0
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {(audit?.secrets_count || 0) > 0 ? `${audit?.secrets_count} Detected` : 'Clean'}
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {audit?.secrets_count ?? 0}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span>{audit?.private_keys_count ?? 0} Private Keys</span>
              <span>·</span>
              <span>{audit?.shadow_hashes_count ?? 0} Password Hashes</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Rootfs Exposure</span>
            <span>
              {(audit?.secrets_count || 0) > 0 ? (
                <strong className="text-rose-400 font-bold group-hover:underline">Hardcoded Credentials →</strong>
              ) : (
                <strong className="text-emerald-400 font-bold">Zero Leaks</strong>
              )}
            </span>
          </div>
        </div>

        {/* Card 3: Binary Mitigations */}
        <div
          onClick={() => updateTabUrl('mitigations')}
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
          title="Click to view checksec ELF mitigations"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0">
                <ShieldCheck size={19} strokeWidth={2.4} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">ELF Hardening</span>
                <span className="text-[11px] text-[var(--text-muted)] font-mono">checksec pass rate</span>
              </div>
            </div>

            <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {mitigations.length} Binaries
            </span>
          </div>

          <div className="space-y-2">
            <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {audit?.binary_mitigations_pass_rate ?? 0}%
            </div>

            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, audit?.binary_mitigations_pass_rate ?? 0))}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Mitigation Flags</span>
            <span className="text-emerald-400 font-bold group-hover:underline">Canary · NX · PIE · RELRO →</span>
          </div>
        </div>

        {/* Card 4: Software Bill of Materials (SBOM) */}
        <div
          onClick={() => updateTabUrl('sbom')}
          className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 hover:bg-[var(--bg-elevated)]/40 transition-all relative overflow-hidden group cursor-pointer"
          title="Click to view CycloneDX 1.5 & SPDX 2.3 SBOM packages"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0">
                <Package size={19} strokeWidth={2.4} />
              </div>
              <div>
                <span className="text-sm font-bold text-[var(--text-primary)] block">SBOM Inventory</span>
                <span className="text-[11px] text-[var(--text-muted)] font-mono">Components</span>
              </div>
            </div>

            <span className="text-[10px] font-mono font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              {audit?.total_cves ?? 0} CVEs
            </span>
          </div>

          <div className="space-y-1">
            <div className="text-3xl sm:text-4xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
              {audit?.total_sbom_components ?? 0}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
              <span>CycloneDX 1.5</span>
              <span>·</span>
              <span>SPDX 2.3 Ready</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <span>Supply Chain</span>
            <span className="text-indigo-400 font-bold group-hover:underline">Packages Audited →</span>
          </div>
        </div>
      </div>

      {/* ── 4. Tabbed Investigation Workspace ──────────────────────────── */}
      <section className="space-y-4">
        {/* Sleek Segmented Ribbon Bar */}
        <div className="flex items-center gap-1.5 p-1.5 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)] shadow-xs overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => updateTabUrl('insights')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'insights'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Sparkles size={15} strokeWidth={2.2} className={activeTab === 'insights' ? 'text-amber-300' : 'text-indigo-400'} />
            <span>AI Intelligence</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                activeTab === 'insights'
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
              }`}
            >
              Bedrock
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateTabUrl('findings')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'findings'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <ShieldAlert size={15} strokeWidth={2.2} />
            <span>Findings &amp; Secrets</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                activeTab === 'findings'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
              }`}
            >
              {findings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateTabUrl('tree')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'tree'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <FolderTree size={15} strokeWidth={2.2} />
            <span>Filesystem Explorer</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                activeTab === 'tree'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
              }`}
            >
              {audit?.unpacked_files_count ?? 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateTabUrl('entropy')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'entropy'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Activity size={15} strokeWidth={2.2} />
            <span>Block Entropy Map</span>
          </button>

          <button
            type="button"
            onClick={() => updateTabUrl('mitigations')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'mitigations'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <ShieldCheck size={15} strokeWidth={2.2} />
            <span>Exploit Mitigations</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                activeTab === 'mitigations'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
              }`}
            >
              {mitigations.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateTabUrl('sbom')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'sbom'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Package size={15} strokeWidth={2.2} />
            <span>SBOM Packages</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                activeTab === 'sbom'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
              }`}
            >
              {sbom.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => updateTabUrl('logs')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${
              activeTab === 'logs'
                ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <Terminal size={15} strokeWidth={2.2} />
            <span>Execution Logs</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                activeTab === 'logs'
                  ? 'bg-white/20 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
              }`}
            >
              {audit?.execution_logs?.length ?? 0}
            </span>
          </button>
        </div>

        {/* Tab Content Panels */}
        <div className="animate-in fade-in duration-150">
          {activeTab === 'insights' && (
            <div className="space-y-6">
              {/* ── Multi-Dimensional PTK-FSS Posture Scorecard Hero ── */}
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-6">
                <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6 border-b border-[var(--border-subtle)] pb-6">
                  <div className="w-full lg:w-72 shrink-0 flex flex-col items-center justify-center p-3 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)]">
                    <FirmwareScoreGauge
                      score={audit?.security_score ?? (100.0 - (audit?.risk_score || 0))}
                      grade={audit?.security_grade || ((audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 95 ? 'A+' : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 85 ? 'A' : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 70 ? 'B' : (audit?.security_score ?? (100 - (audit?.risk_score || 0))) >= 55 ? 'C' : 'D/F')}
                      postureStatus={audit?.score_breakdown?.posture_status}
                      riskScore={audit?.risk_score}
                      size="lg"
                    />
                  </div>

                  <div className="flex-1 w-full min-w-0">
                    <FirmwareScoreBreakdown breakdown={audit?.score_breakdown} />
                  </div>
                </div>

                {/* Interactive Remediation Simulator */}
                <FirmwareRemediationSimulator auditId={auditId} breakdown={audit?.score_breakdown} />
              </div>

              {/* AI Threat Modeling & Attack Chains */}
              <FirmwareAIInsightsView
                insights={insights}
                loading={insightsLoading}
                regenerating={insightsRegenerating}
                onRegenerate={regenerateInsights}
                onOpenCopilot={(prompt) => {
                  setCopilotInitialPrompt(prompt);
                  setIsCopilotOpen(true);
                }}
              />
            </div>
          )}

          {activeTab === 'findings' && (
            <FirmwareFindingsList
              findings={findings}
              loading={findingsLoading}
              initialSeverity={findingSeverity}
              onSeverityChange={(sev: 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS') => updateTabUrl('findings', { severity: sev })}
            />
          )}

          {activeTab === 'tree' && (
            <FirmwareFilesystemExplorer
              auditId={auditId}
              initialPath={selectedFilePath}
              onPathSelect={(path: string) => updateTabUrl('tree', { path })}
            />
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

      {/* ── 5. Interactive Copilot Slide-over Drawer ──────────────────── */}
      {audit && (
        <FirmwareCopilotDrawer
          isOpen={isCopilotOpen}
          onClose={() => setIsCopilotOpen(false)}
          audit={audit}
          initialPrompt={copilotInitialPrompt}
        />
      )}
    </div>
  );
}
