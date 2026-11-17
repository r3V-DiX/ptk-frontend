'use client';

// src/app/admin/layout.tsx
// Unified Admin Layout — integrates seamlessly with the primary Pentoolkit AppShell,
// standard Sidebar (with Admin nav item), TopNav (breadcrumbs, org switcher, user menu),
// and shared theme design tokens.

import { useEffect } from 'react';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import AdminSidebar from '@/components/layout/AdminSidebar';
import TopNav from '@/components/layout/TopNav';
import { BreadcrumbProvider } from '@/contexts/breadcrumb-context';
import { ToastProvider } from '@/contexts/toast-context';
import { NotificationProvider } from '@/contexts/notification-context';
import { ConsentProvider } from '@/contexts/consent-context';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.getAttribute('data-theme');
    root.setAttribute('data-theme', 'light');

    return () => {
      if (previousTheme) {
        root.setAttribute('data-theme', previousTheme);
      } else {
        root.removeAttribute('data-theme');
      }
    };
  }, []);
  return (
    <ProtectedRoute requirePlatformAdmin>
      <ToastProvider>
        <ConsentProvider>
          <NotificationProvider>
            <BreadcrumbProvider>
              <AppShell
                sidebar={(mobileOpen, setMobileOpen) => (
                  <AdminSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
                )}
                topnav={(onMenuClick) => (
                  <TopNav onMenuClick={onMenuClick} />
                )}
                rootProps={{ 'data-admin': '' }}
                sessionGuard={true}
              >
                <div className="w-full min-w-0 max-w-[1680px] mx-auto space-y-6">
                  {children}
                </div>
              </AppShell>
            </BreadcrumbProvider>
          </NotificationProvider>
        </ConsentProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}
