'use client';
// src/features/reports/components/studio/ResizeHandle.tsx
// Draggable divider for resizable panel layouts.

import React, { useRef, useCallback } from 'react';

interface Props {
    onResize: (delta: number) => void;
    direction?: 'horizontal';
    minSize?: number;
    maxSize?: number;
}

export function ResizeHandle({ onResize }: Props) {
    const isDragging = useRef(false);
    const startX = useRef(0);

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        isDragging.current = true;
        startX.current = e.clientX;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';

        const onMouseMove = (ev: MouseEvent) => {
            if (!isDragging.current) return;
            const delta = ev.clientX - startX.current;
            startX.current = ev.clientX;
            onResize(delta);
        };

        const onMouseUp = () => {
            isDragging.current = false;
            document.body.style.cursor = '';
            document.body.style.userSelect = '';
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    }, [onResize]);

    return (
        <div
            onMouseDown={handleMouseDown}
            role="separator"
            aria-orientation="vertical"
            tabIndex={0}
            style={{
                width: 4, flexShrink: 0, cursor: 'col-resize',
                backgroundColor: 'var(--border-default)',
                transition: 'background-color 120ms ease',
                position: 'relative',
            }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--accent-primary)'; }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'var(--border-default)'; }}
        >
            {/* Visual grip dots */}
            <div style={{
                position: 'absolute', top: '50%', left: '50%',
                transform: 'translate(-50%, -50%)',
                display: 'flex', flexDirection: 'column', gap: 3,
                pointerEvents: 'none',
            }}>
                {[0, 1, 2].map(i => (
                    <div key={i} style={{ width: 3, height: 3, borderRadius: '50%', backgroundColor: 'var(--border-strong)' }} />
                ))}
            </div>
        </div>
    );
}
