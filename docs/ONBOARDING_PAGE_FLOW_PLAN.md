# Multi-Page Onboarding Flow Specification & Task Breakdown

## 1. Architecture Overview

Move onboarding from an in-place `/dashboard` interception to dedicated, standalone pages with step-aware navigation, route guarding, and explicit exit/logout controls.

### Complete Flow
1. **Login**: `/login`
2. **Account Type Selection**: `/onboarding/account-type` (Individual vs Business)
3. **Consent Page**: `/onboarding/consent` (Standalone Privacy & Data Processing agreement)
4. **Onboarding Setup**:
   - **Business**: `/onboarding/setup` (Organization & Workspace creation/selection)
   - **Individual**: Automatically skips `/onboarding/setup`
5. **Choose Plans**: `/onboarding/plans` (Plan selection)
6. **Dashboard**: `/dashboard` (Final destination upon completion)

---

## 2. Route Structure & Endpoints

| Route | Description | Actions / Next Step |
|---|---|---|
| `/onboarding` | Root controller / redirector | Auto-redirects to current incomplete step |
| `/onboarding/account-type` | Select account category | Choice determines whether `/onboarding/setup` is shown |
| `/onboarding/consent` | Full-page Privacy Consent | Accept (moves to setup or plans), Decline (Log out / Delete) |
| `/onboarding/setup` | Business Org & Workspace setup | Create/select organization + workspace context |
| `/onboarding/plans` | Select starting tier plan | Complete onboarding -> redirect to `/dashboard` |

---

## 3. Navigation & Header Controls

Every `/onboarding/*` page shares `src/app/onboarding/layout.tsx` featuring:
- **Logo**: Click to return to landing or prompt exit.
- **Visual Stepper**: Shows `Account Type -> Consent -> Setup (if business) -> Plans`.
- **Active User Pill**: Displays the logged-in email.
- **Back Button**: Goes back to the previous onboarding step cleanly.
- **Sign Out / Exit Button**: Clears auth session and redirects immediately to `/login`.

---

## 4. Route Guarding Rules

1. **Unauthenticated user**: Visiting any `/onboarding/*` -> redirected to `/login`.
2. **Completed user**: Visiting any `/onboarding/*` -> redirected to `/dashboard`.
3. **Incomplete user visiting `/dashboard`**: Auto-redirected to their current incomplete step under `/onboarding/*`.

---

## 5. Task Breakdown

### Phase 1: Layout & Core Navigation Shell
- [ ] **Task 1**: Create `OnboardingHeader` component with Back button, Stepper, and Sign Out action.
- [ ] **Task 2**: Create `src/app/onboarding/layout.tsx` to wrap all onboarding subpages in an isolated auth shell.

### Phase 2: Dedicated Step Pages
- [ ] **Task 3**: Build `src/app/onboarding/account-type/page.tsx`.
- [ ] **Task 4**: Build `src/app/onboarding/consent/page.tsx` as a full standalone page.
- [ ] **Task 5**: Build `src/app/onboarding/setup/page.tsx` for organization and workspace creation.
- [ ] **Task 6**: Build `src/app/onboarding/plans/page.tsx` for plan selection.

### Phase 3: Route Protection & Interceptor Refactoring
- [ ] **Task 7**: Refactor `OnboardingGate` in `src/app/dashboard/layout.tsx` to redirect to `/onboarding` instead of overriding dashboard rendering in-place.
- [ ] **Task 8**: Update auth hooks and callback redirects to route new users to `/onboarding/account-type`.
- [ ] **Task 9**: Test end-to-end forward flow, back navigation, logout escape hatch, and route protection.
