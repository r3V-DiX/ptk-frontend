'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';
import type { ThreatModelListItem } from '../types/threatStudio';
import { TS_BUTTONS, TS_SURFACES, TS_TYPOGRAPHY } from '../constants/theme';

interface DeleteThreatModelModalProps {
  model: ThreatModelListItem | null;
  open: boolean;
  isDeleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteThreatModelModal({
  model,
  open,
  isDeleting,
  error,
  onClose,
  onConfirm,
}: DeleteThreatModelModalProps) {
  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDeleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isDeleting, onClose]);

  if (!open || !model) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-threat-model-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => !isDeleting && onClose()}
      />

      {/* Modal Dialog */}
      <div
        className={`${TS_SURFACES.modal} relative z-10 w-full max-w-md p-6 animate-in fade-in-0 zoom-in-95`}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)]">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <h3
                id="delete-threat-model-title"
                className="text-base font-bold text-[var(--text-primary)]"
              >
                Delete Threat Model
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Permanent architecture removal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mt-4 rounded-lg border border-[var(--sev-critical-border)] bg-[var(--sev-critical-bg)] p-3 text-xs text-[var(--sev-critical-text)]">
            {error}
          </div>
        )}

        <div className="mt-4 text-sm text-[var(--text-secondary)] leading-relaxed">
          Are you sure you want to delete{' '}
          <strong className="text-[var(--text-primary)] font-semibold">
            {model.name}
          </strong>
          ?
          <div className="mt-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-muted)]">
            This will permanently remove all components (
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {model.components_count}
            </span>
            ), data flows, trust boundaries, and STRIDE threats (
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {model.threats_count}
            </span>
            ). This action cannot be undone.
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className={TS_BUTTONS.secondary}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className={TS_BUTTONS.danger}
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="size-3.5" />
                Delete Model
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
