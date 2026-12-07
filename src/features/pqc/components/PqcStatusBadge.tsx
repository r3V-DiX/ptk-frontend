'use client';
// Path: src/features/pqc/components/PqcStatusBadge.tsx

import React from 'react';

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  low: 'bg-sky-500/15 text-sky-700 dark:text-sky-400 border-sky-500/30',
  info: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

const CLASSIFICATION_STYLES: Record<string, string> = {
  quantum_vulnerable: 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30',
  quantum_safe: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
  hybrid: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  unknown: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
};

const CLASSIFICATION_LABELS: Record<string, string> = {
  quantum_vulnerable: 'At Risk (Quantum)',
  quantum_safe: 'Quantum Safe',
  hybrid: 'Hybrid (Transitional)',
  unknown: 'Needs Review',
};

export function SeverityBadge({ severity }: { severity: string }) {
  const key = severity.toLowerCase();
  const cls = SEVERITY_STYLES[key] ?? SEVERITY_STYLES.info;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border font-mono uppercase ${cls}`}>
      {severity}
    </span>
  );
}

export function ClassificationBadge({ classification }: { classification: string }) {
  const key = classification.toLowerCase();
  const cls = CLASSIFICATION_STYLES[key] ?? CLASSIFICATION_STYLES.unknown;
  const label = CLASSIFICATION_LABELS[key] ?? classification.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${cls}`}>
      {label}
    </span>
  );
}
