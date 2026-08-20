// src/components/new-scan/components/ActionBar.tsx
'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, Play, Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ActionBarProps {
  onBack?:       () => void;
  onNext:        () => void;
  nextLabel:     string;
  nextDisabled?: boolean;
  loading?:      boolean;
}

export default function ActionBar({ onBack, onNext, nextLabel, nextDisabled, loading }: ActionBarProps) {
  const isLaunch = nextLabel === 'Launch Scan' || nextLabel === 'Deploy Schedule' || nextLabel === 'Launching...' || nextLabel === 'Review & Launch';

  return (
    <div className="h-14 shrink-0 flex items-center justify-between px-6 md:px-8 border-t border-border bg-card">
      {/* Back button */}
      <div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-text-secondary hover:border-border-strong hover:bg-surface-2 hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={13} />
            Back
          </button>
        )}
      </div>

      {/* Next / Launch button */}
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        className={cn(
          'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all shadow-xs',
          nextDisabled
            ? 'border border-border bg-surface-2 text-text-disabled cursor-not-allowed opacity-60'
            : 'border border-transparent bg-primary text-text-inverse hover:brightness-110 active:scale-[0.98]'
        )}
      >
        {loading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : isLaunch ? (
          <Play size={12} fill="currentColor" />
        ) : null}
        <span>{nextLabel}</span>
        {!loading && !isLaunch && <ArrowRight size={13} />}
      </button>
    </div>
  );
}

