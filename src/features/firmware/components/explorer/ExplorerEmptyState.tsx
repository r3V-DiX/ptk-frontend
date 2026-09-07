'use client';

import React from 'react';
import { Terminal } from 'lucide-react';
import type { FileTreeNode } from '../../types';

interface ExplorerEmptyStateProps {
  onSelectQuickTarget: (node: FileTreeNode) => void;
}

const QUICK_TARGETS = [
  'etc/shadow',
  'etc/passwd',
  'etc/inittab',
  'etc/resolv.conf',
  'bin/busybox',
];

export function ExplorerEmptyState({ onSelectQuickTarget }: ExplorerEmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
      <div className="size-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
        <Terminal size={26} strokeWidth={2} />
      </div>
      <div className="space-y-1.5 max-w-sm">
        <h4 className="text-sm font-bold text-[var(--text-primary)]">
          Select a File to Inspect
        </h4>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Click any file in the left directory tree to inspect configurations, analyze scripts, or download binaries.
        </p>
      </div>

      {/* Quick Jump Shortcuts */}
      <div className="pt-3 border-t border-[var(--border-subtle)] w-full max-w-sm space-y-2">
        <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase block">
          Quick Triage Targets
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {QUICK_TARGETS.map((samplePath) => (
            <button
              key={samplePath}
              type="button"
              onClick={() => {
                onSelectQuickTarget({
                  name: samplePath.split('/').pop()!,
                  path: samplePath,
                  type: 'file',
                });
              }}
              className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
            >
              /{samplePath}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
