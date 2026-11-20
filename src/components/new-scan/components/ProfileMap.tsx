// Path: src/components/new-scan/components/ProfileMap.tsx
// Exact Profile Pipeline SVG Map Implementation matching Step 1 ScopeMap design language

'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

export interface ProfileMapModule {
  id: string;
  label: string;
  code: string;
  cat: 'Recon' | 'Web App' | 'Network' | 'Crypto & Email';
  color: string;
}

export interface ProfileMapProps {
  modules: ProfileMapModule[];
  status: 'ready' | 'empty';
  isScheduled: boolean;
  isCustomized?: boolean;
  profileName?: string;
}

const CX = 180;
const CY = 118;
const RX = 140;
const RY = 84;
const MAXN = 10;

interface NodePhysics {
  k: string;
  label: string;
  code: string;
  color: string;
  more: boolean;
  x: number;
  y: number;
  tx: number;
  ty: number;
  s: number;
  ts: number;
  ph: number;
  dead: boolean;
}

export function ProfileMap({
  modules,
  status,
  isScheduled,
  isCustomized,
  profileName = 'Quick',
}: ProfileMapProps) {
  const counterRef = useRef<SVGTextElement | null>(null);
  const prevCountRef = useRef<number>(0);
  const countRafRef = useRef<number>(0);

  const nodesMapRef = useRef<Map<string, NodePhysics>>(new Map());
  const rafRef = useRef<number>(0);
  const pingRef = useRef<SVGCircleElement | null>(null);
  const prevStatusRef = useRef<string>(status);

  // Ping ring trigger on ready state transition
  useEffect(() => {
    if (status === 'ready' && prevStatusRef.current !== 'ready') {
      const pingEl = pingRef.current;
      if (pingEl) {
        pingEl.classList.remove('go');
        void pingEl.getBoundingClientRect();
        pingEl.classList.add('go');
      }
    }
    prevStatusRef.current = status;
  }, [status]);

  // Smooth count-up for central hub count
  useEffect(() => {
    const to = modules.length;
    const from = prevCountRef.current;
    if (from === to) return;

    const el = counterRef.current;
    if (!el) return;

    cancelAnimationFrame(countRafRef.current);
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      el.textContent = String(to);
      prevCountRef.current = to;
      return;
    }

    const t0 = performance.now();
    const duration = 500;

    const animateCount = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      const current = Math.round(from + (to - from) * ease);
      el.textContent = String(current);
      if (p < 1) {
        countRafRef.current = requestAnimationFrame(animateCount);
      } else {
        prevCountRef.current = to;
      }
    };

    countRafRef.current = requestAnimationFrame(animateCount);

    return () => {
      cancelAnimationFrame(countRafRef.current);
    };
  }, [modules.length]);

  // Node physics and SVG elements lifecycle
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodes = nodesMapRef.current;

    let displayList: { k: string; label: string; code: string; color: string; more?: boolean }[] = [];
    if (modules.length > MAXN) {
      displayList = modules.slice(0, MAXN - 1).map((m) => ({
        k: m.id,
        label: m.label,
        code: m.code,
        color: m.color,
      }));
      displayList.push({
        k: '__more',
        label: `${modules.length - (MAXN - 1)} more`,
        code: `+${modules.length - (MAXN - 1)}`,
        color: 'var(--brand)',
        more: true,
      });
    } else {
      displayList = modules.slice(0, MAXN).map((m) => ({
        k: m.id,
        label: m.label,
        code: m.code,
        color: m.color,
      }));
    }

    const m = displayList.length;
    const activeKeys = new Set(displayList.map((x) => x.k));

    nodes.forEach((node, key) => {
      if (!activeKeys.has(key)) {
        node.ts = 0;
        node.dead = true;
      }
    });

    displayList.forEach((it, i) => {
      let node = nodes.get(it.k);
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / (m || 1) + (m % 2 === 0 ? Math.PI / m : 0);
      const tx = CX + RX * Math.cos(angle);
      const ty = CY + RY * Math.sin(angle);

      if (!node) {
        node = {
          k: it.k,
          label: it.label,
          code: it.code,
          color: it.color,
          more: !!it.more,
          x: CX,
          y: CY,
          tx,
          ty,
          s: prefersReduced ? 1 : 0,
          ts: 1,
          ph: Math.random(),
          dead: false,
        };
        nodes.set(it.k, node);
      } else {
        node.dead = false;
        node.ts = 1;
        node.tx = tx;
        node.ty = ty;
        node.label = it.label;
        node.code = it.code;
        node.color = it.color;
        node.more = !!it.more;
      }
    });

    const isPulseActive = status === 'ready' && !prefersReduced;

    const tick = (ts: number) => {
      let busy = false;
      const k = prefersReduced ? 1 : 0.16;

      nodes.forEach((node, key) => {
        node.x += (node.tx - node.x) * k;
        node.y += (node.ty - node.y) * k;
        node.s += (node.ts - node.s) * (prefersReduced ? 1 : 0.18);

        if (
          Math.abs(node.tx - node.x) > 0.15 ||
          Math.abs(node.ty - node.y) > 0.15 ||
          Math.abs(node.ts - node.s) > 0.01
        ) {
          busy = true;
        } else {
          node.x = node.tx;
          node.y = node.ty;
          node.s = node.ts;
        }

        const nodeGroup = document.getElementById(`pm-nd-${key}`);
        const lineEl = document.getElementById(`pm-ln-${key}`);
        const pulseEl = document.getElementById(`pm-pl-${key}`);

        if (nodeGroup) {
          nodeGroup.setAttribute(
            'transform',
            `translate(${node.x.toFixed(2)} ${node.y.toFixed(2)}) scale(${Math.max(node.s, 0.001).toFixed(3)})`
          );
        }
        if (lineEl) {
          lineEl.setAttribute('x2', node.x.toFixed(2));
          lineEl.setAttribute('y2', node.y.toFixed(2));
          lineEl.style.opacity = String(Math.min(1, node.s) * 0.4);
        }
        if (pulseEl) {
          if (isPulseActive && !node.more && !node.dead) {
            const t = (ts / 2200 + node.ph) % 1;
            pulseEl.setAttribute('cx', (CX + (node.x - CX) * t).toFixed(2));
            pulseEl.setAttribute('cy', (CY + (node.y - CY) * t).toFixed(2));
            pulseEl.style.opacity = (Math.sin(Math.PI * t) * 0.9).toFixed(2);
          } else {
            pulseEl.style.opacity = '0';
          }
        }

        if (node.dead && node.s < 0.03) {
          nodes.delete(key);
        }
      });

      if (busy || (isPulseActive && nodes.size > 0)) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [modules, status]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (countRafRef.current) cancelAnimationFrame(countRafRef.current);
    };
  }, []);

  const isReady = status === 'ready';
  const mCount = modules.length;
  const isMany = mCount > 6;
  // Benchmarked against 8 baseline modules for full circle progress
  const pct = isReady ? Math.min(1, Math.max(0.2, mCount / 8)) : 0;
  const strokeDash = `${(pct * 282.7).toFixed(1)} 283`;

  const renderedItems: {
    k: string;
    label: string;
    code: string;
    color: string;
    more?: boolean;
  }[] = [];

  if (modules.length > MAXN) {
    modules.slice(0, MAXN - 1).forEach((m) => {
      renderedItems.push({ k: m.id, label: m.label, code: m.code, color: m.color });
    });
    renderedItems.push({
      k: '__more',
      label: `${modules.length - (MAXN - 1)} more`,
      code: `+${modules.length - (MAXN - 1)}`,
      color: 'var(--brand)',
      more: true,
    });
  } else {
    modules.slice(0, MAXN).forEach((m) => {
      renderedItems.push({ k: m.id, label: m.label, code: m.code, color: m.color });
    });
  }

  return (
    <div className="map" id="mapw">
      <span className="mt">Module pipeline</span>

      {isCustomized ? (
        <span className="mchip on" style={{ color: 'var(--brand)', background: 'var(--soft)' }}>
          <svg className="ico" viewBox="0 0 24 24">
            <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          Customized
        </span>
      ) : (
        <span className={cn('mchip', isScheduled && 'on')} id="mchip">
          <svg className="ico" viewBox="0 0 24 24">
            <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
          </svg>
          Recurring
        </span>
      )}

      <svg
        id="map"
        className={cn(isMany && 'many', isReady && 'vd', isScheduled && 'sch')}
        viewBox="0 0 360 236"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <ellipse className="rg" cx={CX} cy={CY} rx={88} ry={53} />
        <ellipse className="rg" cx={CX} cy={CY} rx={140} ry={84} />
        <ellipse className="lp" cx={CX} cy={CY} rx={154} ry={98} />

        <g className="sweep">
          <path d={`M${CX} ${CY} L${CX} 34 A84 84 0 0 1 253 76 Z`} />
        </g>

        <g id="lines">
          {renderedItems.map((it) => (
            <line
              key={`pm-ln-${it.k}`}
              id={`pm-ln-${it.k}`}
              className="ln"
              x1={CX}
              y1={CY}
              x2={CX}
              y2={CY}
            />
          ))}
        </g>

        <g id="pulses">
          {renderedItems.map((it) => (
            <circle
              key={`pm-pl-${it.k}`}
              id={`pm-pl-${it.k}`}
              className="pl"
              r={2.4}
              cx={CX}
              cy={CY}
              style={{ opacity: 0 }}
            />
          ))}
        </g>

        <circle className="hubc" cx={CX} cy={CY} r={38} />
        <circle className="hrt" cx={CX} cy={CY} r={45} />
        <circle
          className="hr"
          id="hr"
          cx={CX}
          cy={CY}
          r={45}
          style={{ strokeDasharray: strokeDash }}
        />

        <text
          ref={counterRef}
          className="hc"
          id="hc"
          x={CX}
          y={CY - 2}
          dominantBaseline="central"
        >
          {mCount}
        </text>
        <text className="hl" x={CX} y={CY + 18}>
          MODULES
        </text>

        <circle ref={pingRef} className="ping" cx={CX} cy={CY} r={45} />

        <g id="nodes">
          {renderedItems.map((it) => (
            <g
              key={`pm-nd-${it.k}`}
              id={`pm-nd-${it.k}`}
              className={cn('nd', it.more && 'more')}
              transform={`translate(${CX} ${CY}) scale(0.001)`}
            >
              <circle
                className="nc"
                r={13}
                style={{ fill: it.color }}
              />
              <text className="nt">{it.code}</text>
              <text className="nl" y={22}>
                {it.label}
              </text>
            </g>
          ))}
        </g>
      </svg>

      <div className={cn('mempty', mCount > 0 && 'off')} id="mempty">
        <span>No modules enabled. Select at least 1 module to configure pipeline.</span>
      </div>
    </div>
  );
}

export default ProfileMap;
