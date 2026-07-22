'use client';

// src/app/dashboard/layout.tsx
// Owns all sidebar state so Sidebar + TopNav can stay in sync.
// Auto-collapses on tablet (< 1024px), hides on mobile (< 768px).

import { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import Sidebar from '@/components/layout/Sidebar';
import TopNav from '@/components/layout/TopNav';
import { BreadcrumbProvider } from '@/contexts/breadcrumb-context';
import { ToastProvider } from '@/contexts/toast-context';
import { NotificationProvider } from '@/contexts/notification-context';
import { GlobalModals } from '@/components/ui/GlobalModals';
import { useSessionGuard } from '@/hooks/use-session-guard';
import { CommandPalette } from '@/components/shell/CommandPalette';
import { CopilotDrawer } from '@/components/shell/CopilotDrawer';
import { ConsentProvider } from '@/contexts/consent-context';
import { ConsentWall } from '@/components/consent/ConsentWall';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useSessionGuard();
  // collapsed = icon-only mode (desktop/tablet)
  // mobileOpen = sidebar visible as overlay on mobile
  const [collapsed, setCollapsed]     = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);

  // On mount: auto-collapse sidebar on tablet, keep closed on mobile
  useEffect(() => {
    const apply = () => {
      const w = window.innerWidth;
      if (w < 768) {
        setMobileOpen(false);
      } else if (w < 1024) {
        setCollapsed(true);
      } else {
        setCollapsed(false);
      }
    };
    apply();

    let resizeTimer: NodeJS.Timeout;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const w = window.innerWidth;
        if (w >= 768) setMobileOpen(false);
        if (w < 1024 && w >= 768) setCollapsed(true);
        if (w >= 1024) setCollapsed(false);
      }, 100);
    };

    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
    };
  }, []);

  // Close mobile overlay when clicking the backdrop
  const handleBackdropClick = () => setMobileOpen(false);

  return (
    <ProtectedRoute>
      <ToastProvider>
      <ConsentProvider>
      <NotificationProvider>
      <BreadcrumbProvider>
        <div
          className="flex h-screen overflow-hidden"
          style={{ backgroundColor: 'var(--bg-primary)' }}
        >
          {/* ── Mobile backdrop ─────────────────────────────────────────── */}
          {mobileOpen && (
            <div
              onClick={handleBackdropClick}
              style={{
                position:        'fixed',
                inset:           0,
                zIndex:          40,
                backgroundColor: 'rgba(0, 0, 0, 0.55)',
              }}
            />
          )}

          {/* ── Sidebar ─────────────────────────────────────────────────── */}
          <Sidebar
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            mobileOpen={mobileOpen}
            setMobileOpen={setMobileOpen}
          />

          {/* ── Main area ───────────────────────────────────────────────── */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, maxWidth: '100%', overflow: 'hidden' }}>
            <TopNav onMenuClick={() => setMobileOpen(prev => !prev)} />

            <main
              className="dash-main"
              style={{
                flex:            1,
                overflowY:       'auto',
                overflowX:       'hidden',
                backgroundColor: 'var(--bg-primary)',
                padding:         'var(--page-padding-x)',
                maxWidth:        '100%',
                boxSizing:       'border-box',
              }}
            >
              <style>{`
                @media (max-width: 599px) { .dash-main { padding: 12px !important; } }
              `}</style>
              {children}
            </main>
          </div>
        </div>

        {/* Global modals — session expiry */}
        <GlobalModals />

        {/* Shell-level overlays — float above all layout */}
        <CommandPalette />
        <CopilotDrawer />

        {/* Consent wall — rendered above everything; blocks all interaction until accepted */}
        <ConsentWall />
      </BreadcrumbProvider>
      </NotificationProvider>
      </ConsentProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}