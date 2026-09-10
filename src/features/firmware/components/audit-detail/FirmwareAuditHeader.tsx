'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Cpu,
  FileCode,
  Copy,
  Check,
  Clock,
  Sparkles,
  RefreshCw,
  Download,
  FileText,
  AlertTriangle,
  Terminal,
  Upload,
  ShieldAlert,
} from 'lucide-react';
import type { FirmwareAudit, FirmwareAsset } from '../../types';

interface FirmwareAuditHeaderProps {
  audit: FirmwareAudit | null;
  asset: FirmwareAsset | null;
  auditId: string;
  auditLoading: boolean;
  onRefresh: () => void;
  onOpenCopilot: () => void;
  onDownloadRootfs: () => void;
  onOpenReport: () => void;
  onRerunAudit: () => void;
  onInspectLogs: () => void;
  reRunning: boolean;
}

export function FirmwareAuditHeader({
  audit,
  asset,
  auditId,
  auditLoading,
  onRefresh,
  onOpenCopilot,
  onDownloadRootfs,
  onOpenReport,
  onRerunAudit,
  onInspectLogs,
  reRunning,
}: FirmwareAuditHeaderProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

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

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    const mb = bytes / (1024 * 1024);
    if (mb < 1) return `${(bytes / 1024).toFixed(1)} KB`;
    if (mb > 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${mb.toFixed(1)} MB`;
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-2xs">
            <span className="size-1.5 rounded-full bg-emerald-400 shadow-xs shadow-emerald-400/80 animate-pulse" />
            Audit Complete
          </span>
        );
      case 'extracting':
      case 'analyzing':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs">
            <span className="size-1.5 rounded-full bg-indigo-400 shadow-xs shadow-indigo-400/80 animate-pulse" />
            <span className="capitalize">{audit?.current_stage || status}...</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-2xs">
            <span className="size-1.5 rounded-full bg-rose-400 shadow-xs shadow-rose-400/80" />
            Audit Failed
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-3 w-full">
      {/* ── 1. Top Compact Header Card ─────────────────────────────────── */}
      <div className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-4 py-3 sm:px-5 sm:py-3.5 shadow-xs relative overflow-hidden flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-1.5 min-w-0 relative z-10">
          {/* Back & Breadcrumb Line */}
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
            <Link
              href="/firmware/audits"
              className="inline-flex items-center gap-1 hover:text-indigo-400 transition-colors"
            >
              <ArrowLeft size={12} />
              <span>Audits</span>
            </Link>
            <span>/</span>
            <span className="text-[var(--text-secondary)] font-medium truncate max-w-xs sm:max-w-md">
              {deviceTitle}
            </span>
          </div>

          {/* Main Identity Row */}
          <div className="flex items-center gap-3">
            <div className="size-9 sm:size-10 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 text-white shadow-sm shadow-indigo-500/25 flex items-center justify-center shrink-0 border border-white/10">
              <Cpu size={18} strokeWidth={2.2} />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0 truncate">
                  {deviceTitle}
                </h1>
                {getStatusBadge(audit?.status)}
              </div>

              {/* Compact Unified Metadata Strip */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)] font-medium">
                  <FileCode size={12} className="text-indigo-400 shrink-0" />
                  <span className="truncate max-w-[160px] sm:max-w-[200px]">{targetFilename}</span>
                  <span className="text-[var(--text-muted)] font-normal">· {formatFileSize(asset?.file_size)}</span>
                </span>

                <span className="text-[var(--border-default)]">·</span>

                <button
                  type="button"
                  onClick={() => handleCopy(auditId, 'audit_id')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                  title="Click to copy Audit ID"
                >
                  <span className="text-[var(--text-muted)]">ID:</span>
                  <span className="text-indigo-400 font-semibold">{auditId.slice(0, 14)}...</span>
                  {copiedField === 'audit_id' ? <Check size={11} className="text-emerald-400" /> : <Copy size={10} />}
                </button>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] shadow-2xs">
                  <Cpu size={11} className="text-[var(--text-muted)]" />
                  <span>{asset?.architecture || 'Auto-Detect Arch'}</span>
                  {asset?.endianness && <span className="text-[var(--text-muted)]">({asset.endianness})</span>}
                </span>

                {asset?.sha256 && (
                  <button
                    type="button"
                    onClick={() => handleCopy(asset.sha256, 'sha256')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                    title="Click to copy SHA-256 Checksum"
                  >
                    <span className="text-[var(--text-muted)]">SHA:</span>
                    <span className="truncate max-w-[80px] sm:max-w-[100px]">{asset.sha256.slice(0, 12)}...</span>
                    {copiedField === 'sha256' ? <Check size={11} className="text-emerald-400" /> : <Copy size={10} />}
                  </button>
                )}

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-muted)] shadow-2xs">
                  <Clock size={11} />
                  <span>{audit?.duration_seconds ? `${audit.duration_seconds.toFixed(1)}s runtime` : 'Real-time'}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center relative z-10">
          <button
            type="button"
            onClick={onOpenCopilot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 hover:text-indigo-300 transition-all shadow-2xs cursor-pointer"
            title="Open Interactive Firmware Copilot"
          >
            <Sparkles size={13} className="text-indigo-400" />
            <span>Ask Copilot</span>
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={auditLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] transition-all text-[var(--text-primary)] shadow-2xs cursor-pointer disabled:opacity-50"
            title="Refresh Audit Telemetry"
          >
            <RefreshCw
              size={13}
              strokeWidth={2.2}
              className={auditLoading ? 'animate-spin text-indigo-500' : 'text-[var(--text-muted)]'}
            />
            <span>Refresh</span>
          </button>

          {audit?.status === 'completed' && (
            <button
              type="button"
              onClick={onDownloadRootfs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all shadow-2xs cursor-pointer"
              title="Download unpacked rootfs bundle (.tar.gz)"
            >
              <Download size={13} strokeWidth={2} />
              <span>RootFS Bundle</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono font-medium rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-sm shadow-indigo-500/20 transition-all cursor-pointer"
          >
            <FileText size={13} strokeWidth={2} />
            <span>Executive Report</span>
          </button>
        </div>
      </div>

      {/* ── Failed Audit Alert Banner ────────────────────────────────── */}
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
              onClick={onInspectLogs}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition-all cursor-pointer"
            >
              <Terminal size={13} />
              <span>Inspect Logs</span>
            </button>

            {audit.error_message &&
            (audit.error_message.toLowerCase().includes('not found on disk') ||
              audit.error_message.toLowerCase().includes('missing')) ? (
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
                onClick={onRerunAudit}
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
    </div>
  );
}

