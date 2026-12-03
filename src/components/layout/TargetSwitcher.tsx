'use client';
// Breadcrumb dropdown that jumps to another target without going back to the list.

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, CaretUpDown, Crosshair, FolderSimple, Globe, MagnifyingGlass, SealCheck, ShieldWarning } from '@phosphor-icons/react';
import { targetsAPI } from '@/features/targets/services/targets.service';

export interface TargetSwitcherOption {
  /** Target id. */
  id: string;
  host: string;
  name?: string | null;
  /** Second line under the host; falls back to the target's name. */
  sub?: string;
  is_group?: boolean;
  is_verified?: boolean;
  /** Where picking this option goes. Defaults to the target's page. */
  href?: string;
}

interface TargetSwitcherProps {
  currentId: string;
  /** Host from the page's breadcrumb override. Only trustworthy when `resolved`. */
  label: string;
  /** True once the page has registered the real host (until then `label` is a raw id). */
  resolved: boolean;
  /**
   * Replaces the default list (every target). Used by AI Pentest to list only the domains it has
   * assessed. Each option carries its own link.
   */
  loadOptions?: () => Promise<TargetSwitcherOption[]>;
}

/** id → host, filled from the list and from resolved labels so switching never flashes a raw id. */
const hostCache = new Map<string, string>();
const CLOSE_MS = 140;
/** Target page › Access › Ownership: where a target gets verified. */
const verifyHref = (id: string) => `/dashboard/targets/${encodeURIComponent(id)}?tab=access&view=ownership`;

export default function TargetSwitcher({ currentId, label, resolved, loadOptions }: TargetSwitcherProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [items, setItems] = useState<TargetSwitcherOption[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => { if (resolved) hostCache.set(currentId, label); }, [resolved, currentId, label]);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  const host = resolved ? label : (hostCache.get(currentId) ?? null);

  // Load the list the first time the menu opens.
  useEffect(() => {
    if (!open || items) return;
    let cancelled = false;
    const load: Promise<TargetSwitcherOption[]> = loadOptions
      ? loadOptions()
      : targetsAPI.list({ limit: 200 }).then(res => res.items);
    load
      .then(list => {
        if (cancelled) return;
        list.forEach(t => hostCache.set(t.id, t.host));
        setItems(list);
      })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [open, items, loadOptions]);

  const close = () => {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(() => { setOpen(false); setClosing(false); }, CLOSE_MS);
  };

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, closing]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!items) return [];
    return q ? items.filter(t => t.host.toLowerCase().includes(q) || (t.name ?? '').toLowerCase().includes(q)) : items;
  }, [items, query]);

  // Keep the keyboard-highlighted row visible.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-kbd]')?.scrollIntoView({ block: 'nearest' });
  }, [active, filtered]);

  const toggle = () => {
    if (open) { close(); return; }
    setFailed(false);
    setQuery('');
    setActive(0);
    setOpen(true);
  };

  const select = (t: TargetSwitcherOption) => {
    hostCache.set(t.id, t.host);
    close();
    if (t.id !== currentId) router.push(t.href ?? `/dashboard/targets/${encodeURIComponent(t.id)}`);
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(i + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && filtered[active]) { e.preventDefault(); select(filtered[active]); }
  };

  return (
    <div ref={rootRef} className="sh-tswitch">
      <button
        type="button"
        className="sh-tswitch__btn"
        aria-haspopup="dialog"
        aria-expanded={open && !closing}
        aria-label={host ? `Current target ${host}. Switch target` : 'Switch target'}
        title="Switch target"
        onClick={toggle}
      >
        <Crosshair size={14} weight="duotone" aria-hidden="true" className="sh-tswitch__lead" />
        {host
          ? <span key={currentId} className="sh-tswitch__label">{host}</span>
          : <span className="sh-tswitch__label-skel" aria-hidden="true" />}
        <CaretUpDown size={13} weight="bold" aria-hidden="true" className="sh-tswitch__caret" />
      </button>

      {open && (
        <div className="sh-tswitch__menu" data-closing={closing || undefined} role="dialog" aria-label="Switch target">
          <div className="sh-tswitch__head">
            <span>Switch target</span>
            {items && <span className="sh-tswitch__count">{items.length}</span>}
          </div>
          <label className="sh-tswitch__search">
            <MagnifyingGlass size={14} aria-hidden="true" />
            <input
              ref={searchRef}
              value={query}
              onChange={e => { setQuery(e.target.value); setActive(0); }}
              onKeyDown={onSearchKey}
              placeholder="Search by host or name"
              aria-label="Search targets"
              autoComplete="off"
              spellCheck={false}
            />
          </label>

          <ul ref={listRef} role="listbox" aria-label="Targets" className="sh-tswitch__list">
            {failed ? (
              <li className="sh-tswitch__empty">Couldn’t load targets. Close and reopen to retry.</li>
            ) : !items ? (
              [0, 1, 2, 3].map(n => <li key={n} className="sh-tswitch__skel" aria-hidden="true" style={{ animationDelay: `${n * 90}ms` }} />)
            ) : items.length === 0 ? (
              <li className="sh-tswitch__empty">{loadOptions ? 'No assessments yet.' : 'No targets yet.'}</li>
            ) : filtered.length === 0 ? (
              <li className="sh-tswitch__empty">No targets match “{query}”.</li>
            ) : filtered.map((t, i) => {
              const current = t.id === currentId;
              const unverified = !t.is_group && t.is_verified === false;
              const sub = t.sub ?? (t.name && t.name !== t.host ? t.name : null);
              return (
                <li key={t.id} role="option" aria-selected={current} className="sh-tswitch__li" style={{ ['--d' as string]: `${Math.min(i, 8) * 24}ms` }}>
                  <button
                    type="button"
                    className="sh-tswitch__item"
                    data-current={current || undefined}
                    data-kbd={i === active || undefined}
                    data-unverified={unverified || undefined}
                    onMouseMove={() => active !== i && setActive(i)}
                    onClick={() => select(t)}
                    title={t.host}
                  >
                    <span className="sh-tswitch__ico" aria-hidden="true">
                      {t.is_group ? <FolderSimple size={15} weight="duotone" /> : <Globe size={15} weight="duotone" />}
                    </span>
                    <span className="sh-tswitch__text">
                      <span className="sh-tswitch__host">{t.host}</span>
                      {sub && <span className="sh-tswitch__sub">{sub}</span>}
                    </span>
                    {t.is_group && <span className="sh-tswitch__tag">Group</span>}
                    {t.is_verified && <SealCheck size={14} weight="fill" className="sh-tswitch__verified" aria-label="Ownership verified" />}
                    {current && <Check size={14} weight="bold" aria-hidden="true" className="sh-tswitch__check" />}
                  </button>
                  {unverified && (
                    <Link
                      href={verifyHref(t.id)}
                      className="sh-tswitch__verify"
                      data-current={current || undefined}
                      title="Ownership not verified. Click to verify this target."
                      aria-label={`${t.host} is not verified. Verify ownership`}
                      onClick={close}
                    >
                      <ShieldWarning size={12} weight="fill" aria-hidden="true" />
                      <span className="sh-tswitch__verify-a">Not verified</span>
                      <span className="sh-tswitch__verify-b">Verify <ArrowRight size={11} weight="bold" aria-hidden="true" /></span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="sh-tswitch__foot">
            <span className="sh-tswitch__keys"><kbd>↑</kbd><kbd>↓</kbd> navigate <kbd>↵</kbd> open</span>
            <Link href={loadOptions ? '/dashboard/ai-pentest' : '/dashboard/targets'} className="sh-tswitch__all" onClick={close}>
              {loadOptions ? 'All assessments' : 'All targets'} <ArrowRight size={12} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
