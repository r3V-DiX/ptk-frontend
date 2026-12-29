'use client';

import React from 'react';
import { Cpu, Database, Radio, Globe, Shield } from 'lucide-react';

export interface CanvasPaletteProps {
  isDraft: boolean;
  onAddComponent: (type: 'process' | 'datastore' | 'gateway' | 'external_entity') => void;
  onAddBoundary?: () => void;
}

const ITEMS: Array<{
  type: 'process' | 'datastore' | 'gateway' | 'external_entity';
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: 'process', label: 'Process', icon: Cpu },
  { type: 'datastore', label: 'Data Store', icon: Database },
  { type: 'gateway', label: 'Gateway', icon: Radio },
  { type: 'external_entity', label: 'External', icon: Globe },
];

export function CanvasPalette({ isDraft, onAddComponent, onAddBoundary }: CanvasPaletteProps) {
  if (!isDraft) return null;

  return (
    <div
      role="toolbar"
      aria-label="DFD Element Palette"
      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 p-1.5 shadow-lg backdrop-blur-md"
    >
      {ITEMS.map(({ type, label, icon: Icon }) => (
        <button
          key={type}
          type="button"
          title={`Add ${label}`}
          onClick={() => onAddComponent(type)}
          className="flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Icon className="size-4 text-[var(--accent-primary-text)]" />
          <span>{label}</span>
        </button>
      ))}
      {onAddBoundary && (
        <>
          <div className="my-0.5 border-t border-[var(--border-subtle)]" />
          <button
            type="button"
            title="Add Trust Boundary"
            onClick={onAddBoundary}
            className="flex flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Shield className="size-4 text-[var(--sev-medium-text)]" />
            <span>Boundary</span>
          </button>
        </>
      )}
    </div>
  );
}
