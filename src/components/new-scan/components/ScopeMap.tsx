// Path: src/components/new-scan/components/ScopeMap.tsx
// Exact Scope Map SVG Implementation matching pentoolkit-target-scope.html

'use client';

import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

export interface ScopeMapItem {
  k: string;
  v: string;
  t: 'Domain' | 'IP' | 'CIDR' | 'URL' | null;
}

export interface ScopeMapProps {
  items: ScopeMapItem[];
  status: 'empty' | 'validating' | 'ready' | 'error' | 'need2';
  isValidating: boolean;
  isScheduled: boolean;
  totalCount: number;
  validRatio: number;
}

const CX = 180;
const CY = 118;
const RX = 140;
const RY = 84;
const MAXN = 12;

const TY = ['Domain', 'IP', 'CIDR', 'URL'];
const NO = [1, 0.86, 0.72, 0.6];
const LT: Record<string, string> = { Domain: 'D', IP: 'IP', CIDR: 'C', URL: 'U' };

interface NodePhysics {
  k: string;
  v: string;
  t: string | null;
  more: boolean;
  bad: boolean;
  x: number;
  y: number;
  tx: number;
  ty: number;
  s: number;
  ts: number;
  ph: number;
  dead: boolean;
}

export function ScopeMap({
  items,
  status,
  isValidating,
  isScheduled,
  totalCount,
  validRatio,
}: ScopeMapProps) {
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
    const to = totalCount;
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
    const duration = 600;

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
  }, [totalCount]);

  // Node physics and SVG elements lifecycle
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodes = nodesMapRef.current;

    let displayList: { k: string; v: string; t: string | null; more?: boolean }[] = [];
    if (items.length > MAXN) {
      displayList = items.slice(0, MAXN - 1).map((i) => ({ k: i.k, v: i.v, t: i.t }));
      displayList.push({
        k: '__more',
        v: `+${items.length - (MAXN - 1)}`,
        t: null,
        more: true,
      });
    } else {
      displayList = items.slice(0, MAXN).map((i) => ({ k: i.k, v: i.v, t: i.t }));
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
          v: it.v,
          t: it.t,
          more: !!it.more,
          bad: !it.more && !it.t,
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
        node.v = it.v;
        node.t = it.t;
        node.more = !!it.more;
        node.bad = !it.more && !it.t;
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

        const nodeGroup = document.getElementById(`nd-${key}`);
        const lineEl = document.getElementById(`ln-${key}`);
        const pulseEl = document.getElementById(`pl-${key}`);

        if (nodeGroup) {
          nodeGroup.setAttribute(
            'transform',
            `translate(${node.x.toFixed(2)} ${node.y.toFixed(2)}) scale(${Math.max(node.s, 0.001).toFixed(3)})`
          );
        }
        if (lineEl) {
          lineEl.setAttribute('x2', node.x.toFixed(2));
          lineEl.setAttribute('y2', node.y.toFixed(2));
          lineEl.style.opacity = String(Math.min(1, node.s) * (node.bad ? 1 : 0.4));
        }
        if (pulseEl) {
          if (isPulseActive && !node.bad && !node.more && !node.dead) {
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
  }, [items, status]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (countRafRef.current) cancelAnimationFrame(countRafRef.current);
    };
  }, []);

  const mCount = items.length;
  const isMany = mCount > 6;
  const strokeDash = `${(validRatio * 282.7).toFixed(1)} 283`;

  const renderedItems: {
    k: string;
    v: string;
    t: string | null;
    more?: boolean;
    bad: boolean;
  }[] = [];

  if (items.length > MAXN) {
    items.slice(0, MAXN - 1).forEach((i) => {
      renderedItems.push({ k: i.k, v: i.v, t: i.t, bad: !i.t });
    });
    renderedItems.push({
      k: '__more',
      v: `+${items.length - (MAXN - 1)}`,
      t: null,
      more: true,
      bad: false,
    });
  } else {
    items.slice(0, MAXN).forEach((i) => {
      renderedItems.push({ k: i.k, v: i.v, t: i.t, bad: !i.t });
    });
  }

  return (
    <div className="map" id="mapw">
      <span className="mt">Scope map</span>
      <span className={cn('mchip', isScheduled && 'on')} id="mchip">
        <svg className="ico" viewBox="0 0 24 24">
          <path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />
        </svg>
        Recurring
      </span>

      <svg
        id="map"
        className={cn(isMany && 'many', isValidating && 'vd', isScheduled && 'sch')}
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
              key={`ln-${it.k}`}
              id={`ln-${it.k}`}
              className={cn('ln', it.bad && 'bad')}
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
              key={`pl-${it.k}`}
              id={`pl-${it.k}`}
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
        <circle className="ping" id="ping" ref={pingRef} cx={CX} cy={CY} r={45} />

        <text className="hc" id="hc" ref={counterRef} x={CX} y={122}>
          {totalCount}
        </text>
        <text className="hl" x={CX} y={137}>
          targets
        </text>

        <g id="nodes">
          {renderedItems.map((it) => {
            const letter = it.more ? it.v : (it.t && LT[it.t]) || '!';
            const shortLabel = it.more ? '' : it.v.length > 16 ? `${it.v.slice(0, 15)}…` : it.v;
            const tooltip = it.more ? `${it.v} more targets` : `${it.v} · ${it.t || 'invalid'}`;
            const fillOpacity = it.t ? NO[TY.indexOf(it.t)] ?? 1 : 1;

            return (
              <g
                key={`nd-${it.k}`}
                id={`nd-${it.k}`}
                className={cn('nd', it.bad && 'bad', it.more && 'more')}
                transform={`translate(${CX} ${CY}) scale(0.001)`}
              >
                <title>{tooltip}</title>
                <circle
                  className="nc"
                  r={11}
                  style={{
                    fillOpacity: it.bad || it.more ? 1 : fillOpacity,
                  }}
                />
                <text className="nt">{letter}</text>
                <text className="nl" y={23}>
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      <div className={cn('mempty', totalCount > 0 && 'off')} id="mempty">
        Your scope map builds here as you add targets
      </div>
    </div>
  );
}

export default ScopeMap;
