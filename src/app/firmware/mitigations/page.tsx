'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import {
  FirmwareMitigationsTable,
  AuditSelector,
  FirmwareEmptyState,
  FirmwareUploadModal,
} from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import { extractApiError } from '@/lib/utils/api-error';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import type { FirmwareAudit, FirmwareAsset, FirmwareBinaryMitigation } from '@/features/firmware/types';

export default function MitigationsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [assets, setAssets] = useState<FirmwareAsset[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [mitigations, setMitigations] = useState<FirmwareBinaryMitigation[]>([]);
  const [auditsLoading, setAuditsLoading] = useState(true);
  const [mitigationsLoading, setMitigationsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [mitigationsError, setMitigationsError] = useState<string | null>(null);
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
          setMitigationsLoading(true);
          setSelectedAuditId((prev) => (prev && auditsRes.some((a) => a.id === prev) ? prev : auditsRes[0].id));
        } else {
          setSelectedAuditId('');
        }
      })
      .catch((err: unknown) => {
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

  const loadMitigations = useCallback(() => {
    if (!selectedAuditId) {
      setMitigations([]);
      setMitigationsLoading(false);
      return;
    }
    setMitigationsLoading(true);
    setMitigationsError(null);
    firmwareService
      .getMitigations(selectedAuditId)
      .then((res) => {
        setMitigations(res);
      })
      .catch((err: unknown) => {
        setMitigations([]);
        setMitigationsError(extractApiError(err, 'Failed to load compiler mitigations for this audit. Please try again.'));
      })
      .finally(() => {
        setMitigationsLoading(false);
      });
  }, [selectedAuditId]);

  useEffect(() => {
    loadMitigations();
  }, [loadMitigations]);

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* Top Header Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25 flex items-center justify-center">
              <ShieldCheck size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                Mitigations
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0">
                Compiler hardening checks (Canary, NX, PIE, RELRO, RPATH) across firmware binaries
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
        <div className="size-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
          <Info size={16} strokeWidth={2.2} />
        </div>
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)] font-semibold">Compiler Mitigations: </strong>
          Stack canaries, non-executable stack (NX), and position-independent executables (PIE) protect embedded binaries against buffer overflows and memory exploitation.
        </div>
      </div>

      {/* Table Section, Error State, or Empty State */}
      {loadError ? (
        <ErrorRetryBanner
          error={loadError}
          title="Failed to load firmware audits"
          onRetry={loadData}
          retryLabel="Retry Loading Audits"
        />
      ) : mitigationsError ? (
        <ErrorRetryBanner
          error={mitigationsError}
          title="Failed to load mitigations"
          onRetry={loadMitigations}
          retryLabel="Retry Loading Mitigations"
        />
      ) : selectedAuditId ? (
        <FirmwareMitigationsTable mitigations={mitigations} loading={auditsLoading || mitigationsLoading} />
      ) : auditsLoading ? (
        <FirmwareMitigationsTable mitigations={[]} loading={true} />
      ) : (
        <FirmwareEmptyState
          icon={ShieldCheck}
          title="No Completed Audits Found"
          description="Upload a firmware binary or container image to audit compiler exploit mitigations (Stack Canaries, NX/DEP, PIE, and RELRO) across all extracted ELF binaries."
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

