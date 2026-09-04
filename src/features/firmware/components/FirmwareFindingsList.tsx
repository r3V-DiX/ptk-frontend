'use client';

import React, { useState } from 'react';
import { Warning, Key, Lock, Bug, ShieldWarning, CaretDown, CaretUp } from '@phosphor-icons/react';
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

  const getSeverityBadge = (severity: string) => {
    const s = severity.toLowerCase();
    if (s === 'critical') return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
    if (s === 'high') return 'bg-orange-500/10 text-orange-400 border-orange-500/20';
    if (s === 'medium') return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
    return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
  };

  const getCategoryIcon = (category: string) => {
    const c = category.toLowerCase();
    if (c.includes('key') || c.includes('crypto')) return <Key size={16} className="text-purple-400" weight="duotone" />;
    if (c.includes('password') || c.includes('hash')) return <Lock size={16} className="text-rose-400" weight="duotone" />;
    if (c.includes('cve') || c.includes('vulnerab')) return <Bug size={16} className="text-amber-400" weight="duotone" />;
    return <Warning size={16} className="text-blue-400" weight="duotone" />;
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs text-[var(--text-tertiary)]">
        Loading security findings...
      </div>
    );
  }

  if (findings.length === 0) {
    return (
      <div className="p-8 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-tertiary)]">
        No security findings or hardcoded secrets detected in this firmware rootfs.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {findings.map((f) => {
        const isExpanded = expandedId === f.id;
        return (
          <div
            key={f.id}
            className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all overflow-hidden"
          >
            {/* Finding Header Bar */}
            <div
              onClick={() => toggleExpand(f.id)}
              className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none hover:bg-[var(--surface-hover)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] shrink-0">
                  {getCategoryIcon(f.category)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs font-semibold text-[var(--text-primary)] truncate">{f.title}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${getSeverityBadge(f.severity)}`}>
                      {f.severity}
                    </span>
                    {f.cwe && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--surface-base)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {f.cwe}
                      </span>
                    )}
                  </div>
                  {f.file_path && (
                    <div className="text-[11px] font-mono text-[var(--text-tertiary)] mt-0.5 truncate">
                      File: {f.file_path}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-[var(--text-tertiary)] shrink-0">
                {isExpanded ? <CaretUp size={16} /> : <CaretDown size={16} />}
              </div>
            </div>

            {/* Expanded Details */}
            {isExpanded && (
              <div className="px-4 pb-4 pt-1 border-t border-[var(--border-subtle)] bg-[var(--surface-base)]/40 space-y-3 text-xs">
                {f.description && (
                  <div>
                    <span className="font-semibold text-[var(--text-secondary)]">Description:</span>
                    <p className="text-[var(--text-primary)] mt-0.5 leading-relaxed">{f.description}</p>
                  </div>
                )}

                {f.evidence_snippet && (
                  <div>
                    <span className="font-semibold text-[var(--text-secondary)]">Evidence Snippet:</span>
                    <pre className="p-2.5 rounded-lg bg-[var(--surface-base)] border border-[var(--border-subtle)] font-mono text-[11px] text-purple-300 overflow-x-auto mt-1">
                      {f.evidence_snippet}
                    </pre>
                  </div>
                )}

                {f.remediation && (
                  <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                    <span className="font-semibold text-emerald-400">Remediation Guidance:</span>
                    <p className="text-emerald-300 text-[11px] mt-0.5 leading-relaxed">{f.remediation}</p>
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
