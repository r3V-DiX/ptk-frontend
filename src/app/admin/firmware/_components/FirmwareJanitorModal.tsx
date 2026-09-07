// Path: src/app/admin/firmware/_components/FirmwareJanitorModal.tsx
'use client';

import React from 'react';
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
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-md p-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl space-y-4">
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
    </div>
  );
}
