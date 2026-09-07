'use client';

import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface FirmwareModalWrapperProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badgeLabel?: string;
  badgeVariant?: 'danger' | 'warning' | 'info' | 'primary' | 'success';
  icon?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  isPending?: boolean;
  showCloseButton?: boolean;
  className?: string;
}

const MAX_WIDTH_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
};

const BADGE_VARIANT_STYLES = {
  danger: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  info: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
  primary: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
  success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
};

const ICON_CONTAINER_STYLES = {
  danger: 'bg-rose-500/15 border-rose-500/30 text-rose-400 shadow-rose-950/40',
  warning: 'bg-amber-500/15 border-amber-500/30 text-amber-400 shadow-amber-950/40',
  info: 'bg-sky-500/15 border-sky-500/30 text-sky-400 shadow-sky-950/40',
  primary: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400 shadow-indigo-950/40',
  success: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400 shadow-emerald-950/40',
};

export function FirmwareModalWrapper({
  open,
  onClose,
  title,
  subtitle,
  badgeLabel,
  badgeVariant = 'primary',
  icon,
  children,
  maxWidth = 'md',
  isPending = false,
  showCloseButton = true,
  className = '',
}: FirmwareModalWrapperProps) {
  const [mounted, setMounted] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard navigation (ESC to close) and body scroll lock
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPending) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, isPending, onClose]);

  if (!open || !mounted) return null;

  const modalContent = (
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-150 cursor-default"
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="firmware-modal-title"
        className={`w-full ${MAX_WIDTH_MAP[maxWidth]} rounded-3xl bg-[var(--bg-card)] border border-[var(--border-strong)] p-6 sm:p-7 shadow-2xl shadow-black/80 space-y-5 animate-in zoom-in-95 duration-150 relative text-[var(--text-primary)] ${className}`}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-strong)',
        }}
      >
        {/* ── Top Header ─────────────────────────────────────────────── */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-default)] pb-4.5">
          <div className="flex items-center gap-3.5 min-w-0">
            {icon && (
              <div
                className={`size-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-md ${ICON_CONTAINER_STYLES[badgeVariant]}`}
              >
                {icon}
              </div>
            )}

            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="firmware-modal-title"
                  className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 leading-tight truncate"
                >
                  {title}
                </h2>
                {badgeLabel && (
                  <span
                    className={`inline-flex items-center text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${BADGE_VARIANT_STYLES[badgeVariant]}`}
                  >
                    {badgeLabel}
                  </span>
                )}
              </div>

              {subtitle && (
                <p className="text-xs text-[var(--text-muted)] font-mono m-0 leading-tight truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {showCloseButton && (
            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              <span className="hidden sm:inline-block text-[10px] font-mono text-[var(--text-muted)] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                ESC
              </span>
              <button
                type="button"
                disabled={isPending}
                onClick={onClose}
                className="size-8 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer disabled:opacity-40"
                aria-label="Close dialog"
                title="Close (Esc)"
              >
                <X size={17} />
              </button>
            </div>
          )}
        </div>

        {/* ── Modal Children Body ───────────────────────────────────── */}
        <div className="space-y-4">
          {children}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}
