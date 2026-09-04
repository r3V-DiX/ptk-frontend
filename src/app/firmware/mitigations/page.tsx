'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import { FirmwareMitigationsTable } from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareBinaryMitigation } from '@/features/firmware/types';

export default function GlobalMitigationsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [mitigations, setMitigations] = useState<FirmwareBinaryMitigation[]>([]);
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
    firmwareService.getMitigations(selectedAuditId).then((res) => {
      setMitigations(res);
      setLoading(false);
    });
  }, [selectedAuditId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={20} className="text-emerald-400" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">ELF Binary Exploit Mitigations (checksec)</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Audit compiler hardening flags (Canary, NX/DEP, PIE, RELRO, RPATH) across all embedded binaries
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
                  {a.id} ({a.binary_mitigations_pass_rate ?? 0}% Pass Rate)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs text-blue-300 flex items-start gap-2.5">
        <Info size={18} className="shrink-0 mt-0.5" />
        <div>
          <strong>Why Compiler Mitigations Matter:</strong> Embedded IoT daemons running without Stack Canaries or NX can be trivially exploited via buffer overflows (`CWE-120`), leading to complete remote device takeover.
        </div>
      </div>

      <FirmwareMitigationsTable mitigations={mitigations} loading={loading} />
    </div>
  );
}
