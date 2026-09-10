'use client';

import React from 'react';

interface ComplianceTabProps {
  compliance: any;
}

export function ComplianceTab({ compliance }: ComplianceTabProps) {
  const standards = [
    {
      name: 'EU Cyber Resilience Act (CRA)',
      status: compliance?.eu_cra?.status || 'PARTIAL',
      score: compliance?.eu_cra?.score || 75,
      clauses: compliance?.eu_cra?.passed_clauses || 9,
      totalClauses: compliance?.eu_cra?.total_clauses || 12,
    },
    {
      name: 'NIST IR 8259A Baseline',
      status: compliance?.nist_8259a?.status || 'COMPLIANT',
      score: compliance?.nist_8259a?.score || 90,
      clauses: compliance?.nist_8259a?.passed_clauses || 11,
      totalClauses: compliance?.nist_8259a?.total_clauses || 12,
    },
    {
      name: 'ETSI EN 303 645 Standard',
      status: compliance?.etsi_303645?.status || 'PARTIAL',
      score: compliance?.etsi_303645?.score || 80,
      clauses: compliance?.etsi_303645?.passed_clauses || 10,
      totalClauses: compliance?.etsi_303645?.total_clauses || 13,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-mono font-bold text-[var(--text-primary)] uppercase tracking-wider m-0">
            Regulatory Compliance Readiness
          </h3>
          <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
            Evaluations across European and US IoT cybersecurity baseline standards.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {standards.map((std, i) => (
          <div
            key={i}
            className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/40 p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-xs text-[var(--text-primary)]">{std.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  std.status === 'COMPLIANT'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                }`}
              >
                {std.status}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black font-mono text-[var(--text-primary)]">
                {std.score}%
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">Readiness</span>
            </div>

            <div className="w-full bg-[var(--bg-card)] rounded-full h-2 overflow-hidden border border-[var(--border-default)]">
              <div
                className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full rounded-full"
                style={{ width: `${std.score}%` }}
              />
            </div>

            <span className="text-[11px] font-mono text-[var(--text-muted)] block">
              Passed {std.clauses} of {std.totalClauses} evaluated clauses
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
