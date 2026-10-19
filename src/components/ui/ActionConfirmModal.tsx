'use client';

import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X, Lock, Loader2 } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';

interface Consequence {
  icon: 'lose' | 'gain' | 'neutral';
  text: string;
}

interface Props {
  open: boolean;
  icon?: React.ReactNode;
  title: string;
  description: React.ReactNode;
  consequences: Consequence[];
  footnote?: React.ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  onOpenChange?: (open: boolean) => void;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  infoCard?: React.ReactNode;
  children?: React.ReactNode;
  error?: React.ReactNode;
}

export default function ActionConfirmModal({
  open,
  icon,
  title,
  description,
  consequences,
  footnote,
  confirmLabel,
  cancelLabel,
  loading = false,
  onConfirm,
  onCancel,
  onOpenChange,
  badge,
  subtitle,
  infoCard,
  children,
  error,
}: Props) {
  const trapRef = useFocusTrap(open);
  const titleId = useId();
  const descId = useId();

  const handleConfirm = async () => {
    try {
      // The caller closes the dialog on success. If onConfirm throws or
      // reports an error, the dialog stays open so the error can be shown.
      await onConfirm();
    } catch {
      // Keep modal open on error; error toast is caller's responsibility
    }
  };

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
        if (onOpenChange) onOpenChange(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handler);
    };
  }, [open, loading, onCancel, onOpenChange]);

  if (!open || typeof document === 'undefined') return null;

  const handleBackdropClick = () => {
    if (!loading) {
      onCancel();
      if (onOpenChange) onOpenChange(false);
    }
  };

  const handleCloseClick = () => {
    if (!loading) {
      onCancel();
      if (onOpenChange) onOpenChange(false);
    }
  };

  return createPortal(
    <div
      role="presentation"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-[var(--bg-overlay)]"
    >
      <div
        ref={trapRef as React.Ref<HTMLDivElement>}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[640px] lg:max-w-[720px] max-h-[90vh] bg-[var(--bg-card)] rounded-[12px] border border-[var(--border-default)] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start gap-4 p-6 pb-5">
          {icon && (
            <div className="flex-shrink-0 w-10 h-10 rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-secondary)]">
              {icon}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h2 id={titleId} className="m-0 text-[17px] font-semibold leading-6 tracking-[-0.01em] text-[var(--text-primary)]">
                {title}
              </h2>
              {badge && (
                <div className="flex-shrink-0">
                  {badge}
                </div>
              )}
            </div>
            {subtitle && (
              <p className="m-0 text-xs text-[var(--text-muted)] mb-2">
                {subtitle}
              </p>
            )}
            <p id={descId} className="m-0 text-sm leading-[22px] text-[var(--text-secondary)]">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseClick}
            disabled={loading}
            className="flex-shrink-0 p-1 -mr-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] rounded-lg transition disabled:opacity-50"
            aria-label="Close"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
          {/* Info Card - Optional */}
          {infoCard && (
            <div>
              {infoCard}
            </div>
          )}

          {/* Error Display - Optional */}
          {error && (
            <div className="p-3.5 rounded-[10px] border border-[var(--status-failed-border)] bg-[var(--status-error-bg)] text-[var(--status-error)] text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
              <div className="flex-shrink-0 mt-0.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </div>
              <span className="font-semibold leading-relaxed">{error}</span>
            </div>
          )}

          {/* Custom Content - Optional */}
          {children && (
            <div>
              {children}
            </div>
          )}

          {/* Consequences */}
          <div>
            <h3 className="m-0 mb-2.5 text-sm font-semibold text-[var(--text-primary)]">What happens next?</h3>
            <ul className="list-none m-0 p-0 border border-[var(--border-default)] rounded-[10px] overflow-hidden">
              {consequences.map((item, idx) => {
                const iconClass = item.icon === 'lose'
                  ? 'text-[var(--status-error)]'
                  : item.icon === 'gain'
                    ? 'text-[var(--status-success)]'
                    : 'text-[var(--text-muted)]';
                const IconSvg = item.icon === 'lose' ? XIcon : item.icon === 'gain' ? CheckIcon : MinusIcon;

                return (
                  <li
                    key={idx}
                    className="flex items-center gap-3 px-4 py-3 text-sm text-[var(--text-primary)]"
                    style={{
                      borderTop: idx > 0 ? '1px solid var(--border-subtle)' : 'none',
                    }}
                  >
                    <IconSvg className={iconClass} />
                    {item.text}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-elevated)]">
          {footnote && (
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] px-6 py-3 border-b border-[var(--border-default)]">
              <Lock size={12} strokeWidth={2} className="flex-shrink-0" />
              <span>{footnote}</span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2 p-6 sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="h-10 px-4 text-sm font-medium rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition disabled:opacity-50 cursor-pointer order-2 sm:order-1"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-[18px] text-sm font-medium rounded-lg border border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-card)] hover:opacity-90 transition disabled:opacity-50 cursor-pointer order-1 sm:order-2 whitespace-nowrap"
            >
              {loading && <Loader2 size={13} strokeWidth={2} className="animate-spin" aria-hidden="true" />}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

// SVG Icons matching the design; color comes from the className (currentColor)
function XIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-shrink-0 ${className ?? ''}`}
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-shrink-0 ${className ?? ''}`}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function MinusIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-shrink-0 ${className ?? ''}`}
    >
      <path d="M5 12h14" />
    </svg>
  );
}
