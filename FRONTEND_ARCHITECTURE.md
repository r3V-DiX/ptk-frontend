# Pentoolkit Frontend — Architecture & Enterprise Redesign Reference

> **Purpose:** Complete technical documentation of the current frontend for use in enterprise platform redesign planning.  
> **Scope:** Frontend only (`src/`). No backend changes documented here.  
> **Last analysed:** 2026-07-03

---

## Table of Contents

1. [Folder Structure](#1-folder-structure)
2. [Technology Stack](#2-technology-stack)
3. [Routing Structure](#3-routing-structure)
4. [Layout System](#4-layout-system)
5. [Shared Components](#5-shared-components)
6. [UI Component Library](#6-ui-component-library)
7. [Design System](#7-design-system)
8. [Theme Implementation](#8-theme-implementation)
9. [State Management](#9-state-management)
10. [Data Fetching Architecture](#10-data-fetching-architecture)
11. [Forms](#11-forms)
12. [Tables](#12-tables)
13. [Charts](#13-charts)
14. [Modal / Dialog System](#14-modal--dialog-system)
15. [Notifications](#15-notifications)
16. [Icons](#16-icons)
17. [Authentication Flow](#17-authentication-flow)
18. [Permission Handling](#18-permission-handling)
19. [Responsive Design](#19-responsive-design)
20. [Current Frontend Strengths](#20-current-frontend-strengths)
21. [Current Frontend Weaknesses](#21-current-frontend-weaknesses)
22. [UI Inconsistencies](#22-ui-inconsistencies)
23. [Components That Should Be Reusable](#23-components-that-should-be-reusable)
24. [Technical Debt](#24-technical-debt)
25. [Suggested Enterprise Improvements](#25-suggested-enterprise-improvements)

---

## 1. Folder Structure

```
src/
├── app/                          # Next.js App Router pages
│   ├── (auth)/                   # Auth route group (no layout chrome)
│   │   ├── login/
│   │   ├── register/
│   │   ├── policy/
│   │   └── auth/callback/
│   ├── (marketing)/              # Public marketing pages
│   │   ├── page.tsx              # Landing page
│   │   ├── components/           # Marketing-only components
│   │   └── tools/[name]/
│   ├── admin/                    # Super-admin panel (separate layout)
│   │   ├── dashboard/
│   │   ├── users/
│   │   ├── scans/
│   │   ├── scheduled-scans/
│   │   ├── tools/
│   │   ├── audit-logs/
│   │   ├── system-logs/
│   │   ├── features/
│   │   └── privacy/
│   ├── dashboard/                # Authenticated user app
│   │   ├── page.tsx              # Dashboard home
│   │   ├── layout.tsx            # Dashboard shell (sidebar + topnav)
│   │   ├── scans/
│   │   │   ├── page.tsx          # Scan history (unified)
│   │   │   ├── new/              # New scan wizard
│   │   │   ├── [id]/             # Single scan detail
│   │   │   └── bulk/[id]/        # Bulk scan detail + report
│   │   ├── bulk-scans/           # Bulk scan list
│   │   ├── findings/
│   │   │   ├── page.tsx          # All findings across targets
│   │   │   └── [id]/             # Single finding detail page
│   │   ├── targets/
│   │   │   ├── page.tsx          # Target inventory
│   │   │   └── [id]/             # Target detail (tabbed)
│   │   ├── reports/
│   │   │   ├── page.tsx          # Reports list
│   │   │   ├── [id]/             # Single report
│   │   │   └── bulk/[id]/        # Bulk report
│   │   ├── scheduled-scans/      # Cron-scheduled scans
│   │   ├── tools/                # Tool catalog + detail
│   │   ├── clients/              # Client records (pentesting CRM)
│   │   ├── engagements/          # Pentesting engagements
│   │   │   └── [id]/report/      # Engagement report export
│   │   ├── manual-findings/[id]/ # Manually added findings
│   │   ├── admin/                # User-facing admin tab
│   │   ├── profile/
│   │   └── settings/
│   ├── privacy-policy/
│   └── privacy-center/
│
├── components/                   # Shared/cross-feature components
│   ├── ui/                       # Design system + global UI
│   │   ├── design-system.tsx     # Primary component library
│   │   ├── GlobalModals.tsx      # App-level modals
│   │   ├── ConfirmDialog.tsx     # Standalone confirm dialog
│   │   ├── NotificationBell.tsx  # Bell + dropdown
│   │   ├── ThemeToggle.tsx
│   │   ├── ScoreArc.tsx          # SVG arc for security scores
│   │   ├── SevPills.tsx          # Severity pill group
│   │   ├── StatusBadge.tsx
│   │   ├── TagPill.tsx
│   │   ├── ToolPill.tsx
│   │   ├── CountUp.tsx
│   │   ├── EmptyState.tsx
│   │   └── ToastNotification.tsx
│   ├── layout/                   # App shell components
│   │   ├── Sidebar.tsx
│   │   ├── Sidebar-nav.tsx
│   │   ├── Sidebar-inner.tsx
│   │   ├── TopNav.tsx
│   │   ├── AdminSidebar.tsx
│   │   ├── _admin-nav.tsx
│   │   └── ProtectedRoute.tsx
│   ├── findings/                 # Finding-related components
│   ├── new-scan/                 # New scan wizard
│   │   ├── NewScanForm.tsx       # Wizard orchestrator
│   │   ├── components/           # Step sub-components
│   │   └── shared/               # Wizard-shared types/utils
│   ├── scans/                    # Legacy scan components
│   ├── scheduled-scans/
│   ├── targets/                  # Target modals
│   ├── dashboard/                # Dashboard-specific components
│   └── auth/
│
├── contexts/                     # React Context providers
│   ├── auth-context.tsx
│   ├── breadcrumb-context.tsx
│   ├── notification-context.tsx
│   └── toast-context.tsx
│
├── features/                     # Feature-scoped modules
│   ├── admin/
│   │   ├── hooks/
│   │   └── services/
│   ├── auth/
│   │   ├── hooks/
│   │   └── services/
│   ├── dashboard/
│   │   ├── components/           # Dashboard widgets
│   │   └── services/
│   ├── findings/
│   │   ├── hooks/
│   │   └── services/
│   ├── reports/
│   │   └── services/
│   ├── scans/
│   │   ├── components/           # ScanRow, ScanBadges, etc.
│   │   ├── hooks/
│   │   └── services/
│   ├── settings/
│   │   └── components/
│   └── targets/
│       └── components/           # Target detail tab panels
│
├── hooks/                        # Global custom hooks
│   ├── use-notifications.ts      # SSE notification stream
│   └── use-session-guard.ts      # 30s session health check
│
├── lib/
│   ├── api/
│   │   ├── client.ts             # Axios instances (authClient, ptkClient)
│   │   └── scans.ts              # Scan-specific API helpers
│   ├── auth/
│   │   └── policyRedirect.ts     # Policy gate utility
│   ├── config/
│   ├── store/
│   │   └── sideBarStore.ts       # Zustand sidebar store
│   ├── theme/
│   │   └── ThemeProvider.tsx
│   └── types/
│       └── index.ts              # Shared domain types
│
├── styles/
│   └── themes.css                # All CSS custom properties
│
└── types/
    └── api/
        └── base-response.types.ts # API envelope types
```

---

## 2. Technology Stack

| Category | Technology | Version | Notes |
|----------|-----------|---------|-------|
| Framework | Next.js | ^16.2.4 | App Router, `'use client'` throughout |
| UI Library | React | ^19.2.5 | React 19 |
| Language | TypeScript | ^5 | Strict mode |
| Styling | Tailwind CSS | ^4 | Mostly for utility classes; layout done via inline styles |
| CSS Custom Properties | `src/styles/themes.css` | — | Primary styling mechanism |
| HTTP Client | Axios | ^1.13.5 | Two named instances: `authClient`, `ptkClient` |
| State | Zustand | ^5.0.11 | Sidebar only; everything else is React Context |
| Icons | lucide-react | ^0.576.0 | Exclusively used; heroicons installed but unused |
| Fonts | Geist + Inter + JetBrains Mono | — | Via `next/font/google` |
| Forms | None (hand-rolled) | — | No react-hook-form, formik, or Zod |
| Charts | None (hand-rolled SVG) | — | No recharts, d3, chart.js |
| Validation | None (manual) | — | Field validation written inline per form |
| Testing | None configured | — | No jest, playwright, or vitest setup found |
| Linting | ESLint | ^9 | `eslint-config-next` |

---

## 3. Routing Structure

### Route Groups

| Group | Path Prefix | Layout | Auth |
|-------|-------------|--------|------|
| `(auth)` | `/login`, `/register`, `/policy`, `/auth/callback` | Minimal white panel | None (public) |
| `(marketing)` | `/`, `/tools/[name]` | Full marketing layout | None (public) |
| `dashboard` | `/dashboard/**` | Sidebar + TopNav shell | Required |
| `admin` | `/admin/**` | AdminSidebar + admin topbar | ADMIN role required |

### All Routes

| Route | File | Description |
|-------|------|-------------|
| `/` | `(marketing)/page.tsx` | Landing page |
| `/login` | `(auth)/login/page.tsx` | OTP login + Google OAuth |
| `/register` | `(auth)/register/page.tsx` | OTP registration |
| `/policy` | `(auth)/policy/page.tsx` | Terms/privacy gate |
| `/auth/callback` | `(auth)/auth/callback/page.tsx` | Google OAuth redirect handler |
| `/dashboard` | `dashboard/page.tsx` | KPI dashboard home |
| `/dashboard/scans` | `scans/page.tsx` | Unified scan history (single + bulk) |
| `/dashboard/scans/new` | `scans/new/page.tsx` | New scan wizard (multi-mode) |
| `/dashboard/scans/[id]` | `scans/[id]/page.tsx` | Single scan detail |
| `/dashboard/scans/bulk/[id]` | `scans/bulk/[id]/page.tsx` | Bulk scan detail |
| `/dashboard/scans/bulk/[id]/report` | `scans/bulk/[id]/report/page.tsx` | Bulk scan report |
| `/dashboard/bulk-scans` | `bulk-scans/page.tsx` | Bulk scans list |
| `/dashboard/findings` | `findings/page.tsx` | All findings across targets |
| `/dashboard/findings/[id]` | `findings/[id]/page.tsx` | Single finding full-page detail |
| `/dashboard/targets` | `targets/page.tsx` | Target inventory |
| `/dashboard/targets/[id]` | `targets/[id]/page.tsx` | Target detail (tabbed: Overview/Findings/Scans/Attack Surface) |
| `/dashboard/reports` | `reports/page.tsx` | Reports list |
| `/dashboard/reports/[id]` | `reports/[id]/page.tsx` | Report detail (tabbed) |
| `/dashboard/reports/bulk/[id]` | `reports/bulk/[id]/page.tsx` | Bulk report detail |
| `/dashboard/scheduled-scans` | `scheduled-scans/page.tsx` | Scheduled scans list |
| `/dashboard/scheduled-scans/new` | `scheduled-scans/new/page.tsx` | Create scheduled scan |
| `/dashboard/scheduled-scans/[id]` | `scheduled-scans/[id]/page.tsx` | Scheduled scan detail |
| `/dashboard/scheduled-scans/[id]/edit` | `scheduled-scans/[id]/edit/page.tsx` | Edit scheduled scan |
| `/dashboard/tools` | `tools/page.tsx` | Tool catalog |
| `/dashboard/tools/[id]` | `tools/[id]/page.tsx` | Tool detail + launch form |
| `/dashboard/clients` | `clients/page.tsx` | Client CRM |
| `/dashboard/engagements` | `engagements/page.tsx` | Pentesting engagements |
| `/dashboard/engagements/[id]` | `engagements/[id]/page.tsx` | Engagement detail |
| `/dashboard/engagements/[id]/report` | `engagements/[id]/report/page.tsx` | Engagement report |
| `/dashboard/manual-findings/[id]` | `manual-findings/[id]/page.tsx` | Manual finding edit |
| `/dashboard/profile` | `profile/page.tsx` | User profile + auth methods |
| `/dashboard/settings` | `settings/page.tsx` | Notification prefs + security |
| `/dashboard/admin` | `admin/page.tsx` | User-facing admin (tool config, severity rules) |
| `/admin` | `admin/page.tsx` | Super-admin redirect |
| `/admin/dashboard` | `admin/dashboard/page.tsx` | Super-admin overview |
| `/admin/users` | `admin/users/page.tsx` | User management |
| `/admin/scans` | `admin/scans/page.tsx` | All scans (admin view) |
| `/admin/scheduled-scans` | `admin/scheduled-scans/page.tsx` | All scheduled scans |
| `/admin/tools` | `admin/tools/page.tsx` | Tool config (enable/disable, binary paths) |
| `/admin/audit-logs` | `admin/audit-logs/page.tsx` | Audit trail |
| `/admin/system-logs` | `admin/system-logs/page.tsx` | System/application logs |
| `/admin/features` | `admin/features/page.tsx` | Feature flags |
| `/admin/privacy` | `admin/privacy/page.tsx` | Privacy/data management |

---

## 4. Layout System

### Root Layout (`src/app/layout.tsx`)

- Server component
- Loads `Inter` and `JetBrains_Mono` via `next/font/google`
- Sets `data-theme="light"` on `<html>` (default)
- Wraps all children in `<ThemeProvider>` then `<AuthProvider>`
- Imports `src/app/globals.css`

### Dashboard Layout (`src/app/dashboard/layout.tsx`)

- `'use client'`
- Full application shell: Sidebar + TopNav + main content area
- State: `collapsed` (icon-only sidebar), `mobileOpen` (mobile overlay)
- Responsive behavior:
  - `< 768px`: sidebar hidden; hamburger in TopNav toggles overlay
  - `768px–1023px`: sidebar auto-collapses to icon-only
  - `≥ 1024px`: sidebar fully expanded
- Context providers stacked: `ProtectedRoute` → `ToastProvider` → `NotificationProvider` → `BreadcrumbProvider`
- Calls `useSessionGuard()` for 30-second session health polling
- `<GlobalModals />` rendered outside main scroll area

### Auth Layout (`src/app/(auth)/layout.tsx`)

- `'use client'`
- Forces light theme on mount via `setTheme('light')`
- Minimal wrapper: `<div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>`

### Admin Layout (`src/app/admin/layout.tsx`)

- `'use client'`
- `ProtectedRoute allowedRoles={['ADMIN']}` + `ToastProvider`
- Renders `AdminSidebar` + inline top bar (not shared with dashboard TopNav)
- `data-admin` attribute on root div — activates `[data-admin]` CSS token block in `themes.css`
- Same responsive sidebar logic (1024/768 breakpoints)

### Marketing Layout (`src/app/(marketing)/layout.tsx`)

- Server component
- Imports `marketing.css`
- Wraps children in `<div className="mk-root">`
- No auth, no sidebar

---

## 5. Shared Components

### `src/components/ui/`

| Component | File | Purpose |
|-----------|------|---------|
| Design System | `design-system.tsx` | Full component library — see Section 6 |
| GlobalModals | `GlobalModals.tsx` | Session expired, logout confirm, unsaved changes, confirm dialog |
| ConfirmDialog | `ConfirmDialog.tsx` | Standalone confirm dialog (separate from GlobalModals version) |
| NotificationBell | `NotificationBell.tsx` | Bell icon + unread badge + dropdown panel |
| ThemeToggle | `ThemeToggle.tsx` | Dark/light theme switch |
| ScoreArc | `ScoreArc.tsx` | SVG donut arc for security scores |
| SevPills | `SevPills.tsx` | Row of severity count pills (C/H/M/L/I) |
| StatusBadge | `StatusBadge.tsx` | Scan/engagement/finding status pill |
| TagPill | `TagPill.tsx` | Generic tag chip |
| ToolPill | `ToolPill.tsx` | Tool name monospace pill |
| CountUp | `CountUp.tsx` | Animated number counter |
| EmptyState | `EmptyState.tsx` | Centered empty state with icon + message |
| ToastNotification | `ToastNotification.tsx` | Single toast rendered by notification context |

### `src/components/layout/`

| Component | File | Purpose |
|-----------|------|---------|
| Sidebar | `Sidebar.tsx` | Main collapsible navigation sidebar |
| Sidebar Nav | `Sidebar-nav.tsx` | Nav links/items used by Sidebar |
| Sidebar Inner | `Sidebar-inner.tsx` | Inner content split for collapsed/expanded |
| TopNav | `TopNav.tsx` | Top bar: breadcrumb, theme toggle, bell, user menu |
| AdminSidebar | `AdminSidebar.tsx` | Separate sidebar for `/admin/*` routes |
| Admin Nav | `_admin-nav.tsx` | Nav items for AdminSidebar |
| ProtectedRoute | `ProtectedRoute.tsx` | Client-side auth/role gate; policy redirect |

---

## 6. UI Component Library

All in `src/components/ui/design-system.tsx` — `'use client'`, exported individually.

### Layout & Typography

| Component | Props | Notes |
|-----------|-------|-------|
| `PageHeader` | `title`, `subtitle?`, `count?`, `actions?` | Page-level heading + actions row |
| `SectionHeader` | `title`, `description?`, `actions?` | Section-level heading |
| `Breadcrumb` | `items: { label, href? }[]` | Breadcrumb trail |
| `Divider` | — | 1px separator using `--border-subtle` |
| `Card` | `padding?`, `style?` | Surface card |
| `CardSection` | `label?`, `children` | Section inside a Card |
| `StatCard` | `label`, `value`, `sub?`, `colorWhenPositive?` | KPI metric card |

### Buttons

| Component | Variants | Notes |
|-----------|---------|-------|
| `Button` | `primary / secondary / ghost / danger / success` | Sizes: `sm / md / lg`; supports `icon`, `loading`, `disabled` |

### Form Elements

| Component | Props | Notes |
|-----------|-------|-------|
| `FieldLabel` | `required?` | Label with optional asterisk |
| `FieldNote` | — | Helper/hint text below field |
| `Input` | `error?`, `mono?` | Controlled; focus accent; error border |
| `Textarea` | `rows?`, `error?`, `mono?` | Resizable vertical; same focus logic |
| `Select` | `error?` | Custom arrow; `appearance: none` |
| `FormSection` | `title?` | Card wrapper for a form group |
| `FormGrid` | `cols?` | CSS grid for form fields |

### Badges

| Component | Input Values | Notes |
|-----------|------------|-------|
| `SeverityBadge` | `critical / high / medium / low / info` | Uses `--sev-*-text/bg/border` vars |
| `StatusBadge` | Various status strings | Uses `--status-*` vars |
| `MonoBadge` | `accent / muted` | Monospace font pill |

### Loading States

| Component | Props | Notes |
|-----------|-------|-------|
| `Spinner` | `size?`, `color?` | SVG spinning arc |
| `Skeleton` | `w?`, `h?` | Shimmer box (`.skeleton` CSS class) |
| `SkeletonText` | `lines?` | Stacked shimmer lines |

### Feedback

| Component | Variants | Notes |
|-----------|---------|-------|
| `Alert` | `error / warning / success / info` | Optional `onDismiss` |

### Modal

| Component | Key Props | Notes |
|-----------|-----------|-------|
| `Modal` | `open`, `onClose`, `title`, `subtitle?`, `footer?`, `width?` | Backdrop click closes; default width 480px |
| `ConfirmDialog` (design-system) | `danger / primary`, `loading` | Wraps `Modal`; separate from GlobalModals version |

### Table

| Component | Notes |
|-----------|-------|
| `Table` | `<div>` + `<table>` card wrapper |
| `Th` | Header cell: muted 11px uppercase |
| `Td` | Data cell: 13px primary |
| `TRow` | Row with hover background when `onClick` present |

### Empty State

| Component | Props |
|-----------|-------|
| `EmptyState` | `icon?`, `title`, `description?`, `action?` |

---

## 7. Design System

### Token Architecture

All tokens defined in `src/styles/themes.css`. Zero hardcoded hex allowed in components — CLAUDE.md rule #2.

Three blocks:
1. `:root` — dark theme values (default)
2. `[data-theme="light"]` — light theme overrides
3. Second `:root` block — shared tokens that never change between themes

### Token Categories (Shared / Fixed)

**Spacing** (`--space-xs` 4px → `--space-3xl` 64px)

**Typography**
- Families: `--font-sans` (Inter chain), `--font-mono` (JetBrains Mono chain)
- Sizes: `--text-xs` 11px, `--text-sm` 13px, `--text-base` 14px, `--text-md` 15px, `--text-lg` 18px, `--text-xl` 22px, `--text-2xl` 28px, `--text-3xl` 36px
- Weights: `--font-normal` 400, `--font-medium` 500, `--font-semibold` 600
- Line heights: `--leading-tight` 1.3, `--leading-normal` 1.5, `--leading-relaxed` 1.7

**Border Radius** — `--radius-xs` 3px, `--radius-sm` 5px, `--radius-md` 8px, `--radius-lg` 12px, `--radius-xl` 16px, `--radius-pill` 999px

**Transitions** — `--transition-fast` 120ms ease, `--transition-normal` 200ms ease, `--transition-slow` 320ms ease

**Layout** — `--sidebar-width` 248px, `--sidebar-width-collapsed` 60px, `--topnav-height` 52px, `--content-max-width` 1200px, `--content-max-width-wide` 1440px, `--page-padding-x`, `--page-padding-x-mobile`

**Z-Index** — `--z-base` 0, `--z-raised` 10, `--z-sticky` 100, `--z-overlay` 200, `--z-modal` 300, `--z-toast` 400, `--z-tooltip` 500

### Token Categories (Theme-Switching)

**Backgrounds** — `--bg-primary`, `--bg-secondary`, `--bg-card`, `--bg-elevated`, `--bg-hover`, `--bg-subtle`, `--bg-input`, `--bg-overlay`

**Text** — `--text-primary`, `--text-secondary`, `--text-muted`, `--text-disabled`, `--text-inverse`

**Accent (Indigo)** — `--accent-primary`, `--accent-primary-hover`, `--accent-secondary`, `--accent-subtle`, `--accent-border`

**Borders** — `--border-default`, `--border-strong`, `--border-subtle`, `--border-focus`

**Severity** — 5 levels × 5 variants: `--sev-{level}`, `--sev-{level}-bg`, `--sev-{level}-border`, `--sev-{level}-dot`, `--sev-{level}-text`

**Status Semantic** — `--status-success/warning/error/info/neutral` (each with `-bg`)

**Status Scan-Specific** — `--status-running/queued/done/failed/cancelled` (each with `-bg` and `-border`)

**Engagement Status** — `--status-{scoping/active/review/delivered/archived}-color/bg/border`

**Score Colors** — `--score-excellent/good/fair/poor/critical/up/down/flat`

**Shadows** — `--shadow-xs/sm/md/lg/xl`, `--shadow-card`, `--shadow-modal`, `--shadow-dropdown`

---

## 8. Theme Implementation

### Mechanism

- Default theme: `light` (set on `<html data-theme="light">` in root layout)
- Toggle stored in `localStorage` with key `'ptk-theme'`
- `ThemeProvider` at `src/lib/theme/ThemeProvider.tsx`:
  - `setTheme('dark')` → removes `data-theme` attribute from `<html>` (`:root` = dark)
  - `setTheme('light')` → sets `data-theme="light"` on `<html>`
- Exported hook: `useTheme()` returning `{ theme, setTheme, toggleTheme }`
- `ThemeToggle` component reads `useTheme()` and renders sun/moon icon

### Auth Layout Override

`(auth)/layout.tsx` calls `setTheme('light')` on mount, forcing light mode on all auth pages regardless of user preference.

### Admin Token Override

`[data-admin]` CSS block in `themes.css` overrides accent to a slightly deeper indigo for the admin panel.

### Known Violation

`ActivityChart.tsx` hardcodes `#00ff88` and `#ff4444` — violates the CSS variable rule.

---

## 9. State Management

### Zustand (1 store)

**`src/lib/store/sideBarStore.ts`**
- State: `{ collapsed: boolean }`
- Actions: `toggle()`, `setCollapsed(v: boolean)`
- Persisted to `localStorage` via Zustand `persist` middleware with key `'sidebar-state'`
- Note: The dashboard layout (`layout.tsx`) actually manages sidebar state via local `useState`, duplicating this concern. The Zustand store is partially unused.

### React Context (5 providers)

| Context | Provider | Exported Hook | Scope |
|---------|----------|--------------|-------|
| Auth | `AuthProvider` | `useAuth()` | Root (`app/layout.tsx`) |
| Theme | `ThemeProvider` | `useTheme()` | Root (`app/layout.tsx`) |
| Toast | `ToastProvider` | `useToast()` | Dashboard layout |
| Notifications | `NotificationProvider` | `useNotificationContext()` | Dashboard layout |
| Breadcrumb | `BreadcrumbProvider` | `useBreadcrumb()`, `useSetBreadcrumb()` | Dashboard layout |

### No Global Server State

No React Query, SWR, or Apollo. Every page/component manages its own loading/error/data state via local `useState`. No shared caching, deduplication, or background refresh.

---

## 10. Data Fetching Architecture

### API Client (`src/lib/api/client.ts`)

**Two Axios instances:**

| Instance | Base | Used For |
|----------|------|---------|
| `authClient` | `NEXT_PUBLIC_PTK_URL / localhost:8000` | Auth endpoints only; no auto-unwrap |
| `ptkClient` (default export) | Same | All app endpoints; has response interceptors |

**`ptkClient` response interceptor:**
- Unwraps `{ data: { data: ... } }` envelope automatically
- Paginated responses normalized to `{ items, total, limit, offset, has_more }`
- Blobs/streams pass through untouched
- 401 → fires `'session-expired'` CustomEvent (unless polling `/auth/me` or `/auth/refresh`)
- Paths containing `/briefing`, `/insights`, `/ai` get extended timeout (60s vs 15s default)

**Error normalization:** All errors shaped to `{ success: false, error: { code, status_code, message } }`

### Data Fetching Pattern

Every page/feature component fetches directly:

```
Page mounts
  → useEffect(() => fetchData(), [])
  → ptkClient.get('/api/v1/...')
  → setState({ loading: false, data, error })
```

No abstraction, no caching, no deduplication. Multiple components that need the same data each make independent API calls.

### Polling

Active scan polling implemented per-component in:
- `use-scan-polling.ts` — single scan; `setInterval` every 4s when running, 20s when idle; stops on terminal status
- `scans/page.tsx` — unified list; `setInterval` every 4–20s based on whether active scans exist
- `targets/page.tsx` — background refresh every 60s
- All intervals cleaned up in `useEffect` return

### SSE (Server-Sent Events)

`use-notifications.ts` opens `EventSource` to `/api/v1/notifications/stream`. Exponential backoff reconnect: 2s → 30s max. Closed on component unmount.

### Feature Services

Each feature has a service file for API calls:

| Service | File |
|---------|------|
| Auth | `features/auth/services/auth.service.ts` |
| Admin | `features/admin/services/admin.service.ts` |
| Dashboard | `features/dashboard/services/dashboard.service.ts` |
| Findings | `features/findings/services/findings.service.ts` |
| Reports | `features/reports/services/reports.service.ts` |
| Client/CRM | `features/client/services/` |
| Engagements | `features/engagements/services/` |

---

## 11. Forms

### Pattern

No form library. All forms are hand-rolled with:

- `useState` for each field value
- Inline `onChange` handlers (`e => setState(e.target.value)`)
- Manual validation — conditionals before submit
- Error strings stored as `useState<string | null>`
- Submit via `ptkClient.post/patch` directly or via service method
- `design-system.tsx` components: `Input`, `Textarea`, `Select`, `FormSection`, `FormGrid`, `FieldLabel`, `FieldNote`

### Notable Form Patterns

**Multi-step wizard** (New Scan, `NewScanForm.tsx`):
- Orchestrator manages `step: number` state
- Each step is a separate component rendered by step index
- `ActionBar` component handles back/next/launch buttons
- Step-specific validation before advancing

**Settings forms** (`SettingsPage.tsx`):
- Optimistic update: state updated immediately, then PATCH sent; toast shown on success/error

**Modal forms** (`AddInventoryModal`, `BulkImportModal`, `AddTargetModal`):
- Local state, close on success, error shown inline

### Missing

- No field-level validation library
- No schema validation (no Zod, Yup)
- No form dirty-state tracking
- No auto-save
- No field-level error boundaries

---

## 12. Tables

### Three Distinct Table Implementations

**1. Design-system table** (`design-system.tsx: Table, Th, Td, TRow`)
- Semantic HTML: `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>`
- Card wrapper with border/radius
- `TRow` adds hover background when `onClick` is provided
- Used in: reports, engagements, scheduled scans

**2. CSS grid rows** (inline style + className pattern)
- `display: grid` with explicit `gridTemplateColumns`
- Classes added to both header div and row div for media query hiding
- Pattern: `className="scan-row-grid"` + `<style>{ @media ... .scan-row-grid { ... } }`
- Used in: scans list (`ScanRow.tsx`), targets page, findings page, bulk scans

**3. Admin CSS grid** (globals.css defined)
- Grid column classes defined in `src/app/globals.css`: `.admin-users-grid`, `.admin-logs-grid`, `.admin-audit-grid`, `.admin-scans-grid`, `.admin-sched-grid`, `.admin-tools-grid`, `.admin-privacy-grid`
- Each class has multiple `@media` breakpoints defined in `globals.css`
- Used in: `/admin/**` pages

### Responsive Strategy

Column hiding at breakpoints via `display: none` on both `<th>` and `<td>` of matching columns — class-based, added to both header and data cells.

### Sorting

Implemented per-page with `useState<SortKey>` and `useState<SortDir>`, manual sort in `useMemo`. No shared sort hook.

### Pagination

- `/dashboard/scans` — "Load more" button with offset pagination
- `/dashboard/findings` — Filter-based, no pagination UI (fetches top N)
- `/dashboard/admin/users` — Offset pagination with page buttons
- Most other pages — fetch all (limit 200), no pagination

---

## 13. Charts

No third-party charting library. All charts are hand-written SVG with `ResizeObserver` for responsive width.

### Chart Inventory

| File | Type | Data | Notes |
|------|------|------|-------|
| `features/dashboard/components/ScoreHistoryChart.tsx` | SVG line chart | `{ score, recorded_at }[]` | Responsive via `ResizeObserver`; CSS variable colors; gradient fill; dots colored by score threshold |
| `features/dashboard/components/ActivityChart.tsx` | SVG line chart | Scans vs vulnerabilities over time | **Contains hardcoded hex** `#00ff88`, `#ff4444` violating CSS variable rule |
| `components/ui/ScoreArc.tsx` | SVG arc/donut | Single score value (0-100) | Used in target detail header |

### Chart Pattern

All charts:
1. Initialize `width` state to `0`
2. `useEffect` attaches `ResizeObserver` to container div
3. Render placeholder `<div>` with `ref` until `width > 0`
4. Compute all geometry (xPos, yPos) from `width` and data on each render
5. No animation beyond CSS transitions on dots

---

## 14. Modal / Dialog System

### GlobalModals (`src/components/ui/GlobalModals.tsx`)

Five modals in one file, rendered via `<GlobalModals />` in dashboard layout:

| Modal | Trigger | Z-Index | Dismissible |
|-------|---------|---------|-------------|
| `SessionExpiredModal` | `SESSION_CLEARED_EVENT` or `'session-expired'` CustomEvent | 2000/2001 | No (forced redirect after 30s countdown) |
| `ConfirmDialog` | `open` prop | 1100/1101 | Escape key, backdrop click |
| `UnsavedChangesModal` | `open` prop | 1200/1201 | Escape key (stays on page) |
| `LogoutConfirmModal` | `open` prop | 1400/1401 | Cancel button, loading state |
| `GlobalModals` wrapper | Always mounted | — | Renders `SessionExpiredModal` + global CSS keyframes |

Internal helpers: `Backdrop` (fixed overlay), `ModalShell` (centered card with `slideUp` animation)

### Design-System Modal (`design-system.tsx: Modal`)

Separate from GlobalModals. Used for feature-level modals:
- `open`, `onClose`, `title`, `subtitle?`, `footer?`, `width?` (default 480px)
- Backdrop click calls `onClose`
- Wraps `ConfirmDialog` (design-system version)

### Standalone ConfirmDialog (`src/components/ui/ConfirmDialog.tsx`)

Third confirmation dialog implementation — used by `ScanRow.tsx` and target deletion flows. Rendered via `createPortal(_, document.body)`.

### Modal Inventory (Feature Modals)

| Modal | File |
|-------|------|
| Add Target / Inventory | `components/targets/AddInventoryModal.tsx` |
| Bulk Import Targets | `components/targets/BulkImportModal.tsx` |
| Create Group | `components/targets/CreateGroupModal.tsx` |
| Add Client | Inside `dashboard/clients/page.tsx` |
| Add Engagement | Inside `dashboard/engagements/page.tsx` |
| AI Composer (engagements) | Inside `dashboard/engagements/[id]/page.tsx` |
| Finding Drawer | `components/findings/FindingDrawer.tsx` |

### Issues

- Three separate `ConfirmDialog` implementations exist
- Modal z-indexes are hardcoded per file (1100, 1200, 1400, 2000) with no central registry
- Some modals are inlined inside page components rather than extracted

---

## 15. Notifications

### Two Separate Notification Systems

#### 1. Toast Notifications (UI Feedback)

**File:** `src/contexts/toast-context.tsx`  
**Purpose:** User action feedback (save success, scan launched, errors)  
**Transport:** In-memory only; no backend  
**Auto-dismiss:** 4500ms  
**Max queued:** 5 (older toasts trimmed)  
**Position:** Fixed bottom-right, z-index 9999  
**API:**
```ts
const { toast, success, error, warning, info } = useToast();
success('Profile updated');
error('Failed to load', 'Check your connection');
```

#### 2. Push Notifications (Backend Events)

**File:** `src/hooks/use-notifications.ts` + `src/contexts/notification-context.tsx`  
**Purpose:** Scan completion, failures, critical findings  
**Transport:** `EventSource` (SSE) to `/api/v1/notifications/stream`  
**Reconnect:** Exponential backoff (2s → 30s max)  
**History:** REST `GET /api/v1/notifications/?limit=50`  
**Notification types:** `scan_completed`, `scan_failed`, `critical_finding`  
**Bell badge:** `unread_count` from `useNotificationContext()`  
**Toast bridging:** New notifications trigger `ToastNotification` component  

#### Issue: Color hardcoding in Toast

`toast-context.tsx` uses a `COLORS` record with hardcoded hex values for background/border/text per toast type — violates CSS variable rule.

---

## 16. Icons

**Library:** `lucide-react` exclusively  
**Version:** `^0.576.0`  
**Usage:** 96+ `.tsx` files import from `lucide-react`  
**Rule:** CLAUDE.md rule #3 — "lucide-react only — no heroicons imports"

`@heroicons/react` (^2.2.0) is installed as a dependency but has **zero imports** anywhere in the codebase. It should be removed.

### Common Icons Used

`Shield`, `ArrowLeft`, `ArrowRight`, `ChevronDown`, `ChevronRight`, `Trash2`, `Play`, `RefreshCw`, `Search`, `X`, `Plus`, `Upload`, `Download`, `Bell`, `User`, `Settings`, `AlertTriangle`, `Check`, `SlidersHorizontal`, `Target`, `Layers`, `Clock`, `Mail`, `Link2`, `LogOut`, `Monitor`, `Pencil`

---

## 17. Authentication Flow

### Login (OTP)

```
User enters email
→ POST /api/v1/auth/request-login-otp
→ OTP sent to email
→ User enters 6-digit code
→ POST /api/v1/auth/verify-login-otp { email, code, rememberMe }
→ Backend sets HttpOnly cookie 'r_suite_session'
→ useAuth() → refreshUser() → GET /api/v1/auth/me
→ router.push('/dashboard')
```

### Login (Google OAuth)

```
User clicks "Continue with Google"
→ GET /api/v1/auth/google → returns { url }
→ window.location.href = url
→ Google redirects to /auth/callback?code=...
→ POST /api/v1/auth/google/callback (code)
→ Backend sets HttpOnly cookie
→ router.push('/dashboard')
```

### Microsoft OAuth (also enabled)

Same pattern as Google, using Microsoft OAuth endpoints.

### Registration (OTP)

```
User enters email
→ POST /api/v1/auth/request-register-otp
→ OTP sent
→ User enters code + name
→ POST /api/v1/auth/verify-register-otp
→ Redirected to /policy (terms gate)
→ User accepts policy
→ router.push('/dashboard')
```

### Policy Gate

- `POLICY_FLAG` localStorage key tracks acceptance
- `ProtectedRoute` checks this flag for non-admin users
- All 4 auth bypass paths patched: login, register, auth/callback, ProtectedRoute

### Session Management

- Cookie: `r_suite_session` (HttpOnly, set by backend)
- `useSessionGuard()` polls `GET /api/v1/auth/me` every 30s
- 401 → fires `'session-expired'` CustomEvent → `SessionExpiredModal` shows
- `SESSION_CLEARED_EVENT` fires when backend explicitly clears session
- `logoutFromAllDevices()` in `useAuth` terminates all sessions

### Auth State

```ts
// useAuth() returns:
{
  user: UserProfile | null,
  isAuthenticated: boolean,
  isLoading: boolean,
  features: string[],
  hasFeature: (f: string) => boolean,
  requestLoginOTP, verifyLoginOTP,
  requestRegisterOTP, verifyRegisterOTP,
  refreshUser,
  logout,
  logoutFromAllDevices,
}
```

---

## 18. Permission Handling

### Two Layers

**1. Middleware (server-side)** (`src/middleware.ts`)

- Cookie presence check only — does not decode JWT or check roles
- Redirects unauthenticated requests to `/login?redirect=...&expired=true`
- Role checks are NOT done at middleware level

**2. ProtectedRoute (client-side)** (`src/components/layout/ProtectedRoute.tsx`)

- Reads `useAuth()` for user + isLoading state
- `allowedRoles?: string[]` prop — if provided, checks `user.role`
- Wrong role → redirect to `/dashboard`
- Unauthenticated → redirect to `/login`
- Shows spinner during `isLoading`

### Role Model

Only two roles observed: `'USER'` and `'ADMIN'`

| Area | Access |
|------|--------|
| `/dashboard/**` | Any authenticated user |
| `/dashboard/admin` | Any authenticated user (user-facing admin features) |
| `/admin/**` | ADMIN role only (`allowedRoles={['ADMIN']}` in layout) |

### Feature Flags

`useAuth()` exposes `features: string[]` and `hasFeature(feature: string): boolean`. Features fetched from backend on login. Used to conditionally render UI elements — no enforcement at route level.

### Gaps

- No fine-grained RBAC beyond USER/ADMIN
- No route-level role guards in middleware
- No per-resource permission checks in frontend
- Feature flags are informational — backend must also enforce

---

## 19. Responsive Design

### Strategy

Mixed approach:
- **Primary:** CSS media queries in inline `<style>` blocks co-located with components
- **Secondary:** CSS classes defined in `src/app/globals.css`
- **JS-based:** Some components use `window.innerWidth` check via `useEffect` + `useState` (e.g., `ScanRow.tsx` `isMobile` at ≤700px)
- **Tailwind:** Minimal usage; mostly for utility classes on static elements

### Breakpoints

| px | Used For |
|----|---------|
| 359 | CVSS column hidden in findings table |
| 399 | Scan card padding reduced |
| 400 | Delete label hidden |
| 479 | Status column hidden; stats strip 2-col; form name fields stack |
| 480 | TopNav button labels hidden |
| 539 | Admin filter bar stacks |
| 599 | Dashboard padding 12px; dash-main class |
| 639 | Settings nav becomes horizontal tabs; new scan header icon-only; StatsBar wraps |
| 700 | ScanRow JS breakpoint — card vs grid layout |
| 767 | Target/finding columns hidden; table headers hidden; profile 1-col layout |
| 900 | Dashboard KPI 2-col; quick actions 2-col |
| 1023 | Sidebar auto-collapses; scan TOOLS column hidden |

### Responsive Layout Pattern

For table column hiding:
```
1. Add class to both <th> and matching <td>
2. Add @media rule: .col-class { display: none !important; }
3. Recalculate gridTemplateColumns in the @media rule
```

### Known Responsive Gaps

- New Scan wizard content area not fully responsive on steps beyond Target
- Admin panel (`/admin/**`) has limited mobile treatment
- Finding Drawer uses `100vw` on mobile but drawer overlay logic is incomplete on smallest screens
- TopNav breadcrumb can still overflow on very long IDs at very narrow widths

---

## 20. Current Frontend Strengths

1. **Comprehensive CSS variable system** — near-complete coverage; all semantic tokens for severity, status, score, spacing, typography, and layout; both light and dark modes systematically defined
2. **Clean design language** — Inter/JetBrains Mono pairing; indigo accent; no neon/terminal aesthetic; professional SaaS look consistent with target (Wiz.io, Intruder, Linear)
3. **Multi-mode scan wizard** — well-structured multi-step flow with mode switching (single/bulk/schedule), preset selection, tool configuration, and schedule setup in one orchestrator
4. **Severity system** — 5-level severity (critical/high/medium/low/info) consistently applied with dedicated tokens, badges, pills, bars, and dots throughout
5. **SSE for live notifications** — real-time scan completion/failure notifications with exponential backoff reconnect
6. **Scan polling** — smart polling interval (4s active, 20s idle) that stops on terminal status
7. **Session management** — 30-second session health polling, clean session expiry UX with countdown modal and redirect
8. **Breadcrumb system** — context-based overrides allow pages to set human-readable names for dynamic segments (scan IDs, target hostnames)
9. **Admin panel** — separate `/admin/**` routes with own layout, role guard, and full user/tool/audit management
10. **OTP + OAuth** — both email OTP and Google/Microsoft OAuth supported
11. **Progressive disclosure** — findings grouped by severity, targets with grade scores, scan rows with severity dots
12. **Responsive foundations** — most key pages have mobile breakpoints; scan rows have JS-based card layout
13. **Feature flags** — `hasFeature()` available throughout via context for capability-gating

---

## 21. Current Frontend Weaknesses

1. **No form library** — every form reinvents validation, dirty-state tracking, and error display; inconsistent across pages
2. **No server state management** — no React Query or SWR; no caching, deduplication, stale-while-revalidate, or background refresh; every mount triggers a new API call
3. **No testing** — zero test files found; no jest, playwright, vitest, or testing-library setup
4. **Three ConfirmDialog implementations** — `design-system.tsx`, `GlobalModals.tsx`, `ConfirmDialog.tsx` are all separate with different APIs
5. **Hand-rolled SVG charts** — no chart library means limited interactivity (no tooltips, no zoom, no legends); bug in `ActivityChart.tsx` with hardcoded hex
6. **No schema validation** — no Zod or Yup; API response shapes are trusted without runtime validation
7. **Oversized files** — 5+ files over 350 lines (CLAUDE.md rule); `page.tsx` files that should have been split long ago; `targets/page.tsx` at 901+ lines
8. **Inline style prevalence** — most styling is via inline `style={{}}` objects rather than CSS classes; poor for performance (new object each render), poor for devtools inspection
9. **No Error Boundaries** — no React Error Boundaries; a component crash propagates up and breaks the whole page
10. **Pre-existing TypeScript errors** — 3 known errors in `clients/page.tsx` and `ScansList.tsx` that are not fixed
11. **Zustand store partially unused** — `sideBarStore.ts` exists but dashboard layout duplicates sidebar state in `useState`
12. **No accessibility** — no ARIA labels on interactive custom components, no keyboard navigation on modal focus traps (partial), no skip-links, no screen reader testing
13. **CSS co-location chaos** — responsive rules scattered across: `globals.css`, `themes.css`, per-component `<style>` blocks, and inline `style` objects with no consistent strategy
14. **Dead dependency** — `@heroicons/react` installed but unused; adds ~100KB to node_modules
15. **`--text-faint` dead token** — used in `SettingsPage.tsx` and `SecuritySection` but not defined in `themes.css`; was `--text-muted` historically

---

## 22. UI Inconsistencies

| Area | Inconsistency |
|------|--------------|
| **Confirm dialogs** | Three separate implementations with different prop APIs: `design-system.tsx` (Modal-wrapped), `GlobalModals.tsx` (custom Backdrop/ModalShell), `ConfirmDialog.tsx` (portal-rendered) |
| **Table implementation** | Three different table strategies: semantic HTML table, CSS grid divs, globals.css admin grids — no unified table component |
| **Modal z-indexes** | Hardcoded per file (1100, 1200, 1400, 2000) instead of using `--z-modal` CSS variable |
| **Card borders** | Some cards use `var(--border-default)`, some use `var(--border-subtle)`; inconsistent elevation hierarchy |
| **Button hover** | Some buttons use `onMouseEnter/Leave` inline handlers; some use CSS classes; some use Tailwind hover classes |
| **Toast colors** | `toast-context.tsx` uses hardcoded hex in `COLORS` record; violates CSS variable rule |
| **ActivityChart hex** | `#00ff88` and `#ff4444` hardcoded; `ScoreHistoryChart` uses CSS variables correctly — same component type, different standard |
| **Score display** | `ScoreArc.tsx` (circular) used in some places; letter grade boxes used in targets page; numeric circles used in findings drawer — three different score UIs |
| **Breadcrumb** | TopNav renders URL-parsed breadcrumb; some pages also use their own `<Breadcrumb>` component from design-system.tsx — double breadcrumbs possible |
| **Empty states** | `EmptyState` component from design-system exists but many pages inline their own empty state div |
| **Padding sizes** | Page padding varies: `32px 24px` (profile/settings), `20px 24px` (dashboard header area), `var(--page-padding-x)` (main layout), `16px` (admin) |
| **Font mono usage** | Some pages use `fontFamily: 'var(--font-mono)'` inline; `design-system.tsx` Input has a `mono` prop; inconsistent application |
| **Loading states** | Some pages show skeleton rows; some show a single `<div className="ptk-skeleton">`; some show nothing; no unified loading pattern |
| **Status badge** | `StatusBadge` component exists but many pages render their own status pill inline |
| **Filter bars** | Each page builds its own filter bar; no shared `FilterBar` component |
| **Severity bars** | `SeverityBar` function defined inside `targets/page.tsx` — should be a shared component; separate implementation also in bulk scan pages |

---

## 23. Components That Should Be Reusable

The following are currently inlined in page files or duplicated across multiple locations. They should be extracted to `src/components/ui/`:

| Component | Currently Located | Used In |
|-----------|------------------|---------|
| **SeverityBar** | Defined inside `targets/page.tsx` | Targets, bulk scans, scan detail header |
| **FilterBar** | Inlined per-page | Scans, targets, findings, reports, admin pages |
| **PageStatsStrip** | Inlined per-page (4-card grid) | Dashboard, scans, bulk-scans, targets, findings |
| **SortableColumnHeader** | `SortHeader` inside `targets/page.tsx` | Any sortable table |
| **SearchInput** | Inlined per-page | Scans, targets, findings, reports, admin |
| **LoadMoreButton** | Inlined in `scans/page.tsx` | Scans, admin users, admin audit |
| **TimeAgo** | `timeAgo()` function duplicated in 6+ files | Any row showing relative timestamps |
| **ScanStatusPill** | Partially in `ScanBadges.tsx` | Everywhere scans are shown |
| **ToolPillGroup** | Inlined per-row | Scan rows, bulk scan rows, target scans tab |
| **CheckboxRow** | Inlined in `TargetRow`, `GroupRow` | Any multi-select table |
| **GradeBox** | `scoreToGrade()` + div inside `targets/page.tsx` | Targets, target detail, dashboard |
| **ExpandCollapseRow** | `GroupRow` inside `targets/page.tsx` | Targets groups, any tree-like table |
| **DeleteConfirmButton** | Inline Trash2 + confirm portal | Scan rows, target rows, bulk rows |
| **BulkActionBar** | `MultiSelectBar` inside `targets/page.tsx` | Any multi-select table |
| **PaginatedTable** | No abstraction — every table reinvents | All paginated lists |
| **ChartContainer** | No abstraction — `ResizeObserver` setup duplicated | ScoreHistoryChart, ActivityChart |
| **DataRow** (settings) | `Row` component inside `SettingsPage.tsx` | Settings, profile info sections |
| **SeverityFilterPills** | `SeverityPicker` in `SettingsPage.tsx` | Settings, findings filter |
| **EmptyTableState** | Inlined per-page | All tables |

---

## 24. Technical Debt

### High Priority

| Item | Location | Impact |
|------|----------|--------|
| No form validation library | All forms | Every form reinvents validation; bugs slip through inconsistently |
| No server state (React Query/SWR) | All data fetching | Data staleness, redundant API calls, no optimistic updates, no background refresh |
| No tests | Entire codebase | No regression protection; every change is risky |
| Oversized files (901, 655, 589, 469+ lines) | `targets/page.tsx`, `NewScanForm.tsx`, `ToolsStep.tsx` | Unmaintainable; violates project rules |
| Three ConfirmDialog implementations | `design-system.tsx`, `GlobalModals.tsx`, `ConfirmDialog.tsx` | Confusing; inconsistent UX |
| Pre-existing TypeScript errors (3 known) | `clients/page.tsx`, `ScansList.tsx` (×2) | Build technically has errors; increases risk of more errors being ignored |
| Hardcoded hex in charts | `ActivityChart.tsx`, `toast-context.tsx` | Breaks light/dark theming |

### Medium Priority

| Item | Location | Impact |
|------|----------|--------|
| Zustand sidebar store unused | `sideBarStore.ts` vs `layout.tsx` | Dead code; state source confusion |
| Dead dependency | `@heroicons/react` in `package.json` | Unnecessary install; confuses new developers |
| No error boundaries | Everywhere | Page crashes on component errors |
| No accessibility | All interactive components | Non-compliant; enterprise clients typically require WCAG 2.1 AA |
| `--text-faint` dead token | `SettingsPage.tsx` | Renders as empty string in some browsers |
| Inline style objects everywhere | All components | Performance (object recreation per render); poor devtools UX |
| `scoreToGrade()` duplicated | `targets/page.tsx` + possibly other locations | Multiple sources of truth for score-to-grade mapping |
| `timeAgo()` / `relativeTime()` duplicated | Multiple files | Multiple implementations |
| Chart no-library SVG | `ActivityChart.tsx`, `ScoreHistoryChart.tsx` | No interactivity; no tooltips; limited enterprise chart types |
| No schema validation on API responses | All data fetching | Type mismatches between frontend types and actual backend responses silently fail |

### Low Priority

| Item | Impact |
|------|--------|
| CSS co-location strategy inconsistency | Hard to reason about specificity; duplicated media queries |
| Missing `maxWidth` constraint on many pages | Content stretches too wide on 4K+ monitors |
| Admin panel lacks unified breadcrumb | Navigation context lost |
| Engagement/client pages duplicate bulk of scan page patterns | Maintenance burden |
| `ScoreArc.tsx`, letter-grade box, numeric circle — 3 score display UIs | Visual inconsistency |

---

## 25. Suggested Enterprise Improvements

### 1. Introduce a Server State Library

**Recommendation:** React Query (TanStack Query) v5  
**Benefit:** Automatic caching, background refresh, stale-while-revalidate, deduplication, optimistic updates, loading/error states out of the box  
**Impact:** Eliminate 80% of `useState(loading)` + `useEffect(fetch)` patterns  
**Migration:** Wrap existing `ptkClient` calls in `useQuery`/`useMutation` hooks per feature

### 2. Add a Form Validation Library

**Recommendation:** React Hook Form + Zod  
**Benefit:** Schema-driven validation, field-level errors, dirty-state tracking, TypeScript inference from schemas  
**Impact:** Eliminates inconsistent manual validation across 30+ forms  
**Usage:** Define Zod schema per form → `zodResolver` → `useForm()`

### 3. Add an Enterprise Chart Library

**Recommendation:** Recharts or Tremor  
**Benefit:** Tooltips, legends, responsive by default, accessible, consistent visual language  
**Replace:** `ActivityChart.tsx`, `ScoreHistoryChart.tsx`; add new charts: CVE trend, scan frequency heatmap, finding velocity, team comparison

### 4. Unify the Component Library

**Action:** Consolidate three ConfirmDialog implementations to one  
**Action:** Extract all identified reusable components (Section 23) to `src/components/ui/`  
**Action:** Replace all inline `style={{}}` on structural elements with CSS Modules or a CSS-in-JS approach for better devtools and performance  
**Action:** Create a `FilterBar`, `PageStatsStrip`, `SortableTable` shared component used by all pages

### 5. Introduce Testing Infrastructure

**Recommendation:**
- Unit: Vitest + React Testing Library
- E2E: Playwright
- Test coverage targets: forms (100%), auth flow (100%), critical scan flows (80%)

### 6. Role-Based Access Control (RBAC)

Current system has only USER/ADMIN. Enterprise requires:
- Roles: `OWNER`, `ADMIN`, `ANALYST`, `VIEWER`, `CLIENT` (read-only portal)
- Permission-based gates: `canScan`, `canExport`, `canManageUsers`, `canViewBilling`
- `usePermission(perm: string): boolean` hook
- Server-side enforcement (middleware role checks, not just client-side)

### 7. Audit Trail UI

`/admin/audit-logs` exists but user-facing audit trail is not accessible to non-admin users. Enterprise requirement:
- Per-resource audit history (who changed this scan, finding, target)
- Filterable by actor, action, date range, resource type
- Export to CSV

### 8. Data Tables Upgrade

Replace three table implementations with one enterprise-grade table:
- Column pinning, multi-sort, resizable columns
- Virtual scrolling for large datasets (>1000 rows)
- Export (CSV, XLSX) at table level
- Global search + column-level filters
- **Recommendation:** TanStack Table v8

### 9. Accessibility (WCAG 2.1 AA)

Required for enterprise sales:
- All modals: focus trap on open, return focus on close
- All interactive elements: visible focus indicators
- Skip navigation link
- ARIA labels on icon-only buttons
- Color contrast verified via automated tooling (axe-core)
- Keyboard navigation for dropdowns and custom selects

### 10. Error Handling Architecture

Current state: no error boundaries, errors show blank screens.  
Required:
- React Error Boundary around each major section (sidebar, main content, each tab panel)
- Fallback UI with retry button
- Global error reporting (Sentry or similar)
- Structured error logging — errors surfaced in admin `/system-logs`

### 11. Standardise Responsive Strategy

Current: 3 different approaches (inline `<style>`, `globals.css`, JS breakpoints).  
Recommended:
- Define all breakpoints in `themes.css` as custom properties (`--bp-sm: 640px`, etc.)
- Use CSS Modules or Tailwind responsive classes exclusively
- Remove inline `<style>` blocks; move all responsive rules to component-level `.module.css` files
- Replace JS `isMobile` check with `matchMedia` or CSS container queries

### 12. Enterprise Security UX Features

Missing features that enterprise security platforms require:
- **CVE tracking integration** — link findings to NVD/NIST CVE database entries
- **Remediation workflow** — assign finding to team member, track remediation status, due date
- **SLA/aging** — highlight findings open > 30/60/90 days
- **Risk scoring dashboard** — portfolio-level risk trends, not just per-target
- **Comparison/diff view** — scan-over-scan finding delta (new / resolved / regressed)
- **Bulk finding actions** — bulk accept risk, bulk assign, bulk export
- **Report builder** — custom report templates for different audiences (executive, technical, client)
- **SSO/SAML** — enterprise SSO (no OTP for large teams)
- **API tokens** — for CI/CD integration (trigger scans from pipelines)
- **Webhooks** — push events to external systems (Jira, Slack, PagerDuty)

### 13. Performance

- Replace inline `style={{}}` with CSS classes to eliminate object recreation on every render
- Add `React.memo` / `useMemo` to expensive list components (scan rows, finding rows)
- Lazy-load heavy pages (new scan wizard, reports detail) with `next/dynamic`
- Add skeleton loading states universally (currently inconsistent)
- Implement virtual scrolling on findings and scan lists (can reach thousands of rows)

### 14. Developer Experience

- Add Storybook for component documentation and visual testing
- Add `prettier` with consistent config
- Pin exact versions in `package.json` (currently using `^` for all deps)
- CI pipeline: lint → typecheck → test → build in that order
- Remove dead dependency `@heroicons/react`
- Fix the 3 pre-existing TypeScript errors

---

*End of documentation.*
