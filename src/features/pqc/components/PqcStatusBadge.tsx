'use client';
// Path: src/features/pqc/components/PqcStatusBadge.tsx

import React from 'react';

const SCAN_STATUS_STYLES: Record<string, string> = {
  queued: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  running: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  failed: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

const SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  low: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  info: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

const CLASSIFICATION_STYLES: Record<string, string> = {
  quantum_vulnerable: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  quantum_safe: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  hybrid: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  unknown: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export function ScanStatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const cls = SCAN_STATUS_STYLES[key] ?? SCAN_STATUS_STYLES.queued;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border font-mono uppercase ${cls}`}>
      {(key === 'running' || key === 'queued') && (
        <span className="size-1.5 rounded-full bg-current animate-pulse" />
      )}
      {status}
    </span>
  );
}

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
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border font-mono ${cls}`}>
      {classification.replace(/_/g, ' ')}
    </span>
  );
}
