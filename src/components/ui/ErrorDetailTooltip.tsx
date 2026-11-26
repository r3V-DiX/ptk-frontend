'use client';
// src/components/ui/ErrorDetailTooltip.tsx
// Hover / focus / tap tooltip that shows the exact error details behind a status. The panel is portalled, positioned
// beside its trigger (flipping above when there is no room below) and can itself be hovered or scrolled, so moving the
// pointer from the trigger onto it never closes it: opening and closing are both delayed slightly to stop flicker.

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, TriangleAlert } from 'lucide-react';
import './error-detail-tooltip.css';

export interface ErrorTooltipEntry {
  source?: string | null;
  code?: string | null;
  text: string;
  raw?: string;
}

export interface ErrorTooltipGroup {
  heading?: string | null;
  entries: readonly ErrorTooltipEntry[];
}

interface ErrorDetailTooltipProps {
  title: string;
  groups: readonly ErrorTooltipGroup[];
  /** Shown when the backend reported no message. */
  emptyText?: string;
  /** Text copied by the Copy button; omit to hide the button. */
  copyText?: string;
  children: React.ReactNode;
  className?: string;
}

const OPEN_DELAY = 140;
const CLOSE_DELAY = 220;
const WIDTH = 380;
const GAP = 8;

export function ErrorDetailTooltip({ title, groups, emptyText = 'The scanner did not report any error details.', copyText, children, className }: ErrorDetailTooltipProps) {
  const id = useId();
  const trigger = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const copiedTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean; maxHeight: number } | null>(null);

  const clear = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  };
  const show = () => {
    clear();
    openTimer.current = window.setTimeout(() => setOpen(true), OPEN_DELAY);
  };
  const hide = () => {
    clear();
    closeTimer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY);
  };
  useEffect(() => () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(copiedTimer.current);
  }, []);

  const place = useCallback(() => {
    const anchor = trigger.current?.getBoundingClientRect();
    const box = panel.current;
    if (!anchor || !box) return;
    const width = Math.min(WIDTH, window.innerWidth - 16);
    const left = Math.min(Math.max(8, anchor.left), window.innerWidth - width - 8);
    const below = window.innerHeight - anchor.bottom - GAP - 12;
    const above = anchor.top - GAP - 12;
    const up = box.scrollHeight > below && above > below;
    setPos({ left, top: up ? anchor.top - GAP : anchor.bottom + GAP, up, maxHeight: Math.max(140, Math.floor(up ? above : below)) });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place, groups]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) setOpen(false);
    };
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open, place]);

  const copy = async () => {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable: the text is selectable in the tooltip */
    }
  };

  const hasEntries = groups.some((group) => group.entries.length > 0);

  return (
    <>
      <span
        ref={trigger}
        role="button"
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        data-open={open ? '' : undefined}
        data-no-focus-outline
        className={`edt-trigger ${className ?? ''}`}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') show();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') hide();
        }}
        onFocus={show}
        onBlur={hide}
        onClick={(event) => {
          event.stopPropagation();
          clear();
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            clear();
            setOpen((value) => !value);
          }
        }}
      >
        {children}
      </span>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={panel}
            id={id}
            role="tooltip"
            data-up={pos?.up ? '' : undefined}
            className="edt-panel"
            style={{
              left: pos?.left ?? 0,
              top: pos?.top ?? 0,
              width: Math.min(WIDTH, window.innerWidth - 16),
              maxHeight: pos?.maxHeight,
              transform: pos?.up ? 'translateY(-100%)' : undefined,
              visibility: pos ? 'visible' : 'hidden',
            }}
            onPointerEnter={clear}
            onPointerLeave={hide}
          >
            <div className="edt-head">
              <span className="edt-ic" aria-hidden>
                <TriangleAlert size={13} />
              </span>
              <b>{title}</b>
              {copyText && (
                <button type="button" className="edt-copy" onClick={copy} aria-label="Copy error details">
                  {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>
            <div className="edt-body">
              {!hasEntries && <p className="edt-empty">{emptyText}</p>}
              {groups.map((group, index) =>
                group.entries.length === 0 ? null : (
                  <section key={`${group.heading ?? 'g'}-${index}`} className="edt-group">
                    {group.heading && <h5>{group.heading}</h5>}
                    {group.entries.map((item, position) => (
                      <div key={position} className="edt-entry">
                        {(item.source || item.code) && (
                          <div className="edt-meta">
                            {item.source && <span className="edt-src">{item.source}</span>}
                            {item.code && <code className="edt-code">{item.code}</code>}
                          </div>
                        )}
                        <p>{item.text}</p>
                      </div>
                    ))}
                  </section>
                ),
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
