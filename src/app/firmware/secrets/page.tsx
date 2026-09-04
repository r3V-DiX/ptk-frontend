'use client';

import React, { useState, useEffect } from 'react';
import { Key, Info } from 'lucide-react';
import { FirmwareFindingsList } from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareFinding } from '@/features/firmware/types';

export default function GlobalSecretsPage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [findings, setFindings] = useState<FirmwareFinding[]>([]);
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
    firmwareService.getFindings(selectedAuditId).then((res) => {
      const secretFindings = res.filter((f) =>
        f.category.includes('Secret') ||
        f.category.includes('Hash') ||
        f.category.includes('Key') ||
        f.cwe === 'CWE-798' ||
        f.cwe === 'CWE-259'
      );
      setFindings(secretFindings);
      setLoading(false);
    });
  }, [selectedAuditId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <Key size={20} className="text-rose-400" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">Secrets, Hashes & Cryptographic Key Hunter</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Audit extracted rootfs for hardcoded `/etc/shadow` hashes, private RSA/ECC keys, and cloud API tokens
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
                  {a.id} ({a.secrets_count} Secrets Detected)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 text-xs text-rose-300 flex items-start gap-2.5">
        <Info size={18} className="shrink-0 mt-0.5" />
        <div>
          <strong>CWE-798 & CWE-259:</strong> Hardcoded credentials in firmware binaries allow attackers to extract static keys, decrypt customer communications, or access embedded admin interfaces without authorization.
        </div>
      </div>

      <FirmwareFindingsList findings={findings} loading={loading} />
    </div>
  );
}
