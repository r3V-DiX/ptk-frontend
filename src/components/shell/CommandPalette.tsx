'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Search, Zap, Bot, Command } from 'lucide-react';
import { useShellStore } from '@/lib/store/shellStore';
import { useAuth } from '@/contexts/auth-context';
import { parsePageContext, getContextActions } from '@/lib/shell/context-engine';
import {
  NAV_ITEMS, ACTION_ITEMS, loadRecents, recordRecentPage, buildRecentItems,
  fuzzyMatch, type PaletteItem, type ItemCategory,
} from '@/lib/shell/palette-items';

const CAT_META: Record<ItemCategory, { label: string }> = {
  context:    { label: 'Suggested for this page' },
  recent:     { label: 'Recently visited'         },
  action:     { label: 'Quick actions'            },
  ai:         { label: 'AI commands'              },
  navigation: { label: 'Navigate'                 },
};

export function CommandPalette() {
  const router   = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const isAdmin  = user?.role === 'ADMIN';
  const { commandPaletteOpen, closeCommandPalette, openCopilot } = useShellStore();

  const [query,       setQuery]       = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); useShellStore.getState().toggleCommandPalette(); }
    };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const t = setTimeout(() => { setQuery(''); setActiveIndex(0); inputRef.current?.focus(); }, 0);
    return () => clearTimeout(t);
  }, [commandPaletteOpen]);

  useEffect(() => {
    const label = pathname.split('/').filter(Boolean).pop() ?? 'Dashboard';
    recordRecentPage(pathname, label.charAt(0).toUpperCase() + label.slice(1).replace(/-/g, ' '));
  }, [pathname]);

  const pageCtx = useMemo(() => parsePageContext(pathname), [pathname]);

  const contextItems = useMemo<PaletteItem[]>(() => getContextActions(pageCtx).map(a => ({
    id: a.id, label: a.label, sublabel: a.sublabel,
    category: a.aiAction ? 'ai' : 'context',
    icon: <span style={{ fontSize: 14, lineHeight: 1 }}>{a.icon}</span>,
    href: a.href, action: a.action, keywords: a.keywords, pinned: a.pinned,
  } as PaletteItem)), [pageCtx]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const recents = buildRecentItems(loadRecents());
    const nav     = NAV_ITEMS.filter(i => i.id !== 'nav-admin' || isAdmin);
    return [...contextItems, ...recents, ...ACTION_ITEMS, ...nav];
  }, [contextItems, isAdmin]);

  const filtered = useMemo(() => {
    if (!query) {
      return [
        ...allItems.filter(i => i.category === 'context').slice(0, 4),
        ...allItems.filter(i => i.category === 'ai').slice(0, 2),
        ...allItems.filter(i => i.category === 'recent').slice(0, 3),
        ...allItems.filter(i => i.category === 'action').slice(0, 3),
      ];
    }
    return allItems.filter(i => fuzzyMatch(query, i)).slice(0, 20);
  }, [query, allItems]);

  useEffect(() => { const t = setTimeout(() => setActiveIndex(0), 0); return () => clearTimeout(t); }, [filtered.length]);

  const navigate = useCallback((item: PaletteItem) => {
    if (item.category === 'ai') { closeCommandPalette(); openCopilot(); return; }
    if (item.action) item.action(); else if (item.href) router.push(item.href);
    closeCommandPalette();
  }, [router, closeCommandPalette, openCopilot]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, filtered.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, 0)); }
    if (e.key === 'Enter')     { e.preventDefault(); if (filtered[activeIndex]) navigate(filtered[activeIndex]); }
    if (e.key === 'Escape')    { e.preventDefault(); closeCommandPalette(); }
  }, [filtered, activeIndex, navigate, closeCommandPalette]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!commandPaletteOpen) return null;

  const groups: { cat: ItemCategory; items: PaletteItem[] }[] = [];
  let lastCat: ItemCategory | null = null;
  filtered.forEach(item => {
    if (item.category !== lastCat) { groups.push({ cat: item.category, items: [] }); lastCat = item.category; }
    groups[groups.length - 1].items.push(item);
  });
  let gIdx = 0;
  const activeItem = filtered[activeIndex] ?? null;

  return (
    <>
      <div onClick={closeCommandPalette} aria-hidden="true" className="ptk-palette-backdrop" />

      <div role="dialog" aria-label="Command palette" aria-modal="true" className="ptk-palette-panel">
        {/* Search input — 52px */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '0 20px', height: 56, borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', flexShrink: 0 }}>
          <Search size={18} color="var(--accent-primary)" strokeWidth={2} style={{ flexShrink: 0 }} />
          <input ref={inputRef} value={query} onChange={e => setQuery(e.target.value)} onKeyDown={handleKeyDown}
            placeholder={`Search — ${pageCtx.label} context active`}
            aria-label="Command search" aria-autocomplete="list"
            style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: 15, fontWeight: 400, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', caretColor: 'var(--accent-primary)', letterSpacing: '-0.01em' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <span className="ptk-kbd"><Command size={9} /></span>
            <span className="ptk-kbd" style={{ fontFamily: 'var(--font-sans)' }}>K</span>
          </div>
        </div>

        {/* Two-column body */}
        <div style={{ display: 'flex', minHeight: 0, flex: 1, overflow: 'hidden' }}>

          {/* Left — results list */}
          <div ref={listRef} role="listbox" style={{ flex: '0 0 320px', overflowY: 'auto', borderRight: '1px solid var(--border-default)', scrollbarWidth: 'thin', scrollbarColor: 'var(--border-default) transparent' }}>
            {!query && (
              <div style={{ padding: '9px 16px 4px', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}>Context</span>
                <span style={{ fontSize: 9, fontWeight: 600, color: 'var(--accent-primary)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 99, padding: '1px 7px' }}>{pageCtx.icon} {pageCtx.label}</span>
              </div>
            )}
            {filtered.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <Zap size={20} color="var(--text-muted)" style={{ display: 'block', margin: '0 auto 10px', opacity: 0.3 }} />
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>No results for &ldquo;{query}&rdquo;</p>
              </div>
            ) : groups.map(g => {
              const { label } = CAT_META[g.cat];
              const startIdx = gIdx;
              const rows = g.items.map((item, li) => {
                const idx    = startIdx + li;
                gIdx         = idx + 1;
                const active = idx === activeIndex;
                return (
                  <button key={item.id} id={`pi-${idx}`} role="option" aria-selected={active} data-idx={idx}
                    onClick={() => navigate(item)} onMouseEnter={() => setActiveIndex(idx)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '8px 14px', border: 'none', background: active ? 'var(--accent-subtle)' : 'transparent', cursor: 'pointer', textAlign: 'left', transition: 'background 80ms ease', borderLeft: active ? '2px solid var(--accent-primary)' : '2px solid transparent' }}
                  >
                    <span style={{ width: 28, height: 28, borderRadius: 'var(--radius-sm)', background: active ? 'color-mix(in srgb, var(--accent-primary) 15%, transparent)' : 'var(--bg-elevated)', border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border-subtle)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: active ? 'var(--accent-primary)' : 'var(--text-muted)', transition: 'all 80ms ease', fontSize: 13 }}>
                      {item.icon}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 12, fontWeight: active ? 600 : 400, color: active ? 'var(--text-primary)' : 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', letterSpacing: '-0.01em' }}>{item.label}</span>
                      {item.sublabel && <span style={{ display: 'block', fontSize: 10, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>{item.sublabel}</span>}
                    </span>
                    {item.pinned && <span style={{ fontSize: 8, fontWeight: 700, color: 'var(--accent-primary)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', borderRadius: 3, padding: '1px 4px', letterSpacing: '0.05em', textTransform: 'uppercase', flexShrink: 0 }}>PIN</span>}
                  </button>
                );
              });
              return (
                <div key={g.cat}>
                  <div style={{ padding: '8px 14px 3px', fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em', textTransform: 'uppercase', userSelect: 'none' }}>{label}</div>
                  {rows}
                </div>
              );
            })}
          </div>

          {/* Right — preview panel */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: activeItem ? 'flex-start' : 'center', padding: '20px', backgroundColor: 'var(--bg-elevated)', overflowY: 'auto' }} className="ptk-palette-preview">
            {activeItem ? (
              <>
                <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-lg)', background: 'color-mix(in srgb, var(--accent-primary) 12%, transparent)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14, color: 'var(--accent-primary)', fontSize: 20 }}>
                  {activeItem.icon}
                </div>
                <p style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.3 }}>{activeItem.label}</p>
                {activeItem.sublabel && <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{activeItem.sublabel}</p>}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 99, padding: '2px 8px', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 20 }}>
                  {activeItem.category === 'ai' ? 'AI action' : activeItem.category === 'context' ? 'Suggested' : activeItem.category === 'recent' ? 'Recent' : activeItem.category === 'action' ? 'Action' : 'Navigate'}
                </span>
                <div style={{ marginTop: 'auto', paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="ptk-kbd">↵</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{activeItem.category === 'ai' ? 'Open AI Copilot' : 'Open'}</span>
                  </div>
                  {activeItem.href && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                      <span className="ptk-kbd">⌘↵</span>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeItem.href}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-md)', background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontSize: 18 }}>{pageCtx.icon}</div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{pageCtx.label}</p>
                <p style={{ margin: '4px 0 0', fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.6 }}>Showing context-aware suggestions. Start typing to search everything.</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '8px 20px', borderTop: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', gap: 14 }}>
            {[['↑↓', 'navigate'], ['↵', 'select'], ['Esc', 'close']].map(([k, l]) => (
              <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, color: 'var(--text-muted)' }}>
                <span className="ptk-kbd">{k}</span><span>{l}</span>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Bot size={10} color="var(--accent-primary)" />
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>AI actions open Copilot</span>
          </div>
        </div>
      </div>

      <style>{`
        .ptk-palette-backdrop {
          position: fixed; inset: 0; z-index: 299;
          background: rgba(0,0,0,0.22);
          backdrop-filter: blur(6px) saturate(0.88);
          -webkit-backdrop-filter: blur(6px) saturate(0.88);
        }
        .ptk-palette-panel {
          position: fixed; top: 10%; left: 50%;
          z-index: 300;
          width: min(800px, calc(100vw - 24px));
          max-height: 72vh;
          background: var(--bg-card);
          border: 1px solid var(--border-strong);
          border-radius: 16px;
          box-shadow: 0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.1), inset 0 1px 0 rgba(255,255,255,0.04);
          overflow: hidden;
          display: flex;
          flex-direction: column;
          animation: palette-in 0.18s cubic-bezier(0.16,1,0.3,1) both;
          font-family: var(--font-sans);
        }
        .ptk-palette-panel > div:nth-child(2) { min-height: 320px; }
        .ptk-kbd {
          display: inline-flex; align-items: center; justify-content: center;
          font-size: 10px; color: var(--text-muted);
          background: var(--bg-elevated); border: 1px solid var(--border-strong);
          border-radius: 4px; padding: 1px 5px; line-height: 1.5;
          font-family: var(--font-sans);
        }
        @media (max-width: 620px) {
          .ptk-palette-panel { top: 4%; width: calc(100vw - 16px); max-height: 90vh; }
          .ptk-palette-preview { display: none !important; }
          .ptk-palette-panel > div:nth-child(2) { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}
