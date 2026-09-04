'use client';

import React, { useState, useEffect } from 'react';
import { Package, Info } from 'lucide-react';
import { FirmwareSbomTable } from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareSBOMPackage } from '@/features/firmware/types';

export default function SbomPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [packages, setPackages] = useState<FirmwareSBOMPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    firmwareService.listAudits({ status: 'completed' }).then((res) => {
      setAudits(res);
      if (res.length > 0) {
        setSelectedAuditId(res[0].id);
      } else {
        setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedAuditId) return;
    setLoading(true);
    firmwareService.getSbom(selectedAuditId).then((res) => {
      setPackages(res);
      setLoading(false);
    });
  }, [selectedAuditId]);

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
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Audit:</span>
            <select
              value={selectedAuditId}
              onChange={(e) => setSelectedAuditId(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none shadow-2xs font-mono"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({a.total_sbom_components} components)
                </option>
              ))}
            </select>
          </div>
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

      {/* Table Section */}
      {selectedAuditId ? (
        <FirmwareSbomTable auditId={selectedAuditId} packages={packages} loading={loading} />
      ) : (
        <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)]">
          {loading ? 'Loading component data...' : 'No completed audits found. Upload firmware to generate an SBOM.'}
        </div>
      )}
    </div>
  );
}
