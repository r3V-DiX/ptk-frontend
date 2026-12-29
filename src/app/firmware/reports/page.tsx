'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Skeleton } from '@/lib/ui/Skeleton';
import {
  FileText,
  Download,
  ExternalLink,
  Search,
  Cpu,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  Calendar,
  Layers,
  Sparkles,
  RefreshCw,
  Archive,
  FolderArchive,
} from 'lucide-react';
import Link from 'next/link';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import {
  FirmwareEmptyState,
  FirmwareUploadModal,
  FirmwareReportStats,
  FirmwareReportModal,
} from '@/features/firmware/components';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { FirmwareAudit, FirmwareAsset } from '@/features/firmware/types';

export default function ReportsPage() {
  const toast = useToast();
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [assets, setAssets] = useState<FirmwareAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedGrade, setSelectedGrade] = useState<string>('ALL');
  const [selectedArch, setSelectedArch] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'score' | 'findings'>('date');
  const [previewAuditId, setPreviewAuditId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<FirmwareAsset | null>(null);
  const [downloading, setDownloading] = useState<Record<string, boolean>>({});
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const loadData = () => {
    setLoading(true);
    setLoadError(null);
    Promise.all([
      firmwareService.listAudits({ status: 'completed' }),
      firmwareService.listAssets().catch(() => []),
    ])
      .then(([auditsRes, assetsRes]) => {
        setAudits(auditsRes);
        setAssets(assetsRes);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setAudits([]);
        setAssets([]);
        setLoading(false);
        setLoadError(extractApiError(err, 'Failed to load completed firmware reports. Please try again.'));
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const assetMap = useMemo(() => {
    const map = new Map<string, FirmwareAsset>();
    assets.forEach((a) => map.set(a.id, a));
    return map;
  }, [assets]);

  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownload = async (auditId: string, format: 'html' | 'cyclonedx' | 'spdx') => {
    const key = `${auditId}-${format}`;
    try {
      setDownloading((prev) => ({ ...prev, [key]: true }));
      await firmwareService.downloadReport(auditId, format);
      toast?.success('Report Download Started', `Downloading ${format.toUpperCase()} report deliverable.`);
    } catch (err: unknown) {
      logger.error('Failed to download firmware report deliverable', { auditId, format, err });
      const msg = extractApiError(err, 'Failed to download report deliverable');
      toast?.error('Download Failed', msg);
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleDownloadBundle = async (auditId: string) => {
    const key = `${auditId}-bundle`;
    try {
      setDownloading((prev) => ({ ...prev, [key]: true }));
      await firmwareService.downloadReportBundle(auditId);
      toast?.success('Bundle Download Started', 'Downloading all report formats as ZIP bundle.');
    } catch (err: unknown) {
      logger.error('Failed to download firmware report bundle', { auditId, err });
      const msg = extractApiError(err, 'Failed to download report bundle');
      toast?.error('Download Failed', msg);
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleDownloadAllBundles = async () => {
    if (audits.length === 0 || downloadingAll) return;
    setDownloadingAll(true);
    try {
      for (const audit of audits) {
        await firmwareService.downloadReportBundle(audit.id);
        // Small pause between multiple browser downloads
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      toast?.success('All Bundles Downloaded', `Successfully downloaded bundles for ${audits.length} audits.`);
    } catch (err: unknown) {
      logger.error('Failed to complete download of all firmware report bundles', { count: audits.length, err });
      const msg = extractApiError(err, 'Failed to complete download of all report bundles');
      toast?.error('Bulk Download Failed', msg);
    } finally {
      setDownloadingAll(false);
    }
  };

  const availableArchs = useMemo(() => {
    const s = new Set<string>();
    assets.forEach((a) => {
      if (a.architecture && a.architecture !== 'Unknown') s.add(a.architecture);
    });
    return Array.from(s);
  }, [assets]);

  const filteredAudits = useMemo(() => {
    const q = search.toLowerCase().trim();

    const filtered = audits.filter((audit) => {
      const asset = audit.asset || assetMap.get(audit.asset_id);
      const auditId = audit.id.toLowerCase();
      const vendor = (asset?.vendor || '').toLowerCase();
      const model = (asset?.device_model || '').toLowerCase();
      const version = (asset?.version || '').toLowerCase();
      const filename = (asset?.filename || asset?.original_filename || '').toLowerCase();
      const arch = (asset?.architecture || '').toLowerCase();

      const matchesQuery =
        !q ||
        auditId.includes(q) ||
        vendor.includes(q) ||
        model.includes(q) ||
        version.includes(q) ||
        filename.includes(q) ||
        arch.includes(q);

      if (!matchesQuery) return false;

      // Grade filter
      if (selectedGrade !== 'ALL') {
        const secScore = audit.security_score ?? Math.max(0, 100 - (audit.risk_score || 0));
        const secGrade =
          audit.security_grade ||
          (secScore >= 95 ? 'A+' : secScore >= 85 ? 'A' : secScore >= 70 ? 'B' : secScore >= 55 ? 'C' : secScore >= 40 ? 'D' : 'F');
        if (selectedGrade === 'A' && !(secGrade === 'A+' || secGrade === 'A')) return false;
        if (selectedGrade !== 'A' && secGrade !== selectedGrade) return false;
      }

      // Architecture filter
      if (selectedArch !== 'ALL') {
        if ((asset?.architecture || '') !== selectedArch) return false;
      }

      return true;
    });

    // Sorting
    filtered.sort((a, b) => {
      if (sortBy === 'score') {
        const scoreA = a.security_score ?? Math.max(0, 100 - (a.risk_score || 0));
        const scoreB = b.security_score ?? Math.max(0, 100 - (b.risk_score || 0));
        return scoreB - scoreA;
      }
      if (sortBy === 'findings') {
        return (b.total_findings || 0) - (a.total_findings || 0);
      }
      const dateA = a.completed_at ? new Date(a.completed_at).getTime() : 0;
      const dateB = b.completed_at ? new Date(b.completed_at).getTime() : 0;
      return dateB - dateA;
    });

    return filtered;
  }, [audits, assetMap, search, selectedGrade, selectedArch, sortBy]);

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '—';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* ── 1. Top Header Hero Card ─────────────────────────────────────── */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <FileText size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                Reports &amp; Regulatory Exports
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0">
                Download executive audit summaries, CycloneDX 1.5 SBOMs, and SPDX 2.3 packages
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {audits.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAllBundles}
              disabled={downloadingAll || loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-600/20 transition-all cursor-pointer disabled:opacity-50"
              title="Download full deliverable ZIP packages (HTML + CycloneDX + SPDX + Compliance) for all completed audits"
            >
              <FolderArchive size={14} className={downloadingAll ? 'animate-bounce' : ''} />
              <span>{downloadingAll ? 'Downloading Bundles...' : 'Download All Bundles (ZIP)'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin text-indigo-400' : 'text-[var(--text-muted)]'} />
            <span>Refresh Audits</span>
          </button>
        </div>
      </div>

      {/* ── 2. Analytics KPI Stats Row ─────────────────────────────────── */}
      <FirmwareReportStats audits={audits} loading={loading} />

      {/* ── 3. Filter & Search Toolbar ──────────────────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[260px] max-w-md">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search by vendor, model, firmware filename, or audit ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors font-mono"
          />
        </div>

        {/* Grade, Architecture & Sorting controls */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Grade Filter */}
          <div className="flex items-center gap-1 bg-[var(--bg-elevated)] p-1 rounded-xl border border-[var(--border-default)] text-xs font-mono">
            {['ALL', 'A', 'B', 'C', 'D', 'F'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  selectedGrade === g
                    ? 'bg-indigo-500 text-white shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {g === 'A' ? 'A / A+' : g}
              </button>
            ))}
          </div>

          {/* Architecture Filter */}
          {availableArchs.length > 0 && (
            <select
              value={selectedArch}
              onChange={(e) => setSelectedArch(e.target.value)}
              className="px-3 py-1.5 text-xs font-mono rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="ALL">All Architectures</option>
              {availableArchs.map((arch) => (
                <option key={arch} value={arch}>
                  {arch}
                </option>
              ))}
            </select>
          )}

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-3 py-1.5 text-xs font-mono rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="date">Sort: Newest First</option>
            <option value="score">Sort: Highest Posture</option>
            <option value="findings">Sort: Most Findings</option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-mono">
          <span>
            Showing <strong className="text-[var(--text-primary)]">{filteredAudits.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{audits.length}</strong> completed reports
          </span>
        </div>
      </div>

      {/* ── 3. Reports Table Card, Error State, or Empty State ───────────────────────── */}
      {loadError ? (
        <ErrorRetryBanner
          error={loadError}
          title="Failed to load completed firmware reports"
          onRetry={loadData}
          retryLabel="Retry Loading Reports"
        />
      ) : !loading && audits.length === 0 ? (
        <FirmwareEmptyState
          icon={FileText}
          title="No Completed Reports Found"
          description="Upload firmware binaries and run security audits to generate compliance deliverables, CycloneDX 1.5 SBOMs, and SPDX 2.3 packages."
          actionLabel="Upload Firmware Image"
          onUploadClick={() => setUploadOpen(true)}
        />
      ) : (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[840px]">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)]/50 text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase tracking-wider">
                  <th className="py-3.5 px-5">Target Device &amp; Binary</th>
                  <th className="py-3.5 px-5">Completed Date</th>
                  <th className="py-3.5 px-5">Security Posture</th>
                  <th className="py-3.5 px-5">Findings &amp; Secrets</th>
                  <th className="py-3.5 px-5 text-right">Download Deliverables</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-sans">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} aria-hidden="true">
                      <td className="py-4 px-5"><Skeleton width={160} height={14} /></td>
                      <td className="py-4 px-5"><Skeleton width={96} height={14} /></td>
                      <td className="py-4 px-5"><Skeleton width={56} height={22} radius={999} /></td>
                      <td className="py-4 px-5"><Skeleton width={80} height={14} /></td>
                      <td className="py-4 px-5"><div className="flex justify-end gap-2"><Skeleton width={72} height={28} radius={8} /><Skeleton width={72} height={28} radius={8} /></div></td>
                    </tr>
                  ))
                ) : filteredAudits.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-[var(--text-muted)]">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <FileText size={32} className="text-[var(--text-muted)]/50 mb-1" />
                        <p className="font-bold text-sm text-[var(--text-primary)] m-0">No Matching Reports Found</p>
                        <p className="text-xs text-[var(--text-muted)] m-0">
                          Try adjusting your search criteria.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredAudits.map((a) => {
                    const asset = a.asset || assetMap.get(a.asset_id);
                    const hasVendorModel = asset && (asset.vendor !== 'Generic' || asset.device_model !== 'Embedded Device');
                    const deviceTitle = hasVendorModel
                      ? `${asset.vendor} ${asset.device_model} (v${asset.version || '1.0'})`
                      : asset?.filename || asset?.original_filename || a.id;

                    const secScore = a.security_score ?? Math.max(0, 100.0 - (a.risk_score || 0));
                    const secGrade = a.security_grade || (secScore >= 95 ? 'A+' : secScore >= 85 ? 'A' : secScore >= 70 ? 'B' : secScore >= 55 ? 'C' : secScore >= 40 ? 'D' : 'F');

                    const isHtmlDownloading = downloading[`${a.id}-html`];
                    const isCycloneDownloading = downloading[`${a.id}-cyclonedx`];
                    const isSpdxDownloading = downloading[`${a.id}-spdx`];
                    const isBundleDownloading = downloading[`${a.id}-bundle`];

                    return (
                      <tr key={a.id} className="hover:bg-[var(--bg-elevated)]/40 transition-colors">
                        {/* Device Identity Column */}
                        <td className="py-4 px-5">
                          <div className="flex items-start gap-3">
                            <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500/15 to-violet-500/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                              <Cpu size={18} strokeWidth={2.2} />
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Link
                                  href={`/firmware/audits/${a.id}`}
                                  className="font-bold text-xs sm:text-[13px] text-[var(--text-primary)] hover:text-indigo-400 transition-colors truncate max-w-sm"
                                >
                                  {deviceTitle}
                                </Link>

                                {asset?.architecture && asset.architecture !== 'Unknown' && (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                    {asset.architecture}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] font-mono flex-wrap">
                                <span className="truncate max-w-xs">{asset?.original_filename || asset?.filename || 'firmware.bin'}</span>
                                {asset?.file_size && (
                                  <>
                                    <span>•</span>
                                    <span>{formatFileSize(asset.file_size)}</span>
                                  </>
                                )}
                                <span>•</span>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyId(a.id, e)}
                                  title="Click to copy audit ID"
                                  className="text-indigo-400 hover:text-indigo-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span>ID: {a.id.slice(0, 10)}...</span>
                                  {copiedId === a.id ? <Check size={11} className="text-emerald-400" /> : <Copy size={10} />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Completed Date */}
                        <td className="py-4 px-5 text-[var(--text-secondary)] font-mono text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <Calendar size={13} className="text-[var(--text-muted)] shrink-0" />
                            <span>
                              {a.completed_at
                                ? new Date(a.completed_at).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                  })
                                : '—'}
                            </span>
                          </div>
                        </td>

                        {/* Security Posture */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`size-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 border ${
                                secGrade === 'A+' || secGrade === 'A'
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : secGrade === 'B'
                                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                                  : secGrade === 'C'
                                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                              }`}
                            >
                              {secGrade}
                            </span>
                            <div>
                              <span className="font-bold text-xs text-[var(--text-primary)] font-mono block">
                                {secScore.toFixed(1)} <span className="text-[10px] text-[var(--text-muted)]">/ 100</span>
                              </span>
                              <span className="text-[10px] font-mono text-[var(--text-muted)]">
                                Risk: {a.risk_score}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Findings & Secrets */}
                        <td className="py-4 px-5 text-[var(--text-secondary)] font-mono text-xs">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[var(--text-primary)]">{a.total_findings}</span>
                              <span className="text-[var(--text-muted)]">CWE findings</span>
                            </div>
                            {a.secrets_count > 0 && (
                              <div className="flex items-center gap-1.5 text-rose-400 font-bold text-[11px]">
                                <ShieldAlert size={12} />
                                <span>{a.secrets_count} exposed credentials</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Available Exports & In-App Preview */}
                        <td className="py-4 px-5 text-right">
                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            {/* In-App Interactive Report Preview */}
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewAuditId(a.id);
                                setPreviewAsset(asset || null);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-white bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 rounded-xl transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
                              title="Open interactive in-app executive scorecard & compliance review"
                            >
                              <FileText size={13} />
                              <span>Preview Report</span>
                            </button>

                            {/* Full Deliverable ZIP Bundle */}
                            <button
                              type="button"
                              onClick={() => handleDownloadBundle(a.id)}
                              disabled={isBundleDownloading}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold text-purple-400 hover:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                              title="Download complete ZIP package containing HTML report, CycloneDX 1.5, SPDX 2.3 & compliance matrices"
                            >
                              <Archive size={13} className={isBundleDownloading ? 'animate-spin' : ''} />
                              <span>Bundle (ZIP)</span>
                            </button>

                            {/* HTML Summary */}
                            <button
                              type="button"
                              onClick={() => handleDownload(a.id, 'html')}
                              disabled={isHtmlDownloading}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-bold text-indigo-400 hover:text-indigo-300 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                              title="Open standalone HTML report"
                            >
                              <ExternalLink size={13} className={isHtmlDownloading ? 'animate-spin' : ''} />
                              <span>HTML</span>
                            </button>

                            {/* CycloneDX 1.5 */}
                            <button
                              type="button"
                              onClick={() => handleDownload(a.id, 'cyclonedx')}
                              disabled={isCycloneDownloading}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-400 hover:text-emerald-300 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                              title="Download CycloneDX 1.5 JSON SBOM"
                            >
                              <Download size={13} className={isCycloneDownloading ? 'animate-spin' : ''} />
                              <span>CycloneDX</span>
                            </button>

                            {/* SPDX 2.3 */}
                            <button
                              type="button"
                              onClick={() => handleDownload(a.id, 'spdx')}
                              disabled={isSpdxDownloading}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-bold text-blue-400 hover:text-blue-300 bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] rounded-xl transition-all shadow-2xs cursor-pointer disabled:opacity-50"
                              title="Download SPDX 2.3 JSON SBOM package"
                            >
                              <Download size={13} className={isSpdxDownloading ? 'animate-spin' : ''} />
                              <span>SPDX</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Interactive Report Preview Modal */}
      <FirmwareReportModal
        auditId={previewAuditId}
        open={Boolean(previewAuditId)}
        onClose={() => {
          setPreviewAuditId(null);
          setPreviewAsset(null);
        }}
        asset={previewAsset}
      />

      {/* Upload Modal */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}
