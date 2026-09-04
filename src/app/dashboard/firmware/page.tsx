'use client';

import React, { useState } from 'react';
import {
  FirmwareHeader,
  FirmwareKpiCards,
  FirmwareAssetTable,
  FirmwareUploadModal,
} from '@/features/firmware/components';
import { useFirmwareStats, useFirmwareAssets } from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';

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

      {/* KPI Cards */}
      <FirmwareKpiCards stats={stats} loading={statsLoading} />

      {/* Asset Inventory Table */}
      <FirmwareAssetTable
        assets={assets}
        loading={assetsLoading}
        onRunAudit={handleRunAudit}
        onDelete={handleDeleteAsset}
      />

      {/* Upload Modal */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={handleRefresh}
      />
    </div>
  );
}
