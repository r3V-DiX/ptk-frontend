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
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <TopNav onMenuClick={() => setMobileOpen(prev => !prev)} />

            <main
              className="flex-1 overflow-auto"
              style={{
                backgroundColor: 'var(--bg-primary)',
                padding: 'var(--page-padding-x)',
              }}
            >
              {children}
            </main>
          </div>
        </div>

        {/* Global modals — session expiry */}
        <GlobalModals />
      </BreadcrumbProvider>
      </NotificationProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}