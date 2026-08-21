'use client';
// Path: src/components/new-scan/components/NewScanHeader.tsx
// Chunk 1: Page Header with breadcrumb, title, subtitle, and segmented scan mode selector.

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Crosshair, Stack, Clock, type Icon } from '@phosphor-icons/react';
import { type ScanMode } from './ModeSwitcher';
import { cn } from '@/lib/cn';

const MODES: { id: ScanMode; label: string; icon: Icon }[] = [
  { id: 'single',   label: 'Single Target', icon: Crosshair },
  { id: 'bulk',     label: 'Bulk Manifest', icon: Stack },
  { id: 'schedule', label: 'Schedule',      icon: Clock },
];

export interface NewScanHeaderProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
}

export function NewScanHeader({ mode, onModeChange }: NewScanHeaderProps) {
  return (
    <div className="flex flex-col gap-3.5 pb-6 border-b border-border">
      {/* ── Breadcrumb / Back Link ── */}
      <div>
        <Link
          href="/dashboard/scans"
          aria-label="Back to scans"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
        >
          <ArrowLeft
            size={13}
            className="text-text-muted group-hover:text-text-primary group-hover:-translate-x-0.5 transition-all duration-150"
          />
          <span>Scans</span>
        </Link>
      </div>

      {/* ── Title & Mode Selector Row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Title + Subtitle */}
        <div>
          <h1 className="text-2xl sm:text-[28px] lg:text-[30px] font-bold text-text-primary tracking-tight leading-tight m-0">
            New Scan
          </h1>
          <p className="text-sm sm:text-[15px] text-text-secondary mt-1 sm:mt-1.5 leading-normal m-0">
            Configure and launch a security assessment.
          </p>
        </div>

        {/* Mode Selector */}
        <div
          role="tablist"
          aria-label="Scan mode selection"
          className="inline-flex items-center p-1 rounded-lg border border-border bg-surface-1 gap-1 shadow-2xs shrink-0 self-start sm:self-auto"
        >
          {MODES.map(m => {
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
                  'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  active
                    ? 'bg-card text-text-primary shadow-xs font-semibold border border-border/80'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface-2'
                )}
              >
                <IconComponent
                  size={14}
                  weight={active ? 'bold' : 'regular'}
                  className={cn(
                    'transition-colors duration-150 shrink-0',
                    active ? 'text-primary' : 'text-text-muted'
                  )}
                />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default NewScanHeader;
