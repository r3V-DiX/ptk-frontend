'use client';

import React, { useState, useEffect } from 'react';
import { Key, Info } from 'lucide-react';
import { FirmwareFindingsList } from '@/features/firmware/components';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit, FirmwareFinding } from '@/features/firmware/types';

export default function SecretsPage() {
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
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Audit:</span>
            <select
              value={selectedAuditId}
              onChange={(e) => setSelectedAuditId(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none shadow-2xs font-mono"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} ({a.secrets_count} secrets)
                </option>
              ))}
            </select>
          </div>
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

      {/* Findings List Section */}
      {selectedAuditId ? (
        <FirmwareFindingsList findings={findings} loading={loading} />
      ) : (
        <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs text-[var(--text-muted)]">
          {loading ? 'Loading secret findings...' : 'No completed audits found. Upload firmware to hunt for secrets.'}
        </div>
      )}
    </div>
  );
}
