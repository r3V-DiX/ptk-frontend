// Path: src/app/admin/docker/_components/DockerRunnersGrid.tsx
// Authoritative Pentoolkit V2 4-Runner Container Isolation Pods Grid

'use client';

import React from 'react';
import {
  Play,
  RefreshCw,
  Globe,
  LayoutTemplate,
  Terminal,
  Radar,
  Box,
} from 'lucide-react';
import type { RunnerImageInfo } from '@/features/platform-admin/types';

interface DockerRunnersGridProps {
  runners: RunnerImageInfo[];
  activeTestingId: string | null;
  onTestRunner: (runnerId: string) => void;
}

function getRunnerVisuals(id: string) {
  const s = (id || '').toLowerCase();
  if (s.includes('web')) {
    return {
      Icon: Globe,
      gradient: 'from-blue-500 to-cyan-600 shadow-blue-500/25',
      accentText: 'text-cyan-400',
      badgeBg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      hoverBorder: 'hover:border-cyan-500/40',
      category: 'Web & Headers',
    };
  }
  if (s.includes('injection') || s.includes('dast')) {
    return {
      Icon: Terminal,
      gradient: 'from-rose-500 to-red-600 shadow-rose-500/25',
      accentText: 'text-rose-400',
      badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      hoverBorder: 'hover:border-rose-500/40',
      category: 'Injection & DAST',
    };
  }
  if (s.includes('cms')) {
    return {
      Icon: LayoutTemplate,
      gradient: 'from-amber-500 to-orange-600 shadow-amber-500/25',
      accentText: 'text-amber-400',
      badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      hoverBorder: 'hover:border-amber-500/40',
      category: 'CMS & Frameworks',
    };
  }
  return {
    Icon: Radar,
    gradient: 'from-indigo-500 to-violet-600 shadow-indigo-500/25',
    accentText: 'text-indigo-400',
    badgeBg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    hoverBorder: 'hover:border-indigo-500/40',
    category: 'Network & Ports',
  };
}

export function DockerRunnersGrid({
  runners,
  activeTestingId,
  onTestRunner,
}: DockerRunnersGridProps) {
  return (
    <section aria-labelledby="runner-fleet-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2 id="runner-fleet-title" className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2">
          <span className="size-2 rounded-full bg-blue-500" />
          Isolated Scanner Runner Containers (4 Fleet Pods)
        </h2>
        <span className="text-[11px] font-mono text-[var(--text-muted)] hidden sm:inline">
          1-Click Live Container Ping Diagnostics
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {runners.map((runner) => {
          const isTesting = activeTestingId === runner.id;
          const { Icon, gradient, badgeBg, hoverBorder, category } = getRunnerVisuals(runner.id);

          return (
            <div
              key={runner.id}
              className={`rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-xs relative overflow-hidden transition-all ${hoverBorder}`}
            >
              <div className="flex flex-col gap-3.5">
                {/* Header Row with Custom Icon & Status Badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`size-10 rounded-xl bg-gradient-to-br ${gradient} text-white flex items-center justify-center shrink-0 shadow-md`}>
                      <Icon size={20} strokeWidth={2.2} />
                    </div>
                    <div>
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)] block">
                        {runner.id}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)] block">
                        {category}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border shadow-2xs ${
                      runner.is_present
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${runner.is_present ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-[var(--text-muted)]'}`} />
                    {runner.is_present ? 'READY' : 'PENDING'}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">
                    {runner.name}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                    {runner.description}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[var(--border-subtle)]">
                  <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider block mb-1.5">
                    Bundled Scanners ({runner.tools.length}):
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {runner.tools.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xs"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-[var(--text-muted)] truncate max-w-[125px]" title={runner.image}>
                  {runner.image}
                </span>
                <button
                  type="button"
                  onClick={() => onTestRunner(runner.id)}
                  disabled={isTesting}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition cursor-pointer disabled:opacity-50 shadow-2xs shrink-0"
                >
                  {isTesting ? (
                    <RefreshCw size={13} className="animate-spin text-indigo-500" />
                  ) : (
                    <Play size={13} className="text-indigo-400 fill-current" />
                  )}
                  <span>{isTesting ? 'Testing…' : 'Ping Test'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
