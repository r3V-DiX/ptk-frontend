'use client';
// src/features/targets/components/overview/ChartDialog.tsx
// Centered dialog with a blurred backdrop for the expanded chart views. Same pattern as TargetDetailsDialog:
// ref-counted scroll lock, focus trap (focus returns to the opener), Esc to close, 220ms exit before unmount.

import { useCallback, useId, useState, type AnimationEvent, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useScrollLock } from '@/hooks/use-scroll-lock';

interface ChartDialogProps {
    title: string;
    subtitle?: string;
    onClose: () => void;
    children: ReactNode;
}

export function ChartDialog({ title, subtitle, onClose, children }: ChartDialogProps) {
    const reduce = useReducedMotion();
    const [closing, setClosing] = useState(false);
    const titleId = useId();
    const trapRef = useFocusTrap(true);
    useScrollLock(true);

    const requestClose = useCallback(() => {
        if (reduce) onClose();
        else setClosing(true);
    }, [reduce, onClose]);

    const handleAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
        if (closing && e.target === e.currentTarget) onClose();
    };
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            requestClose();
        }
    };

    return createPortal(
        <div
            data-closing={closing}
            onAnimationEnd={handleAnimationEnd}
            onKeyDown={handleKeyDown}
            onMouseDown={e => { if (e.target === e.currentTarget) requestClose(); }}
            style={{ zIndex: 'var(--z-dialog)' }}
            className="ptk-td-scrim fixed inset-0 grid place-items-center bg-black/40 p-4 sm:p-5"
        >
            <div
                ref={trapRef as RefObject<HTMLDivElement>}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className="ptk-td-panel flex max-h-[90vh] w-full max-w-[860px] flex-col overflow-hidden rounded-[24px] border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl outline-none"
            >
                <header className="flex items-center justify-between gap-3 px-[26px] pb-3.5 pt-[22px]">
                    <div className="min-w-0">
                        <h3 id={titleId} className="m-0 truncate text-[19px] font-bold tracking-tight text-[var(--text-primary)]">{title}</h3>
                        {subtitle && <p className="m-0 truncate text-[13px] text-[var(--text-muted)]">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={requestClose}
                        aria-label="Close"
                        className="ovw-press grid size-9 shrink-0 cursor-pointer place-items-center rounded-[11px] border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                        <X size={16} aria-hidden="true" />
                    </button>
                </header>
                <div className="overflow-y-auto px-[26px] pb-[26px]">{children}</div>
            </div>
        </div>,
        document.body,
    );
}
