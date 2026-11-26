'use client';

import { useCallback, useId, useState, type AnimationEvent, type KeyboardEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import {
    DetailsFooter,
    DetailsHero,
    DetailsStats,
    NextStepCard,
    SeverityBreakdown,
    getDetailsModel,
} from '@/components/targets/TargetDetailsSections';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useScrollLock } from '@/hooks/use-scroll-lock';

export default function TargetDetailsDialog({
    target,
    onClose,
    onDelete,
}: {
    target: ApiTarget;
    onClose: () => void;
    onDelete: (id: string) => void;
}) {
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

    const model = getDetailsModel(target);

    return createPortal(
        <div
            data-closing={closing}
            onAnimationEnd={handleAnimationEnd}
            onKeyDown={handleKeyDown}
            onMouseDown={e => { if (e.target === e.currentTarget) requestClose(); }}
            style={{ zIndex: 'var(--z-dialog)' }}
            className="ptk-td-scrim fixed inset-0 grid place-items-end sm:place-items-center sm:p-5 bg-black/40"
        >
            <div
                ref={trapRef as RefObject<HTMLDivElement>}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className="ptk-td-panel w-full sm:max-w-[780px] max-h-[92vh] sm:max-h-[min(90vh,800px)] flex flex-col overflow-hidden rounded-t-[22px] sm:rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xl outline-none"
            >
                <DetailsHero target={target} model={model} titleId={titleId} onClose={requestClose} />
                <div className="ptk-td-body flex-1 overflow-y-auto">
                    <DetailsStats target={target} model={model} />
                    <div className="ptk-td-cols grid">
                        <SeverityBreakdown model={model} />
                        <NextStepCard step={model.step} />
                    </div>
                </div>
                <DetailsFooter target={target} onDelete={onDelete} />
            </div>
        </div>,
        document.body,
    );
}
