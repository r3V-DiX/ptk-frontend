'use client';

// src/app/firmware/layout.tsx
// Dedicated Firmware & IoT Security Lab Portal Layout — integrates with AppShell,
// dedicated FirmwareSidebar, TopNav, and Pentoolkit design token system.

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import FirmwareSidebar from '@/components/layout/FirmwareSidebar';
import TopNav from '@/components/layout/TopNav';
import { BreadcrumbProvider } from '@/contexts/breadcrumb-context';
import { ToastProvider } from '@/contexts/toast-context';
import { NotificationProvider } from '@/contexts/notification-context';
import { ConsentProvider } from '@/contexts/consent-context';

export default function FirmwarePortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <ToastProvider>
        <ConsentProvider>
          <NotificationProvider>
            <BreadcrumbProvider>
              <AppShell
                sidebar={(mobileOpen, setMobileOpen) => (
                  <FirmwareSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
                )}
                topnav={(onMenuClick) => (
                  <TopNav onMenuClick={onMenuClick} />
                )}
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
