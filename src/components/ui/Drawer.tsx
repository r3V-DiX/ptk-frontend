'use client';

/**
 * src/components/ui/Drawer.tsx
 *
 * Right slide-over drawer primitive for deep item inspection (Findings, Scan logs).
 * Includes WAI-ARIA role="dialog", focus trapping, Escape listener, and backdrop blur.
 */

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  footer?: React.ReactNode;
  /**
   * When true, clicking the backdrop does not close the drawer.
   * Use for forms where accidental dismissal would silently discard user input.
   * Escape and the ✕ close button remain active.
   */
  preventBackdropClose?: boolean;
}

const SIZE_MAP = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  size = 'lg',
  className,
  footer,
  preventBackdropClose = false,
}: DrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previouslyFocusedElement.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    // Lock body scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Auto focus drawer container
    requestAnimationFrame(() => {
      drawerRef.current?.focus();
    });

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previouslyFocusedElement.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  if (typeof document === 'undefined') return null;

  return createPortal(
    // z-[600] matches --z-dialog (600) in foundation-tokens.css, placing the drawer
    // above the app shell sidebar (--z-sidebar: 300) and TopNav (z-30/z-50).
    <div className="fixed inset-0 z-[600] flex justify-end">
      {/* Backdrop — click-to-close is suppressed when preventBackdropClose is true */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={preventBackdropClose ? undefined : onClose}
        aria-hidden="true"
      />

      {/* Drawer surface */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : 'Details drawer'}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex h-full w-full flex-col border-l border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl transition-transform duration-200 ease-out focus:outline-none',
          SIZE_MAP[size],
          className
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-[var(--border-default)] p-4 sm:px-6">
          <div className="flex min-w-0 flex-col gap-0.5">
            {title && <h2 className="text-base font-bold tracking-tight text-foreground">{title}</h2>}
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-hover)] text-muted-foreground transition hover:border-[var(--border-strong)] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</div>

        {/* Optional footer */}
        {footer && (
          <div className="shrink-0 border-t border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

export default Drawer;
