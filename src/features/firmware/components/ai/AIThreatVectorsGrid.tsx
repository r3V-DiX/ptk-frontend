'use client';

import React from 'react';
import { Radio } from 'lucide-react';
import type { ThreatVector } from '../../types';

interface AIThreatVectorsGridProps {
  threatVectors: ThreatVector[];
}

export function AIThreatVectorsGrid({ threatVectors }: AIThreatVectorsGridProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0 flex items-center gap-2">
          <Radio size={18} className="text-indigo-400" />
          <span>Attack Surface Threat Vectors</span>
        </h3>
        <p className="text-xs text-[var(--text-muted)] m-0">
          Categorized risk drivers spanning local networks, compiled binaries, cryptographic stores, and supply chain.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {threatVectors.map((vec: ThreatVector, idx: number) => {
          const isCritical = vec.risk_level?.toLowerCase() === 'critical';
          const isHigh = vec.risk_level?.toLowerCase() === 'high';

          return (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 space-y-2.5 shadow-xs hover:border-indigo-500/40 transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold uppercase text-[var(--text-muted)]">
                  {vec.surface}
                </span>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                    isCritical
                      ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      : isHigh
                      ? 'bg-orange-500/15 text-orange-400 border border-orange-500/30'
                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  {vec.risk_level}
                </span>
              </div>

              <h4 className="text-sm font-bold text-[var(--text-primary)] m-0">
                {vec.vector}
              </h4>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
                {vec.description}
              </p>

              {vec.mitre_technique && (
                <div className="pt-1">
                  <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                    MITRE {vec.mitre_technique}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
