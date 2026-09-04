'use client';

import React, { useState, useEffect } from 'react';
import { Package, Download, Info } from 'lucide-react';
import { FirmwareSbomTable } from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareSBOMPackage } from '@/features/firmware/types';

export default function GlobalSbomPage() {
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <Package size={20} className="text-purple-400" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">Software Supply Chain & SBOM Hub</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Software Bill of Materials (SBOM) component manifests, licenses, and NVD CVE vulnerability correlations
          </p>
        </div>

        {audits.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-secondary)]">Select Audit:</span>
            <select
              value={selectedAuditId}
              onChange={(e) => setSelectedAuditId(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({a.total_sbom_components} Components)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 text-xs text-purple-300 flex items-start gap-2.5">
        <Info size={18} className="shrink-0 mt-0.5" />
        <div>
          <strong>Supply Chain Compliance:</strong> The EU Cyber Resilience Act (CRA) mandates automated SBOM generation in standard machine-readable formats (CycloneDX 1.5 or SPDX 2.3) for all connected electronic hardware and IoT devices.
        </div>
      </div>

      {selectedAuditId && (
        <FirmwareSbomTable auditId={selectedAuditId} packages={packages} loading={loading} />
      )}
    </div>
  );
}
