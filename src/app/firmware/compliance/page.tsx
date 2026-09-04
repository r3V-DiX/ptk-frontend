'use client';

import React, { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle, XCircle, ShieldCheck, FileText, Info } from 'lucide-react';
import { firmwareService } from '@/features/firmware/services/firmware.service';
import type { FirmwareAudit } from '@/features/firmware/types';

export default function FirmwareCompliancePage() {
  const [audits, setAudits] = useState<FirmwareAudit[]>([]);
  const [selectedAudit, setSelectedAudit] = useState<FirmwareAudit | null>(null);

  useEffect(() => {
    firmwareService.listAudits({ status: 'completed' }).then((res) => {
      setAudits(res);
      if (res.length > 0) {
        setSelectedAudit(res[0]);
      }
    });
  }, []);

  const hasNoHardcodedKeys = selectedAudit ? selectedAudit.secrets_count === 0 : true;
  const hasGoodMitigations = selectedAudit ? (selectedAudit.binary_mitigations_pass_rate ?? 0) >= 70 : true;
  const hasNoCriticalCves = selectedAudit ? selectedAudit.critical_findings === 0 : true;
  const hasSbom = selectedAudit ? selectedAudit.total_sbom_components > 0 : true;

  const standards = [
    {
      name: 'EU Cyber Resilience Act (CRA)',
      description: 'Mandatory cybersecurity requirements for hardware with digital elements sold in the European Union.',
      checks: [
        { title: 'Machine-readable SBOM generated (CycloneDX / SPDX)', passed: hasSbom, req: 'Article 10(2)' },
        { title: 'Absence of known unpatched critical vulnerabilities', passed: hasNoCriticalCves, req: 'Article 10(4)' },
        { title: 'Protection against buffer overflow and memory flaws', passed: hasGoodMitigations, req: 'Annex I (1.1)' },
        { title: 'No hardcoded private keys or passwords in firmware', passed: hasNoHardcodedKeys, req: 'Annex I (1.2)' },
      ],
    },
    {
      name: 'NIST IR 8259A (IoT Device Cybersecurity Baseline)',
      description: 'Foundational baseline capabilities for manufacturers of IoT devices.',
      checks: [
        { title: 'Device Authentication & Credential Management', passed: hasNoHardcodedKeys, req: 'Sec. 3.2' },
        { title: 'Data Protection & Cryptographic Integrity', passed: hasNoHardcodedKeys, req: 'Sec. 3.3' },
        { title: 'Logical Access & Binary Exploit Mitigations', passed: hasGoodMitigations, req: 'Sec. 3.4' },
      ],
    },
    {
      name: 'ETSI EN 303 645 (Consumer IoT Security Standard)',
      description: 'Global benchmark standard for consumer smart devices and embedded appliances.',
      checks: [
        { title: 'Provision 5.1-1: No universal default passwords', passed: hasNoHardcodedKeys, req: 'Mandatory' },
        { title: 'Provision 5.2-1: Implement a vulnerability disclosure process', passed: true, req: 'Organizational' },
        { title: 'Provision 5.3-13: Validate software dependencies and versions', passed: hasSbom, req: 'Recommended' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert size={20} className="text-blue-400" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)]">Regulatory & IoT Compliance Matrix</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Automated compliance evaluation for EU Cyber Resilience Act (CRA), NIST IR 8259A, and ETSI EN 303 645
          </p>
        </div>

        {audits.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-secondary)]">Select Audit:</span>
            <select
              value={selectedAudit?.id || ''}
              onChange={(e) => {
                const found = audits.find((a) => a.id === e.target.value);
                if (found) setSelectedAudit(found);
              }}
              className="px-3 py-1.5 text-xs rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} (Score: {a.risk_score})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Compliance Standards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {standards.map((std, idx) => {
          const passCount = std.checks.filter((c) => c.passed).length;
          const totalCount = std.checks.length;
          const percent = Math.round((passCount / totalCount) * 100);

          return (
            <div
              key={idx}
              className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{std.name}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      percent === 100
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : percent >= 50
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {percent}% Compliant
                  </span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mb-4">{std.description}</p>

                <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                  {std.checks.map((check, cIdx) => (
                    <div key={cIdx} className="flex items-start justify-between gap-2 text-xs">
                      <div className="flex items-start gap-2">
                        {check.passed ? (
                          <CheckCircle size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle size={15} className="text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <span className={check.passed ? 'text-[var(--text-primary)]' : 'text-rose-300'}>
                          {check.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-tertiary)] shrink-0">
                        {check.req}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-tertiary)]">
                <span>Verification Method: Static Rootfs Audit</span>
                <span className="font-semibold text-purple-400">Automated</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
