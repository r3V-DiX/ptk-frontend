'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-tools-dropdown.tsx
// "View tools" dropdown for one finished target: an animated popover anchored under the button, listing every tool
// grouped by outcome. Portalled and fixed-positioned so the matrix row's overflow never clips it; closes on outside
// click, Esc, resize and when the button leaves the viewport.

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, LoaderCircle, Minus, Search, X, type LucideIcon } from 'lucide-react';
import type { ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import { aggregateTools, isChildLive, TOOL_GROUPS, type TargetSummary, type ToolGroup } from './bulk-scan-model';
import type { MatrixTool } from './bulk-target-row';
import type { ToolStatuses } from './use-child-tool-statuses';

const WIDTH = 320;
const GAP = 6;
const MAX_HEIGHT = 380;
const SEARCH_FROM = 10;

const GROUP: Record<ToolGroup, { label: string; icon: LucideIcon; tone: string; word: string }> = {
  failed: { label: 'Failed', icon: X, tone: 'var(--status-error)', word: 'Failed' },
  running: { label: 'In progress', icon: LoaderCircle, tone: 'var(--accent-primary)', word: 'Running' },
  succeeded: { label: 'Succeeded', icon: Check, tone: 'var(--status-success)', word: 'Passed' },
  notRun: { label: 'Not run', icon: Minus, tone: 'var(--text-muted)', word: 'Not run' },
};

interface Place {
  left: number;
  top: number;
  maxHeight: number;
  up: boolean;
}

interface BulkToolsDropdownProps {
  scan: ChildScanSummary;
  tools: readonly MatrixTool[];
  toolStatuses: ToolStatuses | undefined;
  summary: TargetSummary | undefined;
  findingsLoaded: boolean;
  onOpen: (scanId: string) => void;
}

export function BulkToolsDropdown({ scan, tools, toolStatuses, summary, findingsLoaded, onOpen }: BulkToolsDropdownProps) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [query, setQuery] = useState('');

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setQuery('');
    if (restoreFocus) button.current?.focus();
  }, []);

  const measure = useCallback(() => {
    const el = button.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      close();
      return;
    }
    const below = window.innerHeight - rect.bottom - GAP - 12;
    const above = rect.top - GAP - 12;
    const up = below < 240 && above > below;
    const maxHeight = Math.min(MAX_HEIGHT, Math.max(180, up ? above : below));
    const width = Math.min(WIDTH, window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 8);
    setPlace({ left, top: up ? rect.top - GAP : rect.bottom + GAP, maxHeight, up });
  }, [close]);

  useLayoutEffect(() => {
    if (open) measure();
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panel.current?.contains(target) || button.current?.contains(target)) return;
      close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close(true);
      }
    };
    document.addEventListener('pointerdown', onPointer, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer, true);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, close, measure]);

  const rows = useMemo(
    () =>
      toolStatuses
        ? aggregateTools(
            tools.map((tool) => tool.id),
            [{ statuses: toolStatuses, live: isChildLive(scan.status), findings: findingsLoaded ? (summary?.tools ?? new Map()) : null }],
          )
        : [],
    [tools, toolStatuses, scan.status, findingsLoaded, summary],
  );
  const labels = useMemo(() => new Map(tools.map((tool) => [tool.id, tool.label])), [tools]);
  const needle = query.trim().toLowerCase();
  const visible = needle ? rows.filter((row) => `${labels.get(row.id)} ${row.id}`.toLowerCase().includes(needle)) : rows;
  const grouped = TOOL_GROUPS.map((group) => ({ group, items: visible.filter((row) => row.group === group) })).filter(({ items }) => items.length > 0);
  const count = (group: ToolGroup) => rows.filter((row) => row.group === group).length;

  const toggle = () => {
    if (open) return close();
    onOpen(scan.id);
    setOpen(true);
  };

  let position = 0;
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`View tools for ${scan.target}`}
        onClick={toggle}
        data-open={open ? '' : undefined}
        className="bs-lift bs-vt"
      >
        View tools
        <ChevronDown size={15} aria-hidden className="bs-vt-chev" />
      </button>

      {open && place && typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={panel}
            id={panelId}
            role="region"
            aria-label={`Tools for ${scan.target}`}
            className="bs-dd"
            data-up={place.up ? '' : undefined}
            style={{ left: place.left, top: place.top, width: Math.min(WIDTH, window.innerWidth - 16), maxHeight: place.maxHeight, transform: place.up ? 'translateY(-100%)' : undefined }}
          >
            <div className="bs-dd-in">
              <div className="bs-dd-head">
                <span className="bs-dd-title">
                  {rows.length > 0 ? `${count('succeeded')} of ${tools.length} passed` : 'Tool results'}
                </span>
                <span className="bs-dd-pills">
                  {(['failed', 'running', 'notRun'] as const).map((group) =>
                    count(group) > 0 ? (
                      <span key={group} className="bs-dd-pill" style={{ color: GROUP[group].tone }}>
                        {count(group)} {GROUP[group].word.toLowerCase()}
                      </span>
                    ) : null,
                  )}
                </span>
              </div>

              {rows.length > SEARCH_FROM && (
                <label className="bs-dd-search">
                  <Search size={13} aria-hidden />
                  <span className="sr-only">Search tools</span>
                  <input autoFocus type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tools…" />
                </label>
              )}

              <div className="bs-dd-body">
                {!toolStatuses && (
                  <div aria-busy="true" className="grid gap-1.5 p-2">
                    <span className="sr-only" role="status">Loading tool results</span>
                    {[0, 1, 2, 3].map((line) => (
                      <div key={line} className="bs-skel h-8 rounded-lg" />
                    ))}
                  </div>
                )}
                {toolStatuses && grouped.length === 0 && (
                  <p className="m-0 py-6 text-center text-[12.5px] text-[var(--text-muted)]">{rows.length === 0 ? 'Nothing to show.' : 'No tools match your search.'}</p>
                )}
                {grouped.map(({ group, items }) => {
                  const { label, icon: Icon, tone, word } = GROUP[group];
                  return (
                    <section key={group} aria-label={label} className="bs-dd-group">
                      <h4 className="bs-dd-gh">
                        <span style={{ color: group === 'failed' ? tone : undefined }}>{label}</span>
                        <b>{items.length}</b>
                      </h4>
                      <ul className="m-0 grid list-none gap-0.5 p-0">
                        {items.map((row) => (
                          <li key={row.id} className="bs-dd-row" style={{ '--i': Math.min(position++, 12) } as React.CSSProperties}>
                            <span className="bs-dd-ic" style={{ color: tone, backgroundColor: `color-mix(in srgb, ${tone} 14%, transparent)` }}>
                              <Icon size={11} strokeWidth={2.8} aria-hidden className={group === 'running' ? 'animate-spin' : undefined} />
                            </span>
                            <span className="min-w-0 truncate" title={labels.get(row.id) ?? row.id}>{labels.get(row.id) ?? row.id}</span>
                            {row.findings !== null && row.findings > 0 ? (
                              <small>{row.findings}</small>
                            ) : (
                              <small style={{ color: group === 'failed' ? tone : undefined }}>{word}</small>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
