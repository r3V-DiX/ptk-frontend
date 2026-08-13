'use client';

import React, { useState, useCallback } from 'react';
import { SidebarInner } from './Sidebar-inner';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useSidebarStore } from '@/lib/store/sideBarStore';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SidebarProps {
  mobileOpen:    boolean;
  setMobileOpen: (v: boolean) => void;
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
// Desktop rail + mobile drawer. Collapse state comes from the persisted
// sideBarStore; the mobile drawer state is transient (page-layout owned).
// Hover-expand of the collapsed rail is a local state flip that adds the
// `sh-sidebar--expanded` class — shell.css turns it into a fixed overlay.
// The mobile backdrop is NOT rendered here — AppShell owns the single
// canonical instance (no duplicate backdrops across shells).

export default function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const collapsed = useSidebarStore(s => s.collapsed);
  const [expanded, setExpanded] = useState(false);
  const mobileTrapRef = useFocusTrap(mobileOpen);

  const openExpand  = useCallback(() => setExpanded(true), []);
  const closeExpand = useCallback(() => setExpanded(false), []);
  const onBlur = useCallback((e: React.FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setExpanded(false);
  }, []);

  return (
    <>
      {/* ── Desktop sidebar ───────────────────────────────────── */}
      <aside
        className={`sh-sidebar${collapsed ? ' sh-sidebar--collapsed' : ''}${collapsed && expanded ? ' sh-sidebar--expanded' : ''}`}
        aria-label="Primary navigation"
        onMouseEnter={collapsed ? openExpand : undefined}
        onMouseLeave={collapsed ? closeExpand : undefined}
        onFocusCapture={collapsed ? openExpand : undefined}
        onBlurCapture={collapsed ? onBlur : undefined}
      >
        <SidebarInner
          isMobile={false}
          collapsed={collapsed}
          expanded={expanded}
          onNavigate={() => setMobileOpen(false)}
        />
      </aside>

      {/* ── Mobile sidebar ────────────────────────────────────── */}
      <aside
        ref={mobileTrapRef as React.Ref<HTMLElement>}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        aria-hidden={!mobileOpen}
        className={`sh-sidebar-mobile${mobileOpen ? ' sh-sidebar-mobile--open' : ''}`}
      >
        <SidebarInner
          isMobile={true}
          collapsed={false}
          expanded={true}
          onNavigate={() => setMobileOpen(false)}
        />
      </aside>
    </>
  );
}
