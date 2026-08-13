'use client';

// src/app/dashboard/layout.tsx
// Thin shell wrapper: layers the dashboard's providers over AppShell.
//
// All layout chrome is owned by AppShell and shared with the Admin portal:
//   - responsive sidebar transitions + the single mobile backdrop
//   - session guard, global modals, skip link
//   - command palette, copilot drawer, floating copilot launcher
//   - page-enter route transition
// This layout only supplies the sidebar/topnav implementations and the
// dashboard-specific providers (notifications, breadcrumbs, consent, toasts).
//
// FE-ONB-V2-1 Part 2 — the OnboardingGate wraps the dashboard provider chain,
// inside ProtectedRoute, as the ONE centralized onboarding decision point.
// While an authenticated user still needs onboarding (org/workspace context,
// business organization creation, or the dummy plan step) the gate renders
// that flow instead of the app shell; once complete it renders this tree
// unchanged.
//
// FE-ONB-V2-2 Part 2 — ConsentProvider/ConsentWall moved OUTSIDE (above)
// OnboardingGate. Two reasons:
//   1. OnboardingGate reads `useConsent()` to gate the business
//      organization-setup stage on consent (organization creation only
//      becomes reachable once consent is already recorded) — it must render
//      INSIDE a real ConsentProvider for that to be anything but the
//      context's hardcoded default (`consentRequired: false`).
//   2. ConsentWall is a full-screen, non-dismissable overlay (Escape blocked,
//      no close button) that must block EVERY onboarding stage (org setup,
//      plan step, etc.), not just the finished application — so it can no
//      longer live inside `{children}`, which only renders once onboarding
//      is 'complete'. ToastProvider still wraps both (ConsentWall reports
//      accept/error toasts).

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { OnboardingGate } from '@/features/onboarding/OnboardingGate';
import { AppShell } from '@/components/layout/AppShell';
import Sidebar from '@/components/layout/Sidebar';
import TopNav from '@/components/layout/TopNav';
import { BreadcrumbProvider } from '@/contexts/breadcrumb-context';
import { ToastProvider } from '@/contexts/toast-context';
import { NotificationProvider } from '@/contexts/notification-context';
import { ConsentProvider } from '@/contexts/consent-context';
import { ConsentWall } from '@/components/consent/ConsentWall';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <ToastProvider>
      <ConsentProvider>
      <OnboardingGate>
      <NotificationProvider>
      <BreadcrumbProvider>
        <AppShell
          sidebar={(mobileOpen, setMobileOpen) => (
            <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
          )}
          topnav={(onMenuClick) => (
            <TopNav onMenuClick={onMenuClick} />
          )}
        >
          {children}
        </AppShell>
      </BreadcrumbProvider>
      </NotificationProvider>
      </OnboardingGate>

      {/* Consent wall — floats above everything, including onboarding steps
          (org setup, plan step), until accepted. Sibling of OnboardingGate,
          not inside its children, so it blocks regardless of onboarding stage. */}
      <ConsentWall />
      </ConsentProvider>
      </ToastProvider>
    </ProtectedRoute>
  );
}
