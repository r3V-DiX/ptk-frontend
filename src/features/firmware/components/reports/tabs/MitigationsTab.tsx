'use client';

import React from 'react';
import type { FirmwareBinaryMitigation } from '../../../types';

interface MitigationsTabProps {
  mitigations: FirmwareBinaryMitigation[];
  passRate: number;
}

export function MitigationsTab({ mitigations, passRate }: MitigationsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-sm font-mono font-bold text-[var(--text-primary)] uppercase tracking-wider m-0">
            Binary Exploit Mitigations (checksec)
          </h3>
          <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
            Evaluated compiler protections on compiled ELF binaries in the firmware filesystem.
          </p>
        </div>
        <div className="px-3 py-1 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 font-mono font-bold text-xs">
          Pass Rate: {passRate}%
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/30 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs min-w-[600px]">
            <thead>
              <tr className="border-b border-[var(--border-default)] bg-[var(--bg-elevated)] text-[11px] font-mono font-bold text-[var(--text-muted)] uppercase">
                <th className="py-3 px-4">Binary Name</th>
                <th className="py-3 px-4">Stack Canary</th>
                <th className="py-3 px-4">NX (DEP)</th>
                <th className="py-3 px-4">PIE (ASLR)</th>
                <th className="py-3 px-4">RELRO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)] font-mono text-[11px]">
              {mitigations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--text-muted)]">
                    No compiled ELF binaries discovered in extracted partitions.
                  </td>
                </tr>
              ) : (
                mitigations.slice(0, 30).map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--bg-hover)]/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-[var(--text-primary)]">
                      {m.binary_name}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                          m.canary
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {m.canary ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                          m.nx
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {m.nx ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">{m.pie || 'No PIE'}</td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">{m.relro || 'No RELRO'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
