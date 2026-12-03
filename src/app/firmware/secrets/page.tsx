'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Key, Info, AlertTriangle } from 'lucide-react';
import {
  FirmwareFindingsList,
  AuditSelector,
  FirmwareEmptyState,
  FirmwareUploadModal,
} from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { FirmwareAudit, FirmwareAsset, FirmwareFinding } from '@/features/firmware/types';

export default function FirmwareSecretsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [assets, setAssets] = useState<FirmwareAsset[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [findings, setFindings] = useState<FirmwareFinding[]>([]);
  const [auditsLoading, setAuditsLoading] = useState(true);
  const [findingsLoading, setFindingsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [findingsError, setFindingsError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const loadData = useCallback(() => {
    setAuditsLoading(true);
    setLoadError(null);
    Promise.all([
      firmwareService.listAudits({ status: 'completed' }),
      firmwareService.listAssets().catch(() => []),
    ])
      .then(([auditsRes, assetsRes]) => {
        setAudits(auditsRes);
        setAssets(assetsRes);
        if (auditsRes.length > 0) {
          setFindingsLoading(true);
          setSelectedAuditId((prev) => (prev && auditsRes.some((a) => a.id === prev) ? prev : auditsRes[0].id));
        } else {
          setSelectedAuditId('');
        }
      })
      .catch((err) => {
        setAudits([]);
        setAssets([]);
        setSelectedAuditId('');
        setLoadError(extractApiError(err, 'Failed to load firmware audits. Please try again.'));
      })
      .finally(() => {
        setAuditsLoading(false);
      });
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadFindings = useCallback(() => {
    if (!selectedAuditId) {
      setFindings([]);
      setFindingsLoading(false);
      return;
    }
    setFindingsLoading(true);
    setFindingsError(null);
    firmwareService
      .getFindings(selectedAuditId)
      .then((res) => {
        const secretFindings = res.filter(
          (f) =>
            f.category.includes('Secret') ||
            f.category.includes('Hash') ||
            f.category.includes('Key') ||
            f.cwe === 'CWE-798' ||
            f.cwe === 'CWE-259'
        );
        setFindings(secretFindings);
      })
      .catch((err) => {
        setFindings([]);
        setFindingsError(extractApiError(err, 'Failed to load secret findings for this audit. Please try again.'));
      })
      .finally(() => {
        setFindingsLoading(false);
      });
  }, [selectedAuditId]);

  useEffect(() => {
    loadFindings();
  }, [loadFindings]);

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* Top Header Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-md shadow-rose-500/25 flex items-center justify-center">
              <Key size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                Secrets & Credentials
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0">
                Hardcoded passwords, private keys, password hashes, and API tokens found in firmware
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
        <div className="size-8 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
          <Info size={16} strokeWidth={2.2} />
        </div>
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">Embedded Credentials: </strong>
          Static credentials or cryptographic keys embedded in firmware allow attackers to bypass authentication or decrypt protected device communications.
        </div>
      </div>

      {/* Findings List Section or Empty State */}
      {loadError ? (
        <ErrorRetryBanner
          error={loadError}
          title="Failed to load firmware audits"
          onRetry={loadData}
        />
      ) : findingsError ? (
        <ErrorRetryBanner
          error={findingsError}
          title="Failed to load secret findings"
          onRetry={loadFindings}
          retryLabel="Retry Loading Findings"
        />
      ) : selectedAuditId ? (
        <FirmwareFindingsList findings={findings} loading={auditsLoading || findingsLoading} />
      ) : auditsLoading ? (
        <FirmwareFindingsList findings={[]} loading={true} />
      ) : (
        <FirmwareEmptyState
          icon={Key}
          title="No Completed Audits Found"
          description="Upload a firmware binary or container filesystem to hunt for hardcoded credentials, shadow hashes ($1$, $5$, $6$, DES), RSA private keys, and cloud API tokens."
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

