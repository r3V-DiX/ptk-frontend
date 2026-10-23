'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FirmwareHeader,
  FirmwareAssetTable,
  FirmwareUploadModal,
  FirmwareConfirmModal,
} from '@/features/firmware/components';
import { useFirmwareAssets } from '@/features/firmware/hooks/useFirmware';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { FirmwareAsset } from '@/features/firmware/types';

export default function FirmwareAssetsPage() {
  const router = useRouter();
  const toast = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<FirmwareAsset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { assets, loading, error: assetsError, refetch } = useFirmwareAssets();

  const handleRunAudit = async (assetId: string) => {
    try {
      const audit = await firmwareService.launchAudit(assetId, 'deep');
      if (audit?.id) {
        router.push(`/firmware/audits/${audit.id}`);
      } else {
        refetch();
      }
    } catch (err) {
      toast?.error('Audit Launch Failed', extractApiError(err, 'Failed to launch firmware audit'));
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
      toast?.success('Firmware image deleted successfully');
      setAssetToDelete(null);
      refetch();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to delete firmware image');
      setDeleteError(msg);
      toast?.error('Delete Failed', msg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full pb-20">
      <FirmwareHeader
        onUploadClick={() => setUploadOpen(true)}
        onRefresh={refetch}
        loading={loading}
        assets={assets}
        error={assetsError}
      />

      {assetsError ? (
        <ErrorRetryBanner
          error={assetsError}
          title="Failed to load firmware assets"
          onRetry={refetch}
          retryLabel="Retry Loading Assets"
        />
      ) : (
        <FirmwareAssetTable
          assets={assets}
          loading={loading}
          onRunAudit={handleRunAudit}
          onDelete={handlePromptDelete}
        />
      )}

      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={refetch}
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

