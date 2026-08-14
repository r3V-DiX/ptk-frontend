# Onboarding Navigation & Trapping Issue — Root Cause & Fix

## 1. Problem Summary

When a new or un-onboarded user registers or logs in, they get trapped inside the onboarding flow without any ability to navigate back, cancel, switch accounts, or log out:

- **Trapped under `/dashboard`**: The onboarding screens render in-place under the `/dashboard` URL instead of a standalone route with proper navigation.
- **Browser "Back" button broken**: Clicking the browser's Back button does not navigate back to login or marketing pages because the user is already authenticated and routed to `/dashboard`, where the gate immediately intercepts rendering again.
- **No exit / sign-out button**: The onboarding screens have no "Log out", "Switch account", or "Cancel" buttons.
- **Dead `onBack` callbacks**: The internal back callbacks in `OnboardingGate.tsx` are hardcoded empty no-op functions (`() => {}`).

---

## 2. Root Cause Analysis

### A. Gate Hijacks Dashboard Layout (`src/app/dashboard/layout.tsx`)
In `ptk-frontend/src/app/dashboard/layout.tsx`:
```tsx
<ProtectedRoute>
  <ToastProvider>
  <ConsentProvider>
  <OnboardingGate>
    <NotificationProvider>
    <BreadcrumbProvider>
      <AppShell ...>
        {children}
      </AppShell>
    </BreadcrumbProvider>
    </NotificationProvider>
  </OnboardingGate>
  ...
</ProtectedRoute>
```
When `OnboardingGate` determines that onboarding is incomplete (`stage !== 'complete'`), it overrides the entire dashboard UI and directly renders the onboarding step components while keeping the URL at `/dashboard`.

---

### B. No-Op `onBack` Handlers in `OnboardingGate.tsx`
In `ptk-frontend/src/features/onboarding/OnboardingGate.tsx` (lines 286–314):
```tsx
if (stage === 'organization-setup') {
  return (
    <OrganizationSetupStep
      onComplete={handleOrganizationSetupComplete}
      onBack={() => {
        // Nothing to go back to: no earlier in-gate step to return to.
      }}
    />
  );
}

if (stage === 'select-plan') {
  return (
    <PlanStep
      plans={plans}
      loading={plansLoading}
      onSelect={handlePlanSelect}
      onBack={() => {
        // No earlier in-gate step to return to from here.
      }}
    />
  );
}
```
The step components are rendered without any functional back actions, leaving the user with only forward-progress buttons.

---

### C. Missing Session Escape Hatch / Header Controls
None of the onboarding components (`OrganizationSetupStep.tsx`, `OrgWorkspaceSetup.tsx`, `PlanStep.tsx`) render a top header bar with:
- Current logged-in user email / identity.
- "Sign Out" / "Log Out" button to clear session and return to `/login`.
- "Switch Account" action.

---

## 3. Recommended Fix

### Step 1: Add a Global Top Header / Escape Hatch to All Onboarding Steps
Add an onboarding header bar (or integrate into `CenteredAuthenticationShell` / `AuthPanel`) that includes:
- Pentoolkit logo (clicking takes user to home or prompts exit).
- User email badge.
- **"Log Out" / "Sign Out" button**: Calls `authService.logout()` / `authServiceV2.logout()` and redirects to `/login`.

### Step 2: Implement Functional `onBack` & State Reversal
- **PlanStep `onBack`**: Allows going back to Organization / Workspace selection stage by clearing active context in `sessionStore` or resetting step selection.
- **OrganizationSetupStep `onBack`**: Provides option to cancel organization creation, log out, or switch to personal account setup.

### Step 3: Route Isolation (Move from `/dashboard` intercept to `/onboarding`)
Instead of mounting `OnboardingGate` silently inside `dashboard/layout.tsx`:
1. If user needs onboarding, `ProtectedRoute` or `useAuth` redirects them to `/onboarding`.
2. `/onboarding` has its own clean layout (no sidebar/dashboard chrome, but with top exit/logout controls).
3. Once onboarding is marked complete, the app redirects to `/dashboard`.
4. If a user directly visits `/dashboard` while onboarding is incomplete, they are cleanly redirected to `/onboarding`.

---

## 4. Key Files to Modify

| File | Change Description |
|------|--------------------|
| `src/features/onboarding/OnboardingGate.tsx` | Wire functional `onBack` handlers and provide a clean TopBar with Logout action. |
| `src/components/onboarding/OrganizationSetupStep.tsx` | Add exit/logout button and handle back action. |
| `src/features/onboarding/PlanStep.tsx` | Add back action handler and sign-out option in header. |
| `src/components/onboarding/OrgWorkspaceSetup.tsx` | Add cancel / sign out button. |
| `src/app/dashboard/layout.tsx` | Coordinate redirect to `/onboarding` or wrap gate with explicit header controls. |
