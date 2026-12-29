'use client';
// Path: src/features/targets/components/CredentialGuide.tsx
// "Where do I find this?" guide for the Add login modal. A small flow diagram plays through the steps
// (DevTools -> request -> header -> paste); the numbered steps below stay in sync with it, and clicking
// either a node or a step pins it. The token sample highlights the part to copy. Motion respects reduced motion.
import React, { useEffect, useState } from 'react';
import {
  Activity, ChevronDown, ClipboardPaste, Cookie, Database, Key, Lightbulb, Lock, MousePointerClick, Plus, Terminal, User,
  type LucideIcon,
} from 'lucide-react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export interface GuideFlowNode { label: string; icon: LucideIcon }

export interface GuideContent {
  title: string;
  steps: string[];
  /** One short node per step, drawn as the diagram above the steps. */
  flow: GuideFlowNode[];
  code?: string;
  tip: string;
}

export const GUIDE_ICONS = { Activity, ClipboardPaste, Cookie, Database, Key, Lock, MousePointerClick, Plus, Terminal, User };

const STEP_MS = 2200;

function TokenSample({ code, active }: { code: string; active: boolean }) {
  const prefix = 'Bearer ';
  const hasPrefix = code.startsWith(prefix);
  const rest = hasPrefix ? code.slice(prefix.length) : code;
  return (
    <span className={`arc-token ${active ? 'arc-token-on' : ''}`}>
      <span className="arc-token-k">Authorization:</span>{' '}
      {hasPrefix && <span className="arc-token-k">{prefix}</span>}
      <mark className="arc-token-v">{rest}</mark>
      <span className="arc-token-tag" aria-hidden="true">copy this part</span>
    </span>
  );
}

export function CredentialGuide({ guide, open, onHide }: { guide: GuideContent; open: boolean; onHide: () => void }) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const last = guide.steps.length - 1;

  useEffect(() => {
    if (!open || pinned || reduced) return;
    const id = window.setInterval(() => setActive((a) => (a >= last ? 0 : a + 1)), STEP_MS);
    return () => window.clearInterval(id);
  }, [open, pinned, reduced, last]);

  const pick = (i: number) => { setActive(i); setPinned(true); };

  return (
    <div className="arc-guide">
      <ol className="arc-flow" aria-label="Steps at a glance">
        {guide.flow.map((n, i) => {
          const Icon = n.icon;
          const state = i < active ? 'done' : i === active ? 'now' : 'next';
          return (
            <li key={n.label} className="arc-flow-item" data-state={state}>
              <button type="button" className="arc-flow-node" onClick={() => pick(i)} aria-label={`Step ${i + 1}: ${n.label}`} aria-current={i === active ? 'step' : undefined}>
                <span className="arc-flow-ico"><Icon aria-hidden="true" /></span>
                <span className="arc-flow-lbl">{n.label}</span>
              </button>
              {i < guide.flow.length - 1 && (
                <span className="arc-flow-link" aria-hidden="true"><b style={{ transitionDuration: reduced ? '0ms' : undefined }} /></span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="arc-steps">
        {guide.steps.map((s, i) => (
          <div
            key={i}
            className="arc-step"
            data-active={i === active || undefined}
            onClick={() => pick(i)}
            onMouseEnter={() => setPinned(true)}
          >
            <i>{i + 1}</i>
            <div>
              {s}
              {i === 2 && guide.code && <TokenSample code={guide.code} active={i === active} />}
            </div>
          </div>
        ))}
      </div>

      <div className="arc-tip">
        <Lightbulb aria-hidden="true" />
        <span>{guide.tip}</span>
      </div>
      <button type="button" className="arc-hide" onClick={onHide}>
        Hide steps
        <ChevronDown className="rotate-180" aria-hidden="true" />
      </button>
    </div>
  );
}
