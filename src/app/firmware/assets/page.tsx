'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FirmwareHeader,
  FirmwareAssetTable,
  FirmwareUploadModal,
} from '@/features/firmware/components';
import { useFirmwareAssets } from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';

export default function FirmwareAssetsPage() {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const { assets, loading, refetch } = useFirmwareAssets();

  const handleRunAudit = async (assetId: string) => {
    try {
      const audit = await firmwareService.launchAudit(assetId, 'deep');
      if (audit?.id) {
        router.push(`/firmware/audits/${audit.id}`);
      } else {
        refetch();
      }
    } catch {
      // Ignored
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!confirm('Are you sure you want to delete this firmware binary and its audit records?')) return;
    try {
      await firmwareService.deleteAsset(assetId);
      refetch();
    } catch {
      // Ignored
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      <FirmwareHeader
        onUploadClick={() => setUploadOpen(true)}
        onRefresh={refetch}
        loading={loading}
      />

      <FirmwareAssetTable
        assets={assets}
        loading={loading}
        onRunAudit={handleRunAudit}
        onDelete={handleDeleteAsset}
      />

      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={refetch}
      />
    </div>
  );
}
