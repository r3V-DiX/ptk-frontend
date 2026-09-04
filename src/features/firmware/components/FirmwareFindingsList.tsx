'use client';

import React, { useState } from 'react';
import {
  AlertOctagon,
  TriangleAlert,
  Key,
  Lock,
  Bug,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import type { FirmwareFinding } from '../types';

interface FirmwareFindingsListProps {
  findings: FirmwareFinding[];
  loading?: boolean;
}

export function FirmwareFindingsList({ findings, loading }: FirmwareFindingsListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getCategoryIcon = (category: string, isCritical: boolean) => {
    const c = category.toLowerCase();
    if (c.includes('key') || c.includes('crypto')) {
      return <Key size={18} className={isCritical ? 'text-rose-400' : 'text-indigo-400'} strokeWidth={2.2} />;
    }
    if (c.includes('password') || c.includes('hash')) {
      return <Lock size={18} className={isCritical ? 'text-rose-400' : 'text-amber-400'} strokeWidth={2.2} />;
    }
    if (c.includes('cve') || c.includes('vulnerab')) {
      return <Bug size={18} className={isCritical ? 'text-rose-400' : 'text-purple-400'} strokeWidth={2.2} />;
    }
    return isCritical ? (
      <AlertOctagon size={18} className="text-rose-400 shrink-0" />
    ) : (
      <TriangleAlert size={18} className="text-amber-400 shrink-0" />
    );
  };

  if (loading) {
    return (
      <div className="p-10 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs text-center text-xs font-mono text-[var(--text-muted)]">
        Loading security findings...
      </div>
    );
  }

  if (findings.length === 0) {
    return (
      <div className="p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex items-center gap-3 shadow-2xs">
        <div className="size-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
          <CheckCircle2 size={18} strokeWidth={2.5} />
        </div>
        <div>
          <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
            Zero security findings or hardcoded secrets detected
          </div>
          <p className="text-xs text-[var(--text-muted)] font-mono mt-0.5 m-0">
            All extracted partitions, keys, and credentials verified against vulnerability signatures.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {findings.map((f) => {
        const isCritical = f.severity.toLowerCase() === 'critical';
        const isHigh = f.severity.toLowerCase() === 'high';
        const isExpanded = expandedId === f.id;

        return (
          <div
            key={f.id}
            className={`rounded-2xl border transition-all overflow-hidden shadow-xs ${
              isCritical
                ? 'bg-rose-500/5 border-rose-500/30'
                : isHigh
                ? 'bg-amber-500/5 border-amber-500/30'
                : 'bg-[var(--bg-card)] border-[var(--border-default)]'
            }`}
          >
            {/* Finding Header Bar */}
            <div
              onClick={() => toggleExpand(f.id)}
              className="p-5 flex items-center justify-between gap-4 cursor-pointer select-none hover:bg-[var(--bg-elevated)]/40 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="size-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0">
                  {getCategoryIcon(f.category, isCritical)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h4 className="text-sm font-bold text-[var(--text-primary)] m-0 truncate">{f.title}</h4>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border ${
                        isCritical
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : isHigh
                          ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {f.severity}
                    </span>
                    {f.cwe && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                        {f.cwe}
                      </span>
                    )}
                  </div>
                  {f.file_path && (
                    <div className="text-[11px] font-mono text-[var(--text-muted)] mt-1 truncate">
                      Target: {f.file_path}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-[var(--text-muted)] shrink-0">
                {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {/* Expanded Details */}
            {isExpanded && (
              <div className="px-5 pb-5 pt-2 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]/30 space-y-3.5 text-xs">
                {f.description && (
                  <div>
                    <span className="font-bold text-[var(--text-secondary)]">Vulnerability Analysis:</span>
                    <p className="text-[var(--text-primary)] mt-1 leading-relaxed m-0">{f.description}</p>
                  </div>
                )}

                {f.evidence_snippet && (
                  <div>
                    <span className="font-bold text-[var(--text-secondary)]">Evidence &amp; Secret Trace:</span>
                    <pre className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-[11px] text-indigo-300 overflow-x-auto mt-1.5 shadow-inner">
                      {f.evidence_snippet}
                    </pre>
                  </div>
                )}

                {f.remediation && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                    <div className="flex items-center gap-1.5 font-bold text-xs text-emerald-400 mb-1">
                      <ShieldCheck size={14} />
                      <span>Remediation Guidance</span>
                    </div>
                    <p className="text-[11px] font-mono leading-relaxed m-0">{f.remediation}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

