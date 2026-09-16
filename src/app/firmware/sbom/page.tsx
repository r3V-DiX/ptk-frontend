'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Package, Info, AlertTriangle } from 'lucide-react';
import {
  FirmwareSbomTable,
  AuditSelector,
  FirmwareEmptyState,
  FirmwareUploadModal,
} from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { FirmwareAudit, FirmwareAsset, FirmwareSBOMPackage } from '@/features/firmware/types';

export default function SbomPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [assets, setAssets] = useState<FirmwareAsset[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [packages, setPackages] = useState<FirmwareSBOMPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sbomError, setSbomError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const loadData = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    Promise.all([
      firmwareService.listAudits({ status: 'completed' }),
      firmwareService.listAssets().catch(() => []),
    ])
      .then(([auditsRes, assetsRes]) => {
        setAudits(auditsRes);
        setAssets(assetsRes);
        if (auditsRes.length > 0) {
          setSelectedAuditId((prev) => (prev && auditsRes.some((a) => a.id === prev) ? prev : auditsRes[0].id));
        } else {
          setSelectedAuditId('');
        }
      })
      .catch((err) => {
        setAudits([]);
        setAssets([]);
        setSelectedAuditId('');
        setLoadError(extractApiError(err, 'Failed to load software bill of materials (SBOM). Please try again.'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadSbom = useCallback(() => {
    if (!selectedAuditId) {
      setPackages([]);
      return;
    }
    setLoading(true);
    setSbomError(null);
    firmwareService
      .getSbom(selectedAuditId)
      .then((res) => {
        setPackages(res);
      })
      .catch((err) => {
        setPackages([]);
        setSbomError(extractApiError(err, 'Failed to load SBOM components for this audit. Please try again.'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, [selectedAuditId]);

  useEffect(() => {
    loadSbom();
  }, [loadSbom]);

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* Top Header Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-md shadow-purple-500/25 flex items-center justify-center">
              <Package size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                Software Components (SBOM)
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0">
                Software Bill of Materials inventory, package versions, and known vulnerabilities
              </p>
            </div>
          </div>
        </div>

        {audits.length > 0 && (
          <AuditSelector
            audits={audits}
            assets={assets}
            selectedAuditId={selectedAuditId}
            onSelectAuditId={setSelectedAuditId}
          />
        )}
      </div>

      {/* Info Card */}
      <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-start gap-3 shadow-2xs">
        <div className="size-8 rounded-lg bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0 mt-0.5">
          <Info size={16} strokeWidth={2.2} />
        </div>
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">Software Bill of Materials: </strong>
          Tracking packages, licenses, and library versions in firmware helps identify third-party supply chain risks and compliance requirements (CycloneDX / SPDX).
        </div>
      </div>

      {/* Table Section, Error State or Empty State */}
      {loadError ? (
        <ErrorRetryBanner
          error={loadError}
          title="Failed to load firmware audits"
          onRetry={loadData}
          retryLabel="Retry Loading Audits"
        />
      ) : sbomError ? (
        <ErrorRetryBanner
          error={sbomError}
          title="Failed to load SBOM components"
          onRetry={loadSbom}
          retryLabel="Retry Loading SBOM"
        />
      ) : selectedAuditId ? (
        <FirmwareSbomTable auditId={selectedAuditId} packages={packages} loading={loading} />
      ) : loading ? (
        <div className="p-12 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)] font-mono flex items-center justify-center gap-2">
          <span>Loading component data...</span>
        </div>
      ) : (
        <FirmwareEmptyState
          icon={Package}
          title="No Completed Audits Found"
          description="Upload a firmware container or raw image to extract Software Bill of Materials (SBOM) packages (dpkg, opkg, apk, kernel) and match known CVE vulnerabilities."
          actionLabel="Upload Firmware Image"
          onUploadClick={() => setUploadOpen(true)}
        />
      )}

      {/* Upload Modal */}
      <FirmwareUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSuccess={loadData}
      />
    </div>
  );
}

