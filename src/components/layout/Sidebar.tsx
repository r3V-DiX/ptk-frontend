'use client';

import React from 'react';
import { SidebarInner } from './Sidebar-inner';
import { useFocusTrap } from '@/hooks/use-focus-trap';

// ─── Types ────────────────────────────────────────────────────────────────────

interface SidebarProps {
  collapsed:     boolean;
  setCollapsed:  (v: boolean) => void;
  mobileOpen:    boolean;
  setMobileOpen: (v: boolean) => void;
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

export default function Sidebar({
  collapsed, setCollapsed, mobileOpen, setMobileOpen,
}: SidebarProps) {
  const mobileTrapRef = useFocusTrap(mobileOpen);
  return (
    <>
      {/* ── Desktop sidebar ───────────────────────────────────── */}
      <aside
        className="sidebar-desktop"
        style={{
          display:         'flex',
          flexDirection:   'column',
          flexShrink:      0,
          width:           collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)',
          minWidth:        collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)',
          maxWidth:        collapsed ? 'var(--sidebar-width-collapsed)' : 'var(--sidebar-width)',
          transition:      'width 200ms ease, min-width 200ms ease, max-width 200ms ease',
          borderRight:     '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-secondary)',
          overflow:        'hidden',
          height:          '100vh',
          position:        'sticky',
          top:             0,
        }}
      >
        <SidebarInner
          isMobile={false}
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          setMobileOpen={setMobileOpen}
        />
      </aside>

      <style>{`
        @media (max-width: 767px) {
          .sidebar-desktop { display: none !important; }
        }
      `}</style>

      {/* ── Mobile backdrop ───────────────────────────────────── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position:   'fixed',
            inset:      0,
            zIndex:     40,
            background: 'var(--bg-overlay)',
          }}
        />
      )}

      {/* ── Mobile sidebar ────────────────────────────────────── */}
      <aside
        ref={mobileTrapRef as React.Ref<HTMLElement>}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        style={{
          position:        'fixed',
          top:             0,
          left:            0,
          bottom:          0,
          zIndex:          50,
          width:           'var(--sidebar-width-mobile)',
          maxWidth:        '85vw',
          backgroundColor: 'var(--bg-secondary)',
          borderRight:     '1px solid var(--border-default)',
          transform:       mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition:      'transform 220ms ease',
          display:         'flex',
          flexDirection:   'column',
          overflow:        'hidden',
          boxShadow:       mobileOpen ? 'var(--shadow-md)' : 'none',
        }}
        aria-hidden={!mobileOpen}
      >
        <SidebarInner
          isMobile={true}
          collapsed={false}
          setCollapsed={setCollapsed}
          setMobileOpen={setMobileOpen}
        />
      </aside>
    </>
  );
}
