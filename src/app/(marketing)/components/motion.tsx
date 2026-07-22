'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

// ── Intersection-observer hook ────────────────────────────────────────────────
export function useInView(options?: IntersectionObserverInit) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold: 0.15, ...options },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return { ref, inView };
}

// ── Counting number animation ─────────────────────────────────────────────────
export function useCounter(target: number, duration = 1400, inView = false) {
  const [count, setCount] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (!inView || started.current) return;
    started.current = true;

    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [inView, target, duration]);

  return count;
}

// ── FadeUp wrapper ─────────────────────────────────────────────────────────────
export function FadeUp({
  children,
  delay = 0,
  className,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { ref, inView } = useInView();

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(20px)',
        transition: `opacity 0.55s ease ${delay}ms, transform 0.55s ease ${delay}ms`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ── Typing animation hook ─────────────────────────────────────────────────────
export function useTyping(text: string, speed = 28, inView = false, startDelay = 0) {
  const [displayed, setDisplayed] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (!inView || started.current) return;
    started.current = true;
    let i = 0;
    const start = () => {
      const tick = setInterval(() => {
        i++;
        setDisplayed(text.slice(0, i));
        if (i >= text.length) clearInterval(tick);
      }, speed);
    };
    if (startDelay > 0) {
      const t = setTimeout(start, startDelay);
      return () => clearTimeout(t);
    }
    start();
  }, [inView, text, speed, startDelay]);

  return displayed;
}

// ── Cursor spotlight — indigo glow follows the mouse ─────────────────────────
export function CursorSpotlight() {
  const ref = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: -999, y: -999 });
  const raf = useRef<number>(0);

  useEffect(() => {
    const move = (e: MouseEvent) => { pos.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener('mousemove', move, { passive: true });

    const tick = () => {
      if (ref.current) {
        ref.current.style.transform =
          `translate(${pos.current.x - 300}px, ${pos.current.y - 300}px)`;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', move);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, zIndex: 0,
      width: 600, height: 600, borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(99,102,241,0.10) 0%, rgba(99,102,241,0.04) 40%, transparent 70%)',
      pointerEvents: 'none', willChange: 'transform',
    }} ref={ref} />
  );
}

// ── useTilt — 3D card tilt tracking cursor inside the card ───────────────────
export function useTilt(maxDeg = 6) {
  const ref = useRef<HTMLDivElement>(null);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = (e.clientX - left) / width  - 0.5;   // -0.5 … 0.5
    const y = (e.clientY - top)  / height - 0.5;
    el.style.transform = `perspective(600px) rotateY(${x * maxDeg * 2}deg) rotateX(${-y * maxDeg * 2}deg) translateY(-3px)`;
  }, [maxDeg]);

  const onMouseLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'perspective(600px) rotateY(0deg) rotateX(0deg) translateY(0)';
  }, []);

  return { ref, onMouseMove, onMouseLeave };
}

// ── StaggerChildren — wraps a list and staggers each child ────────────────────
export function StaggerChildren({
  children,
  stagger = 80,
  style,
  className,
}: {
  children: React.ReactNode;
  stagger?: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  const { ref, inView } = useInView();
  const items = Array.isArray(children) ? children : [children];

  return (
    <div ref={ref} style={style} className={className}>
      {items.map((child, i) => (
        <div
          key={i}
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? 'translateY(0)' : 'translateY(16px)',
            transition: `opacity 0.5s ease ${i * stagger}ms, transform 0.5s ease ${i * stagger}ms`,
            display: 'flex', flexDirection: 'column',
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
