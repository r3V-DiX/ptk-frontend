'use client';

import React, { useEffect, useRef } from 'react';
import { Lock, X, AlertCircle, Loader2 } from 'lucide-react';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

interface PublishVersionModalProps {
  isOpen: boolean;
  versionNum: number;
  componentsCount?: number;
  threatsCount?: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function PublishVersionModal({
  isOpen,
  versionNum,
  componentsCount = 0,
  threatsCount = 0,
  isSubmitting,
  onClose,
  onConfirm,
}: PublishVersionModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-overlay)] p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-version-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div
        ref={modalRef}
        className={`${TS_SURFACES.modal} w-full max-w-md p-6 space-y-5 animate-in fade-in-0 zoom-in-95 duration-150`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)]">
              <Lock className="size-4" />
            </div>
            <div>
              <h2 id="publish-version-title" className={TS_TYPOGRAPHY.cardHeader}>
                Publish Version v{versionNum}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Create an immutable baseline snapshot
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-50"
            aria-label="Close publish dialog"
          >
            <X className="size-4" />
          </button>
        </div>

        {componentsCount === 0 && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300"
          >
            <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              <strong>Empty Architecture:</strong> This model currently has 0 components. You
              can still publish a baseline, but the model has no components or data flows.
            </span>
          </div>
        )}

        <div className={`${TS_SURFACES.elevated} p-4 space-y-2.5 text-xs text-[var(--text-secondary)]`}>
          <div className="flex items-start gap-2 text-[var(--text-primary)] font-medium">
            <AlertCircle className="size-4 text-[var(--status-info-text)] shrink-0 mt-0.5" />
            <span>What happens when you publish?</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-[var(--text-secondary)] leading-relaxed">
            <li>
              <strong className="text-[var(--text-primary)]">v{versionNum}</strong> will be frozen
              as an immutable audit baseline with locked components and flows.
            </li>
            <li>
              A new draft version{' '}
              <strong className="text-[var(--text-primary)]">v{versionNum + 1} (Draft)</strong> will
              be automatically created for continuous changes.
            </li>
            <li>
              Existing pentest verification evidence remains associated with this snapshot.
            </li>
          </ul>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className={TS_BUTTONS.secondary}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={TS_BUTTONS.primary}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Freezing Snapshot...</span>
              </>
            ) : (
              <>
                <Lock className="size-3.5" />
                <span>Confirm & Publish</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
