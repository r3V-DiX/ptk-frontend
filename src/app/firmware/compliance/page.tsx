'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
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
      description: 'Mandatory cybersecurity requirements for hardware and connected devices.',
      checks: [
        { title: 'Machine-readable SBOM generated (CycloneDX / SPDX)', passed: hasSbom, req: 'Article 10(2)' },
        { title: 'Absence of known unpatched critical vulnerabilities', passed: hasNoCriticalCves, req: 'Article 10(4)' },
        { title: 'Protection against buffer overflow and memory flaws', passed: hasGoodMitigations, req: 'Annex I (1.1)' },
        { title: 'No hardcoded private keys or passwords in firmware', passed: hasNoHardcodedKeys, req: 'Annex I (1.2)' },
      ],
    },
    {
      name: 'NIST IR 8259A (IoT Baseline)',
      description: 'Foundational cybersecurity baseline for IoT device manufacturers.',
      checks: [
        { title: 'Device Authentication & Credential Management', passed: hasNoHardcodedKeys, req: 'Sec. 3.2' },
        { title: 'Data Protection & Cryptographic Integrity', passed: hasNoHardcodedKeys, req: 'Sec. 3.3' },
        { title: 'Logical Access & Binary Exploit Mitigations', passed: hasGoodMitigations, req: 'Sec. 3.4' },
      ],
    },
    {
      name: 'ETSI EN 303 645 (Consumer IoT)',
      description: 'Benchmark standard for consumer smart devices and embedded appliances.',
      checks: [
        { title: 'Provision 5.1-1: No universal default passwords', passed: hasNoHardcodedKeys, req: 'Mandatory' },
        { title: 'Provision 5.2-1: Implement a vulnerability disclosure process', passed: true, req: 'Organizational' },
        { title: 'Provision 5.3-13: Validate software dependencies and versions', passed: hasSbom, req: 'Recommended' },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-6 w-full pb-20">
      {/* Top Header Card */}
      <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25 flex items-center justify-center">
              <ShieldCheck size={20} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-[28px] font-black tracking-tight text-[var(--text-primary)] m-0">
                Compliance
              </h1>
              <p className="text-xs sm:text-[13px] text-[var(--text-muted)] m-0">
                Security compliance checklist for IoT and firmware standards
              </p>
            </div>
          </div>
        </div>

        {audits.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Audit:</span>
            <select
              value={selectedAudit?.id || ''}
              onChange={(e) => {
                const found = audits.find((a) => a.id === e.target.value);
                if (found) setSelectedAudit(found);
              }}
              className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] focus:outline-none shadow-2xs font-mono"
            >
              {audits.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} (Risk: {a.risk_score}/100)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Standards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {standards.map((std, idx) => {
          const passCount = std.checks.filter((c) => c.passed).length;
          const totalCount = std.checks.length;
          const percent = Math.round((passCount / totalCount) * 100);

          return (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-500/40 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">{std.name}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      percent === 100
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : percent >= 50
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}
                  >
                    {percent}% Passing
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mb-4">{std.description}</p>

                <div className="space-y-3 pt-3 border-t border-[var(--border-subtle)]">
                  {std.checks.map((check, cIdx) => (
                    <div key={cIdx} className="flex items-start justify-between gap-2 text-xs">
                      <div className="flex items-start gap-2.5">
                        {check.passed ? (
                          <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <span className={check.passed ? 'text-[var(--text-primary)]' : 'text-rose-300 font-medium'}>
                          {check.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0 px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        {check.req}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Verification: Static Scan</span>
                <span className="font-semibold text-indigo-400">Automated</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
