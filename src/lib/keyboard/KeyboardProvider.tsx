// src/lib/keyboard/KeyboardProvider.tsx
// F1 Global Providers — Keyboard. A single window keydown listener and a
// registration registry so any component can declare keyboard shortcuts
// without wiring its own listeners.
//
// Key format: modifiers + key joined with '+', e.g. 'mod+k', 'shift+mod+p',
// 'escape', 'alt+1'. 'mod' means Ctrl on Windows/Linux, Cmd on macOS.
//
// Matching semantics (predictable, not surprising):
//  - The most recently registered matching shortcut wins (reversed iteration).
//    This lets a dialog/page override a global default by mounting later.
//  - Scoped shortcuts fire only while their scope is the TOP of the active
//    scope stack (nested overlays push scopes; the frontmost wins).
//  - Bare (no-modifier) shortcuts are suppressed while typing in an input
//    unless the shortcut opts in with allowInInput.
'use client';

import { createContext, useCallback, useContext, useEffect, useRef, ReactNode } from 'react';

// ── Shortcut spec parsing ─────────────────────────────────────────────────────

interface ParsedShortcut {
  key: string;
  mod?: boolean;
  ctrl?: boolean;
  meta?: boolean;
  alt?: boolean;
  shift?: boolean;
}

const KEY_ALIASES: Record<string, string> = {
  ' ': 'space',
  esc: 'escape',
  escape: 'escape',
  enter: 'enter',
  tab: 'tab',
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  backspace: 'backspace',
  delete: 'delete',
  home: 'home',
  end: 'end',
  pageup: 'pageup',
  pagedown: 'pagedown',
  '/': 'slash',
};

function parseShortcut(spec: string): ParsedShortcut | null {
  const parsed: ParsedShortcut = { key: '' };
  for (const raw of spec.toLowerCase().split('+')) {
    const part = raw.trim();
    switch (part) {
      case 'mod':   parsed.mod = true; break;
      case 'ctrl':  parsed.ctrl = true; break;
      case 'meta':  parsed.meta = true; break;
      case 'alt':   parsed.alt = true; break;
      case 'shift': parsed.shift = true; break;
      default:      parsed.key = KEY_ALIASES[part] ?? part; break;
    }
  }
  return parsed.key ? parsed : null;
}

function eventKey(e: KeyboardEvent): string {
  if (!e || typeof e.key !== 'string') return '';
  const k = e.key.toLowerCase();
  return KEY_ALIASES[k] ?? k;
}

function specMatches(spec: ParsedShortcut, e: KeyboardEvent): boolean {
  if (!e || typeof e.key !== 'string') return false;
  const k = eventKey(e);
  if (!k || spec.key !== k) return false;
  // Bare shortcuts (no modifier declared) must never fire while Ctrl/Cmd/Alt
  // is held. Otherwise a bare 'r' hijacks Ctrl+R (browser refresh), 'n'
  // hijacks Ctrl+N (new window), 'i' hijacks Ctrl+I (inspect) — the handler
  // calls preventDefault() and replaces the browser's native action with a
  // router push, which is what redirected /dashboard refreshes off-page.
  const bare = spec.mod === undefined && spec.ctrl === undefined && spec.meta === undefined && spec.alt === undefined;
  if (bare && (e.ctrlKey || e.metaKey || e.altKey)) return false;
  if (spec.mod !== undefined && spec.mod !== (e.ctrlKey || e.metaKey)) return false;
  if (spec.ctrl !== undefined && spec.ctrl !== (e.ctrlKey && !e.metaKey)) return false;
  if (spec.meta !== undefined && spec.meta !== (e.metaKey && !e.ctrlKey)) return false;
  if (spec.alt !== undefined && spec.alt !== e.altKey) return false;
  if (spec.shift !== undefined && spec.shift !== e.shiftKey) return false;
  return true;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' ||
    target.isContentEditable || target.getAttribute('role') === 'textbox'
  );
}

// ── Registry types ────────────────────────────────────────────────────────────

interface ShortcutRegistration {
  parsed: ParsedShortcut;
  hasModifier: boolean;
  scope?: string;
  allowInInput: boolean;
  preventDefault?: boolean;
  handler: (e: KeyboardEvent) => void;
}

export interface UseShortcutOptions {
  /** Only fires while this scope is topmost on the active scope stack. */
  scope?: string;
  /** Allow the shortcut while typing in an input/textarea. */
  allowInInput?: boolean;
  /** Prevent the default browser behavior (default true). */
  preventDefault?: boolean;
  /** Disable without unregistering. */
  enabled?: boolean;
}

interface KeyboardContextValue {
  register: (s: ShortcutRegistration) => () => void;
  pushScope: (scope: string) => () => void;
}

const KeyboardContext = createContext<KeyboardContextValue>({
  register: () => () => {},
  pushScope: () => () => {},
});

// ── Provider ──────────────────────────────────────────────────────────────────

export function KeyboardProvider({ children }: { children: ReactNode }) {
  const registryRef = useRef<ShortcutRegistration[]>([]);
  const scopesRef = useRef<string[]>([]);

  const register = useCallback((s: ShortcutRegistration) => {
    registryRef.current.push(s);
    return () => {
      registryRef.current = registryRef.current.filter((x) => x !== s);
    };
  }, []);

  const pushScope = useCallback((scope: string) => {
    scopesRef.current = [...scopesRef.current, scope];
    return () => {
      scopesRef.current = scopesRef.current.filter((s) => s !== scope);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // IME composition — don't hijack.
      if (e.isComposing) return;

      const editable = isEditableTarget(e.target);
      const topScope = scopesRef.current[scopesRef.current.length - 1] ?? null;

      // Most-recently-registered wins; stop at the first match.
      for (let i = registryRef.current.length - 1; i >= 0; i--) {
        const s = registryRef.current[i];
        if (!specMatches(s.parsed, e)) continue;
        if (editable && !s.allowInInput && !s.hasModifier) continue;
        if (s.scope && s.scope !== topScope) continue;
        if (s.preventDefault !== false) e.preventDefault();
        s.handler(e);
        break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value = { register, pushScope };

  return <KeyboardContext.Provider value={value}>{children}</KeyboardContext.Provider>;
}

// ── Hooks ─────────────────────────────────────────────────────────────────────

/**
 * Register a keyboard shortcut. The handler is kept in a ref so callers can
 * close over fresh state without re-registering on every render.
 */
export function useShortcut(
  key: string,
  handler: (e: KeyboardEvent) => void,
  options?: UseShortcutOptions,
) {
  const { register } = useContext(KeyboardContext);
  const handlerRef = useRef(handler);
  // Keep the latest handler without re-registering (registration is keyed on
  // the shortcut spec, not the handler identity). Updated in an effect so the
  // ref is never written during render (react-hooks/refs).
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (options?.enabled === false) return;

    const parsed = parseShortcut(key);
    if (!parsed) return; // invalid spec — ignore silently

    const unregister = register({
      parsed,
      hasModifier: Boolean(parsed.mod || parsed.ctrl || parsed.meta || parsed.alt),
      scope: options?.scope,
      allowInInput: options?.allowInInput ?? false,
      preventDefault: options?.preventDefault,
      handler: (e) => handlerRef.current(e),
    });

    return unregister;
  }, [register, key, options?.scope, options?.allowInInput, options?.preventDefault, options?.enabled]);
}

/**
 * Push a keyboard scope while the component is mounted. Scoped shortcuts
 * (useShortcut with a `scope`) fire only when their scope is the topmost one —
 * e.g. an open dialog pushes 'dialog', and dialog-scoped shortcuts take over
 * until it closes.
 */
export function useKeyboardScope(scope: string) {
  const { pushScope } = useContext(KeyboardContext);
  useEffect(() => pushScope(scope), [pushScope, scope]);
}
