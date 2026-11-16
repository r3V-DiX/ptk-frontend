'use client';
// src/components/shell/CommandPalette.tsx
// Hallmark Command Palette & Fast Navigation Engine (Ctrl+K / ⌘K)

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  MagnifyingGlass,
  Sparkle,
  Command,
  Lightning,
  Robot,
  ArrowElbowDownLeft,
  X,
  SlidersHorizontal,
  Stack,
  ArrowSquareOut,
  Clock,
} from '@phosphor-icons/react';
import { useShellStore } from '@/lib/store/shellStore';
import { useAuth } from '@/contexts/auth-context';
import { useShortcut } from '@/lib/keyboard';
import { useWorkspaceStore, type WorkspaceId } from '@/lib/store/workspaceStore';
import { WORKSPACES } from '@/lib/shell/workspaces';
import { parsePageContext, getContextActions } from '@/lib/shell/context-engine';
import {
  NAV_ITEMS,
  ACTION_ITEMS,
  AI_ITEMS,
  loadRecents,
  recordRecentPage,
  buildRecentItems,
  fuzzyMatch,
  type PaletteItem,
  type ItemCategory,
} from '@/lib/shell/palette-items';

const CAT_META: Record<ItemCategory, { label: string; icon: React.ReactNode }> = {
  ai:         { label: 'AI Security Copilot',  icon: <Sparkle size={12} weight="fill" color="var(--accent-primary)" /> },
  context:    { label: 'Current Page Context', icon: <SlidersHorizontal size={12} color="var(--accent-primary)" /> },
  action:     { label: 'Quick Operations',     icon: <Lightning size={12} color="var(--sev-medium-text)" /> },
  navigation: { label: 'Navigate Module',      icon: <Stack size={12} color="var(--text-muted)" /> },
  workspace:  { label: 'Switch Workspace',     icon: <Command size={12} color="var(--status-info)" /> },
  recent:     { label: 'Recently Visited',     icon: <Clock size={12} color="var(--text-muted)" /> },
};

const WORKSPACE_ROUTES: Record<WorkspaceId, string> = {
  overview:        '/dashboard',
  assets:          '/dashboard/targets',
  vulnerabilities: '/dashboard/findings',
  reporting:       '/dashboard/reports',
  administration:  '/admin/dashboard',
};

export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const { isPlatformAdmin } = useAuth();
  const isAdmin = isPlatformAdmin;
  const { commandPaletteOpen, closeCommandPalette, openCopilot } = useShellStore();
  const setWorkspace = useWorkspaceStore((s) => s.setActive);

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Mod+K handler
  useShortcut('mod+k', () => {
    useShellStore.getState().toggleCommandPalette();
  });

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const t = setTimeout(() => {
      setQuery('');
      setActiveCategory('all');
      setActiveIndex(0);
      inputRef.current?.focus();
    }, 0);
    return () => clearTimeout(t);
  }, [commandPaletteOpen]);

  useEffect(() => {
    const label = pathname.split('/').filter(Boolean).pop() ?? 'Dashboard';
    recordRecentPage(pathname, label.charAt(0).toUpperCase() + label.slice(1).replace(/-/g, ' '));
  }, [pathname]);

  const pageCtx = useMemo(() => parsePageContext(pathname), [pathname]);

  const contextItems = useMemo<PaletteItem[]>(
    () =>
      getContextActions(pageCtx).map((a) => ({
        id: a.id,
        label: a.label,
        sublabel: a.sublabel,
        category: a.aiAction ? 'ai' : 'context',
        icon: <span style={{ fontSize: 13, lineHeight: 1 }}>{a.icon}</span>,
        href: a.href,
        action: a.action,
        keywords: a.keywords,
        pinned: a.pinned,
      } as PaletteItem)),
    [pageCtx]
  );

  const allItems = useMemo<PaletteItem[]>(() => {
    const recents = buildRecentItems(loadRecents());
    const nav = NAV_ITEMS.filter((i) => (i.id !== 'nav-admin' && i.id !== 'nav-tools') || isAdmin);
    const workspaces: PaletteItem[] = WORKSPACES.map((w) => ({
      id: `ws-${w.id}`,
      label: `Switch to ${w.label}`,
      sublabel: w.description,
      category: 'workspace',
      icon: w.icon,
      keywords: ['workspace', w.label, w.id, ...w.keywords, '@'],
      action: () => {
        setWorkspace(w.id);
        router.push(WORKSPACE_ROUTES[w.id]);
      },
    }));
    return [...contextItems, ...AI_ITEMS, ...ACTION_ITEMS, ...recents, ...workspaces, ...nav];
  }, [contextItems, isAdmin, setWorkspace, router]);

  // Determine active effective filter and clean query
  const { effectiveCategory, searchTerm } = useMemo(() => {
    const raw = query.trim();
    if (raw.startsWith('>')) {
      return { effectiveCategory: 'action', searchTerm: raw.slice(1).trim() };
    }
    if (raw.startsWith('/')) {
      return { effectiveCategory: 'navigation', searchTerm: raw.slice(1).trim() };
    }
    if (raw.startsWith('?')) {
      return { effectiveCategory: 'ai', searchTerm: raw.slice(1).trim() };
    }
    if (raw.startsWith('@')) {
      return { effectiveCategory: 'workspace', searchTerm: raw.slice(1).trim() };
    }
    return { effectiveCategory: activeCategory, searchTerm: raw };
  }, [query, activeCategory]);

  const filtered = useMemo(() => {
    let items = allItems;
    if (effectiveCategory !== 'all') {
      items = items.filter((i) => i.category === effectiveCategory);
    }

    // Dynamic prompt item when user types ? with a prompt
    let dynamicPromptItem: PaletteItem | null = null;
    if (query.trim().startsWith('?') && searchTerm) {
      dynamicPromptItem = {
        id: 'ai-custom-query',
        label: `Ask Copilot: "${searchTerm}"`,
        sublabel: 'Send prompt to AI Security Copilot',
        category: 'ai',
        icon: <Sparkle size={15} weight="fill" color="var(--accent-primary)" />,
        keywords: ['ai', searchTerm],
        pinned: true,
      };
    }

    if (!searchTerm) {
      if (effectiveCategory === 'all') {
        return [
          ...allItems.filter((i) => i.category === 'context').slice(0, 4),
          ...allItems.filter((i) => i.category === 'ai').slice(0, 3),
          ...allItems.filter((i) => i.category === 'action').slice(0, 4),
          ...allItems.filter((i) => i.category === 'recent').slice(0, 3),
          ...allItems.filter((i) => i.category === 'navigation').slice(0, 4),
        ];
      }
      return items;
    }

    const matched = items.filter((i) => fuzzyMatch(searchTerm, i));
    if (dynamicPromptItem) {
      return [dynamicPromptItem, ...matched.filter((m) => m.id !== dynamicPromptItem?.id)].slice(0, 25);
    }
    return matched.slice(0, 25);
  }, [effectiveCategory, searchTerm, query, allItems]);

  useEffect(() => {
    setActiveIndex(0);
  }, [filtered.length, effectiveCategory]);

  const navigate = useCallback(
    (item: PaletteItem) => {
      if (item.category === 'ai') {
        closeCommandPalette();
        openCopilot();
        return;
      }
      if (item.action) item.action();
      else if (item.href) router.push(item.href);
      closeCommandPalette();
    },
    [router, closeCommandPalette, openCopilot]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (filtered[activeIndex]) navigate(filtered[activeIndex]);
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCommandPalette();
      }
    },
    [filtered, activeIndex, navigate, closeCommandPalette]
  );

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!commandPaletteOpen) return null;

  const groups: { cat: ItemCategory; items: PaletteItem[] }[] = [];
  let lastCat: ItemCategory | null = null;
  filtered.forEach((item) => {
    if (item.category !== lastCat) {
      groups.push({ cat: item.category, items: [] });
      lastCat = item.category;
    }
    groups[groups.length - 1].items.push(item);
  });

  let gIdx = 0;
  const activeItem = filtered[activeIndex] ?? null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={closeCommandPalette}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(5px)',
          animation: 'fadeIn 0.15s ease-out',
        }}
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-label="Command palette"
        aria-modal="true"
        style={{
          position: 'fixed',
          top: '12%',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10000,
          width: '92vw',
          maxWidth: 680,
          maxHeight: '74vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-xl, 14px)',
          boxShadow: 'var(--shadow-modal, 0 20px 48px rgba(0,0,0,0.4))',
          overflow: 'hidden',
          fontFamily: 'var(--font-sans)',
        }}
      >
        {/* Search Bar Input */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '0 18px',
            height: 54,
            borderBottom: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            flexShrink: 0,
          }}
        >
          <MagnifyingGlass
            size={18}
            color="var(--accent-primary)"
            weight="bold"
            style={{ flexShrink: 0 }}
          />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type '?' for AI, '>' for actions, '/' for navigation, '@' for workspaces…"
            aria-label="Command search"
            aria-autocomplete="list"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14,
              fontWeight: 500,
              color: 'var(--text-primary)',
              fontFamily: 'var(--font-sans)',
              caretColor: 'var(--accent-primary)',
              letterSpacing: '-0.01em',
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <X size={13} />
              </button>
            )}
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                padding: '2px 6px',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-muted)',
              }}
            >
              ESC
            </span>
          </div>
        </div>

        {/* Category Quick Filter Chips */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '8px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
            flexShrink: 0,
            overflowX: 'auto',
          }}
        >
          {[
            { id: 'all', label: 'All', prefix: '' },
            { id: 'action', label: '> Actions', prefix: '>' },
            { id: 'navigation', label: '/ Navigation', prefix: '/' },
            { id: 'ai', label: '? AI Copilot', prefix: '?' },
            { id: 'workspace', label: '@ Workspaces', prefix: '@' },
          ].map((cat) => {
            const isActive = effectiveCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  if (cat.id === 'all') {
                    if (query.startsWith('>') || query.startsWith('/') || query.startsWith('?') || query.startsWith('@')) {
                      setQuery('');
                    }
                  } else {
                    setQuery(cat.prefix);
                  }
                  inputRef.current?.focus();
                }}
                style={{
                  padding: '3px 10px',
                  fontSize: 11,
                  fontWeight: isActive ? 700 : 500,
                  borderRadius: 'var(--radius-pill)',
                  border: `1px solid ${isActive ? 'var(--accent-border)' : 'transparent'}`,
                  backgroundColor: isActive ? 'var(--accent-subtle)' : 'transparent',
                  color: isActive ? 'var(--accent-primary)' : 'var(--text-muted)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all var(--transition-fast)',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Two-Column Body: Left List + Right Preview */}
        <div style={{ display: 'flex', minHeight: 0, flex: 1, overflow: 'hidden' }}>
          {/* Left — Results List */}
          <div
            ref={listRef}
            role="listbox"
            style={{
              flex: '0 0 350px',
              overflowY: 'auto',
              borderRight: '1px solid var(--border-default)',
              scrollbarWidth: 'thin',
              padding: '6px 0',
            }}
          >
            {filtered.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center' }}>
                <MagnifyingGlass
                  size={24}
                  color="var(--text-muted)"
                  style={{ display: 'block', margin: '0 auto 10px', opacity: 0.4 }}
                />
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                  No commands match &ldquo;{searchTerm || query}&rdquo;
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                  Try using &gt; for actions, ? for AI, or / for navigation
                </p>
              </div>
            ) : (
              groups.map((g) => {
                const meta = CAT_META[g.cat] || { label: g.cat, icon: null };
                const startIdx = gIdx;
                const rows = g.items.map((item, li) => {
                  const idx = startIdx + li;
                  gIdx = idx + 1;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      id={`pi-${idx}`}
                      role="option"
                      aria-selected={active}
                      data-idx={idx}
                      onClick={() => navigate(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '8px 14px',
                        border: 'none',
                        background: active ? 'var(--accent-subtle)' : 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background 80ms ease',
                        borderLeft: active ? '2px solid var(--accent-primary)' : '2px solid transparent',
                      }}
                    >
                      <span
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 'var(--radius-sm)',
                          background: active ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                          border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                          fontSize: 13,
                        }}
                      >
                        {item.icon}
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span
                          style={{
                            display: 'block',
                            fontSize: 12,
                            fontWeight: active ? 700 : 500,
                            color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.label}
                        </span>
                        {item.sublabel && (
                          <span
                            style={{
                              display: 'block',
                              fontSize: 10,
                              color: 'var(--text-muted)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              marginTop: 1,
                            }}
                          >
                            {item.sublabel}
                          </span>
                        )}
                      </span>
                      {item.pinned && (
                        <span
                          style={{
                            fontSize: 8,
                            fontWeight: 700,
                            color: 'var(--accent-primary)',
                            background: 'var(--accent-subtle)',
                            border: '1px solid var(--accent-border)',
                            borderRadius: 3,
                            padding: '1px 4px',
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                            flexShrink: 0,
                          }}
                        >
                          PIN
                        </span>
                      )}
                    </button>
                  );
                });
                return (
                  <div key={g.cat}>
                    <div
                      style={{
                        padding: '8px 14px 4px',
                        fontSize: 10,
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        letterSpacing: '0.07em',
                        textTransform: 'uppercase',
                        userSelect: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {meta.icon}
                      <span>{meta.label}</span>
                    </div>
                    {rows}
                  </div>
                );
              })
            )}
          </div>

          {/* Right — Preview Panel */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: activeItem ? 'flex-start' : 'center',
              padding: '22px 20px',
              backgroundColor: 'var(--bg-elevated)',
              overflowY: 'auto',
            }}
          >
            {activeItem ? (
              <>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                    color: 'var(--accent-primary)',
                    fontSize: 20,
                  }}
                >
                  {activeItem.icon}
                </div>
                <p
                  style={{
                    margin: '0 0 4px',
                    fontSize: 15,
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    letterSpacing: '-0.01em',
                    lineHeight: 1.3,
                  }}
                >
                  {activeItem.label}
                </p>
                {activeItem.sublabel && (
                  <p style={{ margin: '0 0 14px', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    {activeItem.sublabel}
                  </p>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: 'var(--accent-primary)',
                      background: 'var(--accent-subtle)',
                      border: '1px solid var(--accent-border)',
                      borderRadius: 'var(--radius-pill)',
                      padding: '2px 8px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {activeItem.category === 'ai'
                      ? 'AI Copilot'
                      : activeItem.category === 'context'
                      ? 'Context Action'
                      : activeItem.category === 'workspace'
                      ? 'Workspace'
                      : activeItem.category === 'recent'
                      ? 'Recent Page'
                      : activeItem.category === 'action'
                      ? 'Operation'
                      : 'Route'}
                  </span>
                  {activeItem.href && (
                    <span
                      style={{
                        fontSize: 10,
                        fontFamily: 'var(--font-mono)',
                        color: 'var(--text-muted)',
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '2px 6px',
                      }}
                    >
                      {activeItem.href}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 16,
                    borderTop: '1px solid var(--border-default)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 2,
                        fontSize: 10,
                        fontWeight: 700,
                        fontFamily: 'var(--font-mono)',
                        padding: '1px 5px',
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: 'var(--bg-card)',
                        border: '1px solid var(--border-default)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <ArrowElbowDownLeft size={10} weight="bold" />
                      ENTER
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {activeItem.category === 'ai' ? 'Execute AI Copilot' : 'Run action or navigate'}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center' }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 10px',
                    fontSize: 18,
                  }}
                >
                  {pageCtx.icon}
                </div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {pageCtx.label} Scope Active
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Showing context-aware suggestions for your current page. Start typing to search everything.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Shortcut Legend */}
        <div
          style={{
            padding: '8px 18px',
            borderTop: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 14 }}>
            {[
              ['↑↓', 'Navigate'],
              ['↵', 'Execute'],
              ['ESC', 'Close'],
            ].map(([k, l]) => (
              <span
                key={l}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  color: 'var(--text-muted)',
                }}
              >
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    padding: '1px 5px',
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {k}
                </span>
                <span>{l}</span>
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkle size={12} weight="fill" color="var(--accent-primary)" />
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
              Pentoolkit Command Engine
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
