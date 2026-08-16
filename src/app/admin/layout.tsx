'use client';

// src/app/admin/layout.tsx
// Unified Admin Layout — integrates seamlessly with the primary Pentoolkit AppShell,
// standard Sidebar (with Admin nav item), TopNav (breadcrumbs, org switcher, user menu),
// and shared theme design tokens.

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
                sessionGuard={true}
              >
                <div className="mx-auto w-full min-w-0 max-w-[var(--content-max-width-wide)]">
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
