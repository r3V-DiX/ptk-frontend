'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Info } from 'lucide-react';
import { FirmwareMitigationsTable } from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareBinaryMitigation } from '@/features/firmware/types';

export default function MitigationsPage() {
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
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Audit:</span>
            <select
              value={selectedAuditId}
              onChange={(e) => setSelectedAuditId(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none shadow-2xs font-mono"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({a.binary_mitigations_pass_rate ?? 0}% pass rate)
                </option>
              ))}
            </select>
          </div>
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

      {/* Table Section */}
      {selectedAuditId ? (
        <FirmwareMitigationsTable mitigations={mitigations} loading={loading} />
      ) : (
        <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)]">
          {loading ? 'Loading mitigations data...' : 'No completed audits found. Upload firmware to audit binary mitigations.'}
        </div>
      )}
    </div>
  );
}
