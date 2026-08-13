// src/lib/dialog/DialogProvider.tsx
// F1 Global Providers — Dialogs. A global, LIFO-stacked modal registry.
// Instead of every modal managing its own portal, focus trap, scroll lock,
// Escape handling, and z-index, a consumer just calls:
//
//   const dialog = useDialog();
//   dialog.open(<MyForm/>, { title: 'Edit target', width: 560 });
//
// The provider renders each open dialog in a portal with:
//   - focus trap (reuses useFocusTrap) + focus restore on close
//   - Escape / backdrop dismiss (both opt-out per dialog)
//   - body scroll lock (nesting-safe)
//   - canonical z-index (--z-backdrop scrim, --z-dialog surface)
//   - WCAG dialog semantics (role="dialog", aria-modal, labelled/described)
'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface DialogOptions {
  /** Rendered by the provider as the dialog heading (optional — pass full custom content otherwise). */
  title?: string;
  description?: string;
  /** Close the dialog on Escape (default true). */
  closeOnEscape?: boolean;
  /** Close the dialog on backdrop click (default true). */
  closeOnBackdrop?: boolean;
  /** Hide the provider's close (X) button. */
  dismissable?: boolean;
  /** Dialog width — number (px) or CSS string. Default 480. */
  width?: number | string;
}

interface DialogInstance {
  id: string;
  content: ReactNode;
  options: DialogOptions;
}

interface DialogContextValue {
  open: (content: ReactNode, options?: DialogOptions) => void;
  /** Close the top-most dialog. */
  close: () => void;
  /** Close every open dialog. */
  closeAll: () => void;
  /** Number of dialogs currently open. */
  count: number;
}

const DialogContext = createContext<DialogContextValue>({
  open: () => {},
  close: () => {},
  closeAll: () => {},
  count: 0,
});

// ── Surface (per dialog) ──────────────────────────────────────────────────────

interface DialogSurfaceProps {
  dialog: DialogInstance;
  isTop: boolean;
  onClose: () => void;
}

function DialogSurface({ dialog, isTop, onClose }: DialogSurfaceProps) {
  const trapRef = useFocusTrap(true);
  const { options } = dialog;
  const titleId = `ptk-dialog-title-${dialog.id}`;
  const descId  = `ptk-dialog-desc-${dialog.id}`;

  // Escape dismisses only the top dialog.
  useEffect(() => {
    if (!isTop) return;
    if (options.closeOnEscape === false) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [isTop, options.closeOnEscape, onClose]);

  const width = options.width ?? 480;
  const widthStyle = typeof width === 'number' ? `${width}px` : width;

  return createPortal(
    <div className="ptk-dialog-layer">
      <div
        className="ptk-dialog-layer__backdrop ptk-backdrop-in"
        aria-hidden="true"
        onClick={() => {
          if (options.closeOnBackdrop !== false) onClose();
        }}
      />
      <div
        ref={trapRef as React.RefObject<HTMLDivElement>}
        className="ptk-dialog ptk-modal-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby={options.title ? titleId : undefined}
        aria-describedby={options.description ? descId : undefined}
        tabIndex={-1}
        style={{ '--dialog-width': widthStyle } as CSSProperties}
      >
        {options.dismissable !== false && (
          <button type="button" className="ptk-dialog__close" onClick={onClose} aria-label="Close dialog">
            <X size={16} aria-hidden="true" />
          </button>
        )}
        {options.title && (
          <div className="ptk-dialog__header">
            <h2 id={titleId} className="ptk-dialog__title">{options.title}</h2>
            {options.description && <p id={descId} className="ptk-dialog__desc">{options.description}</p>}
          </div>
        )}
        <div className="ptk-dialog__body">{dialog.content}</div>
      </div>
    </div>,
    document.body,
  );
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialogs, setDialogs] = useState<DialogInstance[]>([]);
  const idRef = useRef(0);
  const lockActiveRef = useRef(false);

  const open = useCallback((content: ReactNode, options: DialogOptions = {}) => {
    idRef.current += 1;
    setDialogs((prev) => [...prev, { id: `d-${idRef.current}`, content, options }]);
  }, []);

  const close = useCallback(() => {
    setDialogs((prev) => prev.slice(0, -1));
  }, []);

  const closeAll = useCallback(() => {
    setDialogs([]);
  }, []);

  // Nesting-safe body scroll lock: apply on 0→n, release on n→0.
  useEffect(() => {
    if (dialogs.length > 0 && !lockActiveRef.current) {
      document.body.style.overflow = 'hidden';
      lockActiveRef.current = true;
    } else if (dialogs.length === 0 && lockActiveRef.current) {
      document.body.style.overflow = '';
      lockActiveRef.current = false;
    }
  }, [dialogs.length]);

  const value = useMemo<DialogContextValue>(
    () => ({ open, close, closeAll, count: dialogs.length }),
    [open, close, closeAll, dialogs.length],
  );

  return (
    <DialogContext.Provider value={value}>
      {children}
      {dialogs.map((dialog, index) => (
        <DialogSurface
          key={dialog.id}
          dialog={dialog}
          isTop={index === dialogs.length - 1}
          onClose={close}
        />
      ))}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  return useContext(DialogContext);
}
