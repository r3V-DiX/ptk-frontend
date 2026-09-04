'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FirmwareHeader,
  FirmwareKpiCards,
  FirmwareAssetTable,
  FirmwareUploadModal,
} from '@/features/firmware/components';
import { useFirmwareStats, useFirmwareAssets } from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { ShieldCheck, Cpu, ArrowRight, Activity, Package } from 'lucide-react';

export default function FirmwareDashboardPage() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const { stats, loading: statsLoading, refetch: refetchStats } = useFirmwareStats();
  const { assets, loading: assetsLoading, refetch: refetchAssets } = useFirmwareAssets();

  const handleRefresh = () => {
    refetchStats();
    refetchAssets();
  };

  const handleRunAudit = async (assetId: string) => {
    try {
      await firmwareService.launchAudit(assetId, 'deep');
      handleRefresh();
    } catch {
      // Ignored
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm('Are you sure you want to delete this firmware binary and its audit records?')) return;
    try {
      await firmwareService.deleteAsset(assetId);
      handleRefresh();
    } catch {
      // Ignored
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <FirmwareHeader
        onUploadClick={() => setUploadOpen(true)}
        onRefresh={handleRefresh}
        loading={statsLoading || assetsLoading}
      />

      {/* KPI Overview Cards */}
      <FirmwareKpiCards stats={stats} loading={statsLoading} />

      {/* Quick Access Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/firmware/mitigations"
          className="p-5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all flex items-start gap-3.5 group"
        >
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:scale-105 transition-transform">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Binary Mitigations</h3>
              <ArrowRight size={16} className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Inspect Stack Canary, NX/DEP, PIE, and RELRO compiler flags across all embedded ELF binaries.
            </p>
          </div>
        </Link>

        <Link
          href="/firmware/sbom"
          className="p-5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all flex items-start gap-3.5 group"
        >
          <div className="p-2.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20 group-hover:scale-105 transition-transform">
            <Package size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Software Supply Chain</h3>
              <ArrowRight size={16} className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Automated Software Bill of Materials (SBOM) with CycloneDX & SPDX exports and NVD CVE matching.
            </p>
          </div>
        </Link>

        <Link
          href="/firmware/compliance"
          className="p-5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all flex items-start gap-3.5 group"
        >
          <div className="p-2.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:scale-105 transition-transform">
            <Activity size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Regulatory Compliance</h3>
              <ArrowRight size={16} className="text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Evaluate readiness for EU Cyber Resilience Act (CRA), NIST IR 8259A, and ETSI EN 303 645.
            </p>
          </div>
        </Link>
      </div>

      {/* Firmware Inventory Table */}
      <FirmwareAssetTable
        assets={assets}
        loading={assetsLoading}
        onRunAudit={handleRunAudit}
        onDelete={handleDeleteAsset}
      />

      {/* Upload Modal Drawer */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={handleRefresh}
      />
    </div>
  );
}
