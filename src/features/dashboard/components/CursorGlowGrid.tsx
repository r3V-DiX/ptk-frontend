'use client';
// src/features/dashboard/components/CursorGlowGrid.tsx
// Dashboard grid container: scroll-reveals every `.db-rv` card once, publishes
// the pointer position to each `.db-card` (--mx/--my) for the border glow, and
// makes `.db-mag` buttons lean toward the cursor.

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { introRemainingMs, useReducedMotion } from './dashboard-motion';

export function CursorGlowGrid({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Scroll reveal: each card plays its entrance (and everything inside it)
    // once, when it first enters the viewport.
    const cards = Array.from(el.querySelectorAll<HTMLElement>('.db-rv'));
    const timers: ReturnType<typeof setTimeout>[] = [];
    let io: IntersectionObserver | undefined;
    if (reduced || !('IntersectionObserver' in window)) {
      cards.forEach((c) => c.classList.add('is-in'));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => cards.indexOf(a.target as HTMLElement) - cards.indexOf(b.target as HTMLElement));
          const base = introRemainingMs();
          visible.forEach((e, i) => {
            io?.unobserve(e.target);
            timers.push(setTimeout(() => e.target.classList.add('is-in'), base + i * 85));
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -6% 0px' },
      );
      cards.forEach((c) => io?.observe(c));
    }

    if (reduced) return () => timers.forEach(clearTimeout);

    // Pointer effects: border glow follows the cursor; .db-mag buttons lean toward it.
    let raf = 0;
    let x = 0;
    let y = 0;
    let mag: HTMLElement | null = null;
    const resetMag = () => {
      if (mag) mag.style.translate = '';
      mag = null;
    };

    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const next = (e.target as Element).closest<HTMLElement>('.db-mag');
      if (mag !== next) resetMag();
      mag = next;
      if (mag) {
        const r = mag.getBoundingClientRect();
        mag.style.translate = `${(x - r.left - r.width / 2) * 0.16}px ${(y - r.top - r.height / 2) * 0.26}px`;
      }
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.querySelectorAll<HTMLElement>('.db-card').forEach((c) => {
          const r = c.getBoundingClientRect();
          c.style.setProperty('--mx', `${x - r.left}px`);
          c.style.setProperty('--my', `${y - r.top}px`);
        });
      });
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', resetMag);
    return () => {
      io?.disconnect();
      timers.forEach(clearTimeout);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', resetMag);
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  return (
    <div ref={ref} className={cn('db-root db-grid', className)}>
      {children}
    </div>
  );
}
