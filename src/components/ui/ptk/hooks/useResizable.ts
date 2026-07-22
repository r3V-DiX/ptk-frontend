'use client';
// src/components/ui/ptk/hooks/useResizable.ts
// Hook for mouse-drag panel resizing.
// Returns a ref to attach to the handle and the current size.

import { useState, useCallback, useRef } from 'react';

interface UseResizableOptions {
  initial: number;
  min: number;
  max: number;
  direction?: 'right' | 'left';
  onResize?: (size: number) => void;
}

export function useResizable({
  initial,
  min,
  max,
  direction = 'right',
  onResize,
}: UseResizableOptions) {
  const [size, setSize] = useState(initial);
  const dragging = useRef(false);
  const startX = useRef(0);
  const startSize = useRef(initial);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;
    startX.current = e.clientX;
    startSize.current = size;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      const delta = direction === 'right'
        ? ev.clientX - startX.current
        : startX.current - ev.clientX;
      const next = Math.max(min, Math.min(max, startSize.current + delta));
      setSize(next);
      onResize?.(next);
    };

    const onMouseUp = () => {
      dragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [size, min, max, direction, onResize]);

  const reset = useCallback(() => setSize(initial), [initial]);

  return { size, setSize, onMouseDown, reset };
}
