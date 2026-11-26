'use client';

import Link from 'next/link';
import { Lock, Star } from '@phosphor-icons/react';
import { useSidebarStore } from '@/lib/store/sideBarStore';

// ─── Types ────────────────────────────────────────────────────────────────────
// Render-level shapes. The app sidebar itself is defined in nav-config.ts;
// the admin and firmware sidebars still pass their own flat workspaces.

export interface NavItem {
  href:   string;
  label:  string;
  exact?: boolean;
  icon:   React.ReactNode;
  tour?:  string;
}

export interface NavWorkspace {
  label: string;
  items: NavItem[];
}

// ─── NavLink ──────────────────────────────────────────────────────────────────
// Styling lives in shell.css — this component only manages state (active,
// pinned) and renders the labelled structure. No inline style mutation.

export function NavLink({
  item, active, onNavigate, locked, allowPinning = true,
}: {
  item: NavItem; active: boolean; onNavigate?: () => void; locked?: boolean; allowPinning?: boolean;
}) {
  const pinned        = useSidebarStore(s => s.isFavorite(item.href));
  const toggleFavorite = useSidebarStore(s => s.toggleFavorite);

  return (
    <div className={`sh-nav-link-row${allowPinning ? ' sh-nav-link-row--pin' : ''}`}>
      <Link
        href={item.href}
        onClick={onNavigate}
        className={`sh-nav-link${active ? ' sh-nav-link--active' : ''}`}
        aria-current={active ? 'page' : undefined}
        data-tour={item.tour}
      >
        {active && <span className="sh-nav-link__indicator" aria-hidden="true" />}
        <span className="sh-nav-link__icon">{item.icon}</span>
        <span className="sh-nav-link__label" title={item.label}>{item.label}</span>
        {locked && <Lock size={12} weight="bold" className="sh-nav-link__lock" aria-label="Upgrade required" />}
        <span className="sh-nav-link__tooltip" aria-hidden="true">{item.label}{locked ? ' (Locked)' : ''}</span>
      </Link>
      {allowPinning && (
        <button
          type="button"
          className={`sh-nav-link__star${pinned ? ' sh-nav-link__star--pinned' : ''}`}
          onClick={(e) => { e.stopPropagation(); toggleFavorite(item.href); }}
          aria-label={`${pinned ? 'Unpin' : 'Pin'} ${item.label}`}
          aria-pressed={pinned}
          title={pinned ? 'Unpin from favorites' : 'Pin to favorites'}
        >
          <Star size={14} weight={pinned ? 'fill' : 'regular'} />
        </button>
      )}
    </div>
  );
}

// ─── SectionLabel ─────────────────────────────────────────────────────────────
// In the collapsed rail this collapses to a divider (pure CSS) so group
// separation is preserved without consuming vertical space.

export function SectionLabel({
  label, current,
}: {
  label: string; current?: boolean;
}) {
  return (
    <div className={`sh-sidebar__group-label${current ? ' sh-sidebar__group-label--current' : ''}`}>
      {label}
    </div>
  );
}
