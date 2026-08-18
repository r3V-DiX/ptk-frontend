'use client';

// AppShell — shared layout foundation for Dashboard, Admin, and future modules.
//
// Owns: responsive sidebar transitions, mobile overlay/backdrop (single instance).
// Does NOT own: which sidebar/topnav to render, which providers to wrap.
//
// Usage:
//   <AppShell
//     sidebar={(mobileOpen, setMobileOpen) => <Sidebar ... />}
//     topnav={(onMenuClick) => <TopNav ... />}
//     rootProps={{ 'data-admin': '' }}   // optional root element attributes
//     sessionGuard={true}               // default true; admin can pass false
//   >
//     {children}
//   </AppShell>

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useSidebarStore } from '@/lib/store/sideBarStore';
import { useSessionGuard } from '@/hooks/use-session-guard';
import { FloatingCopilot } from '@/components/shell/FloatingCopilot';
import { PageTransition } from '@/components/layout/PageTransition';
import { SkipLink } from '@/components/foundation/accessibility/SkipLink';

const GlobalModals = dynamic(
  () => import('@/components/ui/GlobalModals').then((mod) => mod.GlobalModals),
  { ssr: false }
);

const CommandPalette = dynamic(
  () => import('@/components/shell/CommandPalette').then((mod) => mod.CommandPalette),
  { ssr: false }
);

const CopilotDrawer = dynamic(
  () => import('@/components/shell/CopilotDrawer').then((mod) => mod.CopilotDrawer),
  { ssr: false }
);

// ─── Breakpoints ─────────────────────────────────────────────────────────────

const BP_MOBILE = 768;   // < this: hide sidebar, use mobile drawer
const BP_TABLET = 1024;  // < this: auto-collapse to icon-only mode

// ─── SessionGuardRunner ───────────────────────────────────────────────────────
// Isolated so AppShell doesn't call hooks conditionally (Rules of Hooks).

function SessionGuardRunner() {
  useSessionGuard();
  return null;
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface AppShellProps {
  children:       React.ReactNode;
  sidebar:        (mobileOpen: boolean, setMobileOpen: (v: boolean) => void) => React.ReactNode;
  topnav:         (onMenuClick: () => void) => React.ReactNode;
  /** Extra props on the root div — use Record<string, unknown> for data-* attrs */
  rootProps?:     React.HTMLAttributes<HTMLDivElement> & Record<string, unknown>;
  sessionGuard?:  boolean;
}

// ─── AppShell ─────────────────────────────────────────────────────────────────

export function AppShell({
  children,
  sidebar,
  topnav,
  rootProps,
  sessionGuard = true,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const setCollapsed = useSidebarStore(s => s.setCollapsed);

  // Drive responsive collapse from window width.
  // The persisted collapsed value in the store is the user's *preference* on desktop;
  // here we override it only when the viewport forces a behaviour change.
  const applyBreakpoint = useCallback(() => {
    const w = window.innerWidth;
    if (w < BP_MOBILE) {
      setMobileOpen(false);
    } else if (w < BP_TABLET) {
      setCollapsed(true);
    } else {
      // On full desktop, restore to whatever was persisted — don't force expand.
      // Only force-collapse when entering tablet zone.
    }
  }, [setCollapsed]);

  useEffect(() => {
    // Deferred initial call avoids synchronous setState in effect body
    const init = setTimeout(() => applyBreakpoint(), 0);

    let timer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const w = window.innerWidth;
        if (w >= BP_MOBILE)                    setMobileOpen(false);
        if (w >= BP_MOBILE && w < BP_TABLET) { setCollapsed(true); }
      }, 100);
    };

    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); clearTimeout(timer); clearTimeout(init); };
  }, [applyBreakpoint, setCollapsed]);

  const { style: rootStyle, ...restRootProps } = rootProps ?? {};

  return (
    <div
      {...restRootProps}
      className="sh-shell-root"
      style={{
        display:         'flex',
        overflow:        'hidden',
        backgroundColor: 'var(--bg-primary)',
        ...rootStyle,
      }}
    >
      {/* ── Skip link — first focusable element, above all chrome ─────── */}
      <SkipLink />

      {/* ── Mobile backdrop — single canonical instance ───────────────────
          Eliminates the duplicate that previously lived in both
          dashboard/layout.tsx and Sidebar.tsx simultaneously.              */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
          style={{
            position:        'fixed',
            inset:           0,
            zIndex:          'var(--z-backdrop)',
            backgroundColor: 'var(--bg-overlay)',
          }}
        />
      )}

      {/* ── Sidebar slot ──────────────────────────────────────────────── */}
      {sidebar(mobileOpen, setMobileOpen)}

      {/* ── Main area ─────────────────────────────────────────────────── */}
      <div style={{
        flex:          1,
        display:       'flex',
        flexDirection: 'column',
        minWidth:      0,
        maxWidth:      '100%',
        overflow:      'hidden',
      }}>
        {topnav(() => setMobileOpen(prev => !prev))}

        <main
          id="main-content"
          tabIndex={-1}
          className="app-shell-main"
          style={{
            flex:            1,
            overflowY:       'auto',
            overflowX:       'hidden',
            backgroundColor: 'inherit',
            maxWidth:        '100%',
            boxSizing:       'border-box',
            outline:         'none',
            // The scroll container must be the containing block for its
            // absolutely-positioned descendants (sr-only headings, card
            // accent bars). Otherwise those resolve to the initial containing
            // block, escape this overflow clip, and extend the document's
            // scrollable overflow — producing a second, page-level scrollbar.
            position:        'relative',
          }}
        >
          {/* The scroll container itself carries no padding — gutters live on the
              inner wrapper so the scrollbar tracks the container edge cleanly and
              no trailing padding renders as a gap after the last section. */}
          <div className="app-shell-content">
            {/* Route-change animation — remounts per pathname, replays ptk-page-enter */}
            <PageTransition>{children}</PageTransition>
          </div>
        </main>
      </div>

      {/* Session guard — isolated to avoid conditional hook call */}
      {sessionGuard && <SessionGuardRunner />}

      {/* Global modals — session expiry fires here for both layouts */}
      <GlobalModals />

      {/* Shell-level overlays — mounted here so they float above all layout */}
      <CommandPalette />
      <CopilotDrawer />
      <FloatingCopilot />
    </div>
  );
}
