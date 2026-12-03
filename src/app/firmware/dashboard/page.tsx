'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/lib/ui/Skeleton';
import { useRouter } from 'next/navigation';
import {
  FirmwareHeader,
  FirmwareKpiCards,
  FirmwareAssetTable,
  FirmwareUploadModal,
  FirmwareConfirmModal,
} from '@/features/firmware/components';
import { useFirmwareStats, useFirmwareAssets } from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAsset } from '@/features/firmware/types';
import { useToast } from '@/contexts/toast-context';
import { logger } from '@/lib/utils/logger';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import {
  ShieldCheck,
  Cpu,
  ArrowRight,
  Activity,
  Package,
  Key,
  ShieldAlert,
  Check,
  Radio,
} from 'lucide-react';

export default function FirmwareDashboardPage() {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<FirmwareAsset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { stats, loading: statsLoading, error: statsError, refetch: refetchStats } = useFirmwareStats();
  const { assets, loading: assetsLoading, error: assetsError, refetch: refetchAssets } = useFirmwareAssets();

  const toast = useToast();

  const handleRefresh = () => {
    refetchStats();
    refetchAssets();
  };

  const handleRunAudit = async (assetId: string) => {
    try {
      const audit = await firmwareService.launchAudit(assetId, 'deep');
      if (audit?.id) {
        router.push(`/firmware/audits/${audit.id}`);
      } else {
        handleRefresh();
      }
    } catch (err: unknown) {
      const errMsg = extractApiError(err, 'Failed to launch firmware audit');
      toast?.error('Audit Launch Failed', errMsg);
      logger.error('Failed to launch firmware audit', { assetId, err });
    }
  };

  const handlePromptDelete = (assetId: string) => {
    const target = assets.find((a) => a.id === assetId) || { id: assetId, filename: 'firmware.bin' } as FirmwareAsset;
    setAssetToDelete(target);
    setDeleteError(null);
  };

  const handleConfirmDelete = async () => {
    if (!assetToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await firmwareService.deleteAsset(assetToDelete.id);
      toast?.success('Asset Deleted', `Successfully deleted ${assetToDelete.filename}`);
      setAssetToDelete(null);
      handleRefresh();
    } catch (err: unknown) {
      const errMsg = extractApiError(err, 'Failed to delete firmware asset');
      setDeleteError(errMsg);
      toast?.error('Delete Failed', errMsg);
      logger.error('Failed to delete firmware asset', { assetId: assetToDelete.id, err });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      {/* ── 1. Top Health Summary & Action Header ───────────────────────── */}
      <FirmwareHeader
        onUploadClick={() => setUploadOpen(true)}
        onRefresh={handleRefresh}
        loading={statsLoading || assetsLoading}
        assets={assets}
        error={statsError || assetsError}
      />

      {/* ── 2. Operational Readiness Banner ────────────────────────────── */}
      <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Check size={18} strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              Static Firmware Analysis Pipeline Ready
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 font-mono">
              Binwalk extraction, entropy profiler, checksec mitigation auditor, and CVE correlator active.
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Radio size={12} className="text-indigo-400 animate-pulse" />
          Autonomous Engine
        </span>
      </div>

      {/* ── 3. Posture & Telemetry Cards (Admin Health Style) ─────────── */}
      {statsError ? (
        <ErrorRetryBanner
          error={statsError}
          title="Failed to load fleet posture metrics"
          onRetry={refetchStats}
          retryLabel="Retry Loading Metrics"
        />
      ) : (
        <FirmwareKpiCards stats={stats} loading={statsLoading} />
      )}

      {/* ── 3b. Fleet Grade Distribution Strip ─────────────────────────── */}
      {statsLoading && !stats ? (
        <div aria-hidden="true" className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Skeleton width={240} height={16} />
          <div className="flex flex-wrap items-center gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} width={54} height={28} radius={8} />
            ))}
          </div>
        </div>
      ) : stats && (
        <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
            <span>Fleet Posture Grade Distribution (PTK-FSS)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            {['A+', 'A', 'B', 'C', 'D', 'F'].map((grade) => {
              const count = stats.grade_distribution?.[grade] || 0;
              const color = grade.startsWith('A')
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : grade === 'B'
                ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                : grade === 'C'
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
              return (
                <span key={grade} className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${color}`}>
                  <span className="font-bold">{grade}:</span>
                  <span className="font-semibold">{count}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 4. Deep Static Analysis & Core Security Engines ───────────── */}
      <section aria-labelledby="core-engines-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2
            id="core-engines-title"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
          >
            <span className="size-2 rounded-full bg-blue-500" />
            Deep Static Analysis &amp; Supply Chain Probes
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
            Analysis Modules
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Mitigations Explorer */}
          <Link
            href="/firmware/mitigations"
            className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ShieldCheck size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Binary Mitigations</span>
                  <span className="text-[11px] text-[var(--text-muted)]">checksec auditing</span>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-1 transition-all"
              />
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
              Audit Stack Canaries, NX/DEP, Position Independent Executables (PIE), and RELRO protection flags across all compiled ELF binaries.
            </p>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>CWE-120 Protection</span>
              <span className="text-emerald-500 font-bold">● Active Audit</span>
            </div>
          </Link>

          {/* Software Supply Chain & SBOM */}
          <Link
            href="/firmware/sbom"
            className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Package size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Software Supply Chain</span>
                  <span className="text-[11px] text-[var(--text-muted)]">SBOM &amp; CVE matching</span>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-1 transition-all"
              />
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
              Automated package manifest parser supporting opkg, dpkg, and apk with real-time NVD vulnerability correlation and CycloneDX exports.
            </p>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>CycloneDX 1.5</span>
              <span className="text-indigo-400 font-bold">● Multi-Format</span>
            </div>
          </Link>

          {/* Regulatory Compliance */}
          <Link
            href="/firmware/compliance"
            className="p-5 sm:p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-500/40 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Activity size={18} strokeWidth={2.2} />
                </div>
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] block">Regulatory Compliance</span>
                  <span className="text-[11px] text-[var(--text-muted)]">EU CRA &amp; NIST IR</span>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-1 transition-all"
              />
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
              Evaluate device readiness for EU Cyber Resilience Act (CRA), NIST IR 8259A, and ETSI EN 303 645 baseline IoT security standards.
            </p>

            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-3 border-t border-[var(--border-subtle)]">
              <span>Standards Matrix</span>
              <span className="text-cyan-400 font-bold">● Automated</span>
            </div>
          </Link>
        </div>
      </section>

      {/* ── 5. Firmware Inventory Fleet Table ─────────────────────────── */}
      <section aria-labelledby="fleet-table-title" className="space-y-4">
        <div className="flex items-center justify-between px-0.5">
          <h2
            id="fleet-table-title"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
          >
            <span className="size-2 rounded-full bg-violet-500" />
            Firmware Image Inventory &amp; Extraction Vault
          </h2>
          <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
            Binary Store
          </span>
        </div>

        {assetsError ? (
          <ErrorRetryBanner
            error={assetsError}
            title="Failed to load firmware inventory"
            onRetry={handleRefresh}
            retryLabel="Retry Loading Firmware Images"
          />
        ) : (
          <FirmwareAssetTable
            assets={assets}
            loading={assetsLoading}
            onRunAudit={handleRunAudit}
            onDelete={handlePromptDelete}
          />
        )}
      </section>

      {/* ── 6. Upload Drawer Modal ─────────────────────────────────────── */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={handleRefresh}
      />

      <FirmwareConfirmModal
        open={!!assetToDelete}
        onClose={() => { setAssetToDelete(null); setDeleteError(null); }}
        onConfirm={handleConfirmDelete}
        isPending={isDeleting}
        error={deleteError}
        title="Delete Firmware Binary & Audits"
        description="Permanently delete this firmware image from the secure vault. All associated rootfs workspaces, checksec mitigations, CVE SBOM records, and compliance evaluation findings will also be purged."
        itemName={assetToDelete?.original_filename || assetToDelete?.filename}
        itemSubtitle={`Asset ID: ${assetToDelete?.id}`}
        architecture={assetToDelete?.architecture}
        confirmLabel="Delete Asset"
      />
    </div>
  );
}
