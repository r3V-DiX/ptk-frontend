'use client';

import React, { useEffect } from 'react';
import { Trash2, AlertTriangle, X, Loader2 } from 'lucide-react';

interface FirmwareConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  isPending?: boolean;
  title?: string;
  description?: string;
  itemName?: string;
  itemSubtitle?: string;
  confirmLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
}

export function FirmwareConfirmModal({
  open,
  onClose,
  onConfirm,
  isPending = false,
  title = 'Delete Firmware Asset',
  description = 'Are you sure you want to delete this firmware binary and all associated audit data? This action cannot be undone.',
  itemName,
  itemSubtitle,
  confirmLabel = 'Delete Permanently',
  variant = 'danger',
}: FirmwareConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isPending, onClose]);

  if (!open) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150 cursor-default"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 relative"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-default)] pb-4">
          <div className="flex items-center gap-3">
            <div
              className={`size-10 rounded-xl flex items-center justify-center shrink-0 border ${
                isDanger
                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              }`}
            >
              {isDanger ? <Trash2 size={20} /> : <AlertTriangle size={20} />}
            </div>
            <div>
              <h3 id="modal-title" className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                {title}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 font-mono">
                Irreversible Action Warning
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1 rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer disabled:opacity-50"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Highlight Card */}
        {itemName && (
          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] space-y-1">
            <span className="text-[10px] font-mono uppercase text-[var(--text-muted)] block font-semibold">
              Target Asset
            </span>
            <div className="font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate font-mono">
              {itemName}
            </div>
            {itemSubtitle && (
              <div className="text-[11px] font-mono text-rose-400 truncate">
                {itemSubtitle}
              </div>
            )}
          </div>
        )}

        {/* Warning Body */}
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed m-0">
          {description}
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isPending}
            onClick={onConfirm}
            className={`flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-xl text-white transition-all shadow-md cursor-pointer disabled:opacity-50 ${
              isDanger
                ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 shadow-rose-600/20'
                : 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20'
            }`}
          >
            {isPending ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <span>{confirmLabel}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
