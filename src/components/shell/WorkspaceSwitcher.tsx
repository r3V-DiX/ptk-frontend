'use client';

// src/components/shell/WorkspaceSwitcher.tsx
// Switches between the product's IA workspaces (Overview / Assets /
// Vulnerabilities / Reporting / Administration). Frontend-only selection —
// it reframes the shell, it does not create backend resources.
//
// Features: current-workspace check, favorites (star), recents ordering,
// type-to-search, arrow-key navigation + Enter selection, Escape close,
// outside-click close, ARIA listbox semantics. Styling is token-driven
// (shell.css) — no inline style mutation, no hardcoded colors.

import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Star, Check } from 'lucide-react';
import { useWorkspaceStore, type WorkspaceId } from '@/lib/store/workspaceStore';
import { WORKSPACES, getWorkspaceMeta } from '@/lib/shell/workspaces';

export default function WorkspaceSwitcher() {
  const { active, setActive, favorites, toggleFavorite, recent } = useWorkspaceStore();
  const [open, setOpen]       = useState(false);
  const [query, setQuery]     = useState('');
  const [highlight, setHighlight] = useState(0);

  const wrapRef  = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeMeta = getWorkspaceMeta(active);

  // Close on outside click / Escape while open.
  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    if (open) {
      document.addEventListener('mousedown', onMouse);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onMouse);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Focus the search box each open (reset happens in the open handler so no
  // synchronous setState-in-effect).
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(t);
  }, [open]);

  const toggle = () => {
    if (open) { setOpen(false); return; }
    setQuery('');
    setHighlight(0);
    setOpen(true);
  };

  // Filter + order: current → favorites → recents → rest (empty query only).
  const ordered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = WORKSPACES.filter(w =>
      !q ||
      w.label.toLowerCase().includes(q) ||
      w.description.toLowerCase().includes(q) ||
      w.keywords.some(k => k.includes(q))
    );
    if (q) return filtered;
    const rank = (w: WorkspaceId): number => {
      if (w === active) return 0;
      if (favorites.includes(w)) return 1;
      const ri = recent.indexOf(w);
      return ri === -1 ? 99 : 2 + ri;
    };
    return [...filtered].sort((a, b) => rank(a.id) - rank(b.id));
  }, [query, active, favorites, recent]);

  const select = (id: WorkspaceId) => {
    setActive(id);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown')  { e.preventDefault(); setHighlight(h => Math.min(h + 1, ordered.length - 1)); }
    else if (e.key === 'ArrowUp')    { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)); }
    else if (e.key === 'Home')       { e.preventDefault(); setHighlight(0); }
    else if (e.key === 'End')        { e.preventDefault(); setHighlight(ordered.length - 1); }
    else if (e.key === 'Enter' && ordered[highlight]) { select(ordered[highlight].id); }
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      {/* ── Trigger ─────────────────────────────────────────── */}
      <button
        type="button"
        className="sh-switcher-trigger"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Current workspace: ${activeMeta.label}. Switch workspace`}
      >
        <span className="sh-switcher-trigger__icon">{activeMeta.icon}</span>
        <span className="org-name-label sh-switcher-trigger__label">{activeMeta.label}</span>
        <ChevronDown size={12} strokeWidth={2} className="sh-switcher-trigger__chevron" aria-hidden="true" />
      </button>

      {/* ── Dropdown ────────────────────────────────────────── */}
      {open && (
        <div className="sh-dropdown" id="ws-listbox" role="listbox" aria-label="Workspaces" aria-activedescendant={ordered[highlight] ? `ws-${ordered[highlight].id}` : undefined}>
          <div className="sh-dropdown__search-wrap">
            <Search size={13} strokeWidth={2} aria-hidden="true" />
            <input
              ref={inputRef}
              className="sh-dropdown__search"
              value={query}
              onChange={e => { setQuery(e.target.value); setHighlight(0); }}
              onKeyDown={onKeyDown}
              placeholder="Search workspaces…"
              role="combobox"
              aria-label="Search workspaces"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls="ws-listbox"
            />
          </div>

          <div className="sh-dropdown__list">
            {ordered.length === 0 && (
              <div className="sh-dropdown__empty">No workspaces match &ldquo;{query}&rdquo;</div>
            )}

            {ordered.map((w, i) => {
              const isActive = w.id === active;
              const isFav    = favorites.includes(w.id);
              return (
                <div
                  key={w.id}
                  id={`ws-${w.id}`}
                  role="option"
                  aria-selected={isActive}
                  className={`sh-dropdown__item${i === highlight ? ' sh-dropdown__item--active' : ''}${isActive ? ' sh-dropdown__item--selected' : ''}`}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => select(w.id)}
                >
                  <span className="sh-dd-item__icon">{w.icon}</span>
                  <span className="sh-dd-item__body">
                    <span className="sh-dd-item__title">{w.label}</span>
                    <span className="sh-dd-item__hint">{w.description}</span>
                  </span>
                  {isActive && <Check size={13} strokeWidth={2} className="sh-ws-item__check" aria-hidden="true" />}
                  <button
                    type="button"
                    className={`sh-ws-item__star${isFav ? ' sh-ws-item__star--on' : ''}`}
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(w.id); }}
                    aria-label={isFav ? `Unpin ${w.label}` : `Pin ${w.label}`}
                    aria-pressed={isFav}
                    title={isFav ? 'Unpin' : 'Pin'}
                  >
                    <Star size={13} strokeWidth={1.5} fill={isFav ? 'currentColor' : 'none'} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
