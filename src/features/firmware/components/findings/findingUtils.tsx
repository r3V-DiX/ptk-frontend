import React from 'react';
import {
  AlertOctagon,
  TriangleAlert,
  Key,
  Lock,
  Bug,
  ShieldAlert,
} from 'lucide-react';

export function cleanFindingText(text?: string): string {
  if (!text) return '';
  return text.replace(/hardcoded\s+hardcoded/gi, 'Hardcoded').trim();
}

export function getCategoryIcon(category: string, severity: string) {
  const c = category.toLowerCase();
  const isCritical = severity.toLowerCase() === 'critical';
  const isHigh = severity.toLowerCase() === 'high';

  if (c.includes('key') || c.includes('crypto')) {
    return (
      <Key
        size={18}
        className={
          isCritical
            ? 'text-rose-600 dark:text-rose-400'
            : isHigh
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-indigo-600 dark:text-indigo-400'
        }
        strokeWidth={2.2}
      />
    );
  }
  if (c.includes('password') || c.includes('hash')) {
    return (
      <Lock
        size={18}
        className={
          isCritical
            ? 'text-rose-600 dark:text-rose-400'
            : isHigh
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-yellow-600 dark:text-yellow-400'
        }
        strokeWidth={2.2}
      />
    );
  }
  if (c.includes('cve') || c.includes('vulnerab')) {
    return (
      <Bug
        size={18}
        className={isCritical ? 'text-rose-600 dark:text-rose-400' : 'text-purple-600 dark:text-purple-400'}
        strokeWidth={2.2}
      />
    );
  }
  return isCritical ? (
    <AlertOctagon size={18} className="text-rose-600 dark:text-rose-400 shrink-0" strokeWidth={2.2} />
  ) : isHigh ? (
    <TriangleAlert size={18} className="text-orange-600 dark:text-orange-400 shrink-0" strokeWidth={2.2} />
  ) : (
    <ShieldAlert size={18} className="text-amber-600 dark:text-amber-400 shrink-0" strokeWidth={2.2} />
  );
}

export function getSeverityBadge(severity: string) {
  const s = severity.toLowerCase();
  if (s === 'critical') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-rose-600 text-white shadow-xs shadow-rose-600/30">
        <span className="size-1.5 rounded-full bg-white animate-pulse" />
        Critical
      </span>
    );
  }
  if (s === 'high') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-orange-600 text-white shadow-xs shadow-orange-600/30">
        <span className="size-1.5 rounded-full bg-white" />
        High
      </span>
    );
  }
  if (s === 'medium') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500 text-slate-950 shadow-xs">
        <span className="size-1.5 rounded-full bg-slate-900" />
        Medium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30">
      <span className="size-1.5 rounded-full bg-blue-500" />
      {severity}
    </span>
  );
}

export function renderCisaKevBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold uppercase tracking-wider bg-rose-600 text-white shadow-xs shadow-rose-600/30 border border-rose-500/40"
      title="CISA Known Exploited Vulnerability (Active in-the-wild exploitation)"
    >
      <span className="size-1.5 rounded-full bg-white animate-pulse" />
      CISA KEV
    </span>
  );
}

export function renderEpssChip(score?: number, percentile?: number) {
  if (score === undefined || score === null) return null;
  const pct = (score * 100).toFixed(1);
  const isHigh = score >= 0.5;
  const isMed = score >= 0.2;

  const colorClass = isHigh
    ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 font-extrabold'
    : isMed
    ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 font-bold'
    : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30 font-semibold';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono border shadow-2xs ${colorClass}`}
      title={`Exploit Prediction Scoring System: ${pct}% probability of exploitation in next 30 days${percentile !== undefined ? ` (${(percentile * 100).toFixed(0)}th percentile)` : ''}`}
    >
      <span>EPSS {pct}%</span>
    </span>
  );
}
