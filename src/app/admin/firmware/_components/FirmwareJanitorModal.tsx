import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface FirmwareJanitorModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
}

export function FirmwareJanitorModal({
  open,
  onClose,
  onConfirm,
  loading,
}: FirmwareJanitorModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, loading]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Run Storage Janitor Cycle"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="w-full max-w-md p-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Run Storage Janitor Cycle?
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Cluster-wide disk reclamation
            </p>
          </div>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          This action will evaluate all organizations and permanently remove expired raw unpacked workspaces,
          purge orphaned storage blobs, and remove abandoned partial chunks. Compressed audit deliverables and findings
          will remain intact.
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white transition-colors flex items-center gap-1.5"
          >
            {loading && <RefreshCw size={13} className="animate-spin" />}
            Execute Now
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
