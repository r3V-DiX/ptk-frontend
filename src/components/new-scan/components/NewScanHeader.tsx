// Path: src/components/new-scan/components/NewScanHeader.tsx
// Authoritative Pentoolkit V2 Compact Header (Matching Reference UI media_1787580881374.png)

'use client';

import React from 'react';
import Link from 'next/link';
import { Crosshair, Layers, Clock } from 'lucide-react';
import { type ScanMode } from './ModeSwitcher';
import { cn } from '@/lib/cn';

const MODES: { id: ScanMode; label: string; icon: React.ElementType }[] = [
  { id: 'single', label: 'Single Target', icon: Crosshair },
  { id: 'bulk', label: 'Bulk Manifest', icon: Layers },
  { id: 'schedule', label: 'Schedule', icon: Clock },
];

export interface NewScanHeaderProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
}

export function NewScanHeader({ mode, onModeChange }: NewScanHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[var(--border-subtle)]">
      {/* ── Breadcrumb + Title ── */}
      <div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium mb-1">
          <Link
            href="/dashboard/scans"
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Scans
          </Link>
          <span>&gt;</span>
          <span className="text-[var(--text-primary)] font-bold">New Scan</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
          New Scan
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
          Configure and launch a security assessment.
        </p>
      </div>

      {/* ── Mode Selector ── */}
      <div
        role="tablist"
        aria-label="Scan mode selection"
        className="inline-flex items-center p-1 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/50 gap-1 shadow-2xs shrink-0 self-start sm:self-auto"
      >
        {MODES.map((m) => {
          const active = mode === m.id;
          const IconComponent = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onModeChange(m.id)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-all cursor-pointer',
                active
                  ? 'bg-gradient-to-r from-indigo-500/15 to-violet-500/15 text-indigo-400 border border-indigo-500/30 shadow-2xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              )}
            >
              <IconComponent
                size={13}
                className={cn('shrink-0', active ? 'text-indigo-400' : 'text-[var(--text-muted)]')}
              />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default NewScanHeader;
