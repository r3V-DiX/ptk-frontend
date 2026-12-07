'use client';
// Path: src/features/pqc/components/PqcLockedPreview.tsx

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Zap, FileCode2, Lock, FileSpreadsheet, GitCompare } from 'lucide-react';

export function PqcLockedPreview() {
  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-400 shadow-2xs">
              <ShieldCheck size={24} strokeWidth={2.2} />
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                  Post-Quantum Cryptography (PQC) Readiness
                </h1>
                <span className="px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                  PRO / ENTERPRISE
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                Discover quantum-vulnerable cryptography across TLS endpoints, repositories, certificates, and archives. Generate CycloneDX 1.6 CBOMs and AI-assisted NIST PQC code migrations.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/dashboard/billing"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer shadow-xs no-underline"
            >
              <Zap size={14} className="fill-current" />
              <span>Upgrade to Unlock PQC</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 mt-6 border-t border-[var(--border-subtle)]">
          {[
            { label: 'Policy Packs', value: 'NIST / CNSA', sub: 'NIST IR 8547, CNSA 2.0 & India DST', icon: ShieldCheck },
            { label: 'AI Remediation', value: 'ML-KEM / DSA', sub: 'Drop-in post-quantum code diffs', icon: FileCode2 },
            { label: 'Compliance CBOM', value: 'CycloneDX 1.6', sub: 'CBOM, SARIF, DOCX, PDF & CSV', icon: FileSpreadsheet },
            { label: 'Regression Diffs', value: 'Scan-to-Scan', sub: 'Track quantum risk delta over time', icon: GitCompare },
          ].map((m, i) => {
            const Icon = m.icon;
            return (
              <div key={i} className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs">
                <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-400 mb-1.5">
                  <Icon size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">{m.label}</span>
                </div>
                <span className="text-lg sm:text-xl font-black text-[var(--text-primary)] block font-mono">{m.value}</span>
                <span className="text-xs text-[var(--text-muted)] block mt-1">{m.sub}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-8 sm:p-10 shadow-sm text-center flex flex-col items-center gap-3">
        <div className="size-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center">
          <Lock size={22} />
        </div>
        <h2 className="text-base font-bold text-[var(--text-primary)] m-0">
          PQC Readiness requires a Pro or Enterprise plan
        </h2>
        <p className="text-xs text-[var(--text-muted)] max-w-md m-0">
          Upgrade your workspace subscription to inventory cryptographic assets, evaluate harvest-now-decrypt-later risk, and export audit-ready CBOM reports.
        </p>
      </div>
    </div>
  );
}
