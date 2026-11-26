'use client';

import { useId, useState } from 'react';
import { CaretDown, Star } from '@phosphor-icons/react';
import { NavLink } from './Sidebar-nav';
import { navIcon, toNavItem } from './nav-icons';
import { useIsNavLinkLocked } from './use-nav-lock';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import type { NavGroupConfig } from './nav-config';

// ─── NavGroup ─────────────────────────────────────────────────────────────────
// Collapsible parent: the row and the chevron only expand/collapse its children (a
// disclosure: aria-expanded / aria-controls). The parent has its own star toggle
// matching other nav rows, while sub-options have star pinning disabled.
// In the collapsed rail it is an icon-only link to the default child.

export function NavGroup({
  group, activeHref, collapsed, onNavigate, allowPinning = true,
}: {
  group:        NavGroupConfig;
  activeHref:   string | null;
  collapsed:    boolean;
  onNavigate:   () => void;
  allowPinning: boolean;
}) {
  const panelId  = useId();
  const isLocked = useIsNavLinkLocked();

  const pinned         = useSidebarStore(s => s.isFavorite(group.href));
  const toggleFavorite = useSidebarStore(s => s.toggleFavorite);

  const groupActive = group.children.some(c => c.href === activeHref);

  // `null` follows the route; a click overrides it until the route enters or
  // leaves the group again.
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const [wasActive, setWasActive]   = useState(groupActive);
  if (wasActive !== groupActive) {
    setWasActive(groupActive);
    setManualOpen(null);
  }
  const open = manualOpen ?? groupActive;

  const [defaultChild] = group.children;

  if (collapsed) {
    return (
      <NavLink
        item={{ href: defaultChild.href, label: group.label, icon: navIcon(group.icon), tour: group.tour }}
        active={groupActive}
        onNavigate={onNavigate}
        allowPinning={false}
      />
    );
  }

  const toggle = () => setManualOpen(!open);

  return (
    <div className="sh-nav-group">
      <div className="sh-nav-link-row sh-nav-group__row sh-nav-link-row--pin">
        <button
          type="button"
          className={`sh-nav-link sh-nav-link--button${groupActive ? ' sh-nav-link--parent-active' : ''}`}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
          data-tour={group.tour}
        >
          <span className="sh-nav-link__icon">{navIcon(group.icon)}</span>
          <span className="sh-nav-link__label">{group.label}</span>
        </button>

        <div className="sh-nav-group__actions">
          <button
            type="button"
            className="sh-nav-group__toggle"
            onClick={toggle}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={`${open ? 'Collapse' : 'Expand'} ${group.label}`}
          >
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </button>
          {allowPinning && (
            <button
              type="button"
              className={`sh-nav-link__star${pinned ? ' sh-nav-link__star--pinned' : ''}`}
              onClick={(e) => { e.stopPropagation(); toggleFavorite(group.href); }}
              aria-label={`${pinned ? 'Unpin' : 'Pin'} ${group.label}`}
              aria-pressed={pinned}
              title={pinned ? 'Unpin from favorites' : 'Pin to favorites'}
            >
              <Star size={14} weight={pinned ? 'fill' : 'regular'} />
            </button>
          )}
        </div>
      </div>

      <div id={panelId} role="group" aria-label={group.label} className="sh-nav-group__panel" data-open={open} inert={!open}>
        <div className="sh-nav-group__inner">
          {group.children.map(child => (
            <NavLink
              key={child.href}
              item={toNavItem(child)}
              active={child.href === activeHref}
              onNavigate={onNavigate}
              locked={isLocked(child)}
              allowPinning={false}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
