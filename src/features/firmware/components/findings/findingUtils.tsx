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
        className={isCritical ? 'text-rose-400' : isHigh ? 'text-amber-400' : 'text-indigo-400'}
        strokeWidth={2.2}
      />
    );
  }
  if (c.includes('password') || c.includes('hash')) {
    return (
      <Lock
        size={18}
        className={isCritical ? 'text-rose-400' : isHigh ? 'text-amber-400' : 'text-yellow-400'}
        strokeWidth={2.2}
      />
    );
  }
  if (c.includes('cve') || c.includes('vulnerab')) {
    return (
      <Bug
        size={18}
        className={isCritical ? 'text-rose-400' : 'text-purple-400'}
        strokeWidth={2.2}
      />
    );
  }
  return isCritical ? (
    <AlertOctagon size={18} className="text-rose-400 shrink-0" strokeWidth={2.2} />
  ) : isHigh ? (
    <TriangleAlert size={18} className="text-orange-400 shrink-0" strokeWidth={2.2} />
  ) : (
    <ShieldAlert size={18} className="text-amber-400 shrink-0" strokeWidth={2.2} />
  );
}

export function getSeverityBadge(severity: string) {
  const s = severity.toLowerCase();
  if (s === 'critical') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-rose-500 text-white shadow-xs shadow-rose-500/30">
        <span className="size-1.5 rounded-full bg-white animate-pulse" />
        Critical
      </span>
    );
  }
  if (s === 'high') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-orange-500 text-white shadow-xs shadow-orange-500/30">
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
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30">
      <span className="size-1.5 rounded-full bg-blue-400" />
      {severity}
    </span>
  );
}
