'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X, Loader2, AlertTriangle } from 'lucide-react';

interface AnnouncementDeleteModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isPending: boolean;
  title: string;
}

export function AnnouncementDeleteModal({
  open,
  onClose,
  onConfirm,
  isPending,
  title,
}: AnnouncementDeleteModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, isPending, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 backdrop-blur-md animate-fadeIn"
      style={{ backgroundColor: 'var(--bg-overlay)' }}
      onClick={() => !isPending && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-announcement-title"
        className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 space-y-5 animate-scaleUp"
        style={{ boxShadow: 'var(--shadow-modal)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--sev-critical-bg)',
                borderColor: 'var(--sev-critical-border)',
                color: 'var(--sev-critical-text)',
              }}
              aria-hidden="true"
            >
              <Trash2 size={18} />
            </div>
            <div>
              <h3 id="delete-announcement-title" className="text-sm font-bold text-[var(--text-primary)]">
                Delete Announcement
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Permanent record deletion from broadcast history.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isPending}
            aria-label="Close delete announcement dialog"
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] cursor-pointer disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Warning Body */}
        <div
          className="p-4 rounded-xl border space-y-2 text-xs"
          style={{
            backgroundColor: 'var(--sev-critical-bg)',
            borderColor: 'var(--sev-critical-border)',
          }}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            Are you sure you want to permanently delete this broadcast record?
          </p>
          <p
            className="text-[11px] font-bold truncate"
            style={{
              fontFamily: 'var(--font-mono)',
              color: 'var(--sev-critical-text)',
            }}
          >
            &ldquo;{title}&rdquo;
          </p>
          <div className="flex items-center gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
            <AlertTriangle
              size={13}
              className="shrink-0"
              style={{ color: 'var(--sev-medium)' }}
              aria-hidden="true"
            />
            <span>This action cannot be undone and will purge all telemetry metrics.</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className="flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sev-critical)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--sev-critical)',
              color: 'var(--text-inverse)',
            }}
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Deleting…
              </>
            ) : (
              'Delete Announcement'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
