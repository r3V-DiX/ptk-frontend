# Design System Inventory — Pentoolkit Frontend v2
> Generated 2026-07-03 · Read-only audit. No redesign suggested.

---

## Table of Contents

1. [Typography](#1-typography)
2. [Spacing](#2-spacing)
3. [Colors & Token System](#3-colors--token-system)
4. [Buttons](#4-buttons)
5. [Cards](#5-cards)
6. [Tables](#6-tables)
7. [Badges](#7-badges)
8. [Forms](#8-forms)
9. [Inputs](#9-inputs)
10. [Dropdowns & Selects](#10-dropdowns--selects)
11. [Tabs](#11-tabs)
12. [Sidebars](#12-sidebars)
13. [Navigation](#13-navigation)
14. [Dialogs & Drawers](#14-dialogs--drawers)
15. [Charts & Data Visualization](#15-charts--data-visualization)
16. [Icons](#16-icons)
17. [Loading States](#17-loading-states)
18. [Empty States](#18-empty-states)
19. [Error States](#19-error-states)
20. [Responsive Behavior](#20-responsive-behavior)
21. [Component Consistency](#21-component-consistency)
22. [Design Inconsistencies](#22-design-inconsistencies)
23. [Reusable Design Tokens](#23-reusable-design-tokens)
24. [Missing Enterprise Components](#24-missing-enterprise-components)
25. [Missing Accessibility Features](#25-missing-accessibility-features)

---

## 1. Typography

### Font Families

| Token | Value | Usage |
|---|---|---|
| `--font-sans` | `var(--font-inter, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif)` | All UI text |
| `--font-mono` | `var(--font-jetbrains, 'JetBrains Mono', 'Fira Code', monospace)` | IDs, hostnames, CVEs, code, raw output |

**Loaded via:** `next/font/google` in [src/app/layout.tsx](src/app/layout.tsx) — injects `--font-inter` and `--font-jetbrains` CSS variables onto `<html>` and `<body>`.

**Known issue:** [src/app/globals.css](src/app/globals.css) (line 6) re-declares `--font-sans: 'Inter', ...` (static string), overriding the themes.css declaration that references `var(--font-inter)`. The `body` rule also uses `var(--font-inter, 'Inter', ...)` directly, bypassing `--font-sans` entirely. Additionally, a redundant `<link>` to `fonts.googleapis.com` double-loads Inter (the `next/font` import already handles this optimally).

### Font Size Scale

All tokens in [src/styles/themes.css](src/styles/themes.css):

| Token | Value | Typical Use |
|---|---|---|
| `--text-xs` | 11px | Section labels, chip metadata |
| `--text-sm` | 13px | Table cells, body copy, badges |
| `--text-base` | 15px | Default UI text, page headers |
| `--text-md` | 15px | (alias of base) |
| `--text-lg` | 17px | Sub-headings |
| `--text-xl` | 20px | Section titles |
| `--text-2xl` | 24px | KPI values, stat numbers |
| `--text-3xl` | 36px | Large display numbers |

**Observed in practice:**
- Page titles: 15–17px via `PageHeader` in design-system.tsx
- KPI values: 26–28px inline styles (Dashboard)
- Table headers: 11px uppercase with `0.04em` letter-spacing
- Meta chips / badges: 10–11px

### Font Weight

Not tokenized. Used values: `400` (body), `500` (secondary labels), `600` (nav active, column headers), `700` (KPI values, page titles). Applied via inline `fontWeight` props throughout.

### Line Height

Not tokenized. Applied inline where needed (e.g., `lineHeight: '1.5'` on body text in drawers).

---

## 2. Spacing

### Spacing Scale

Defined in [src/styles/themes.css](src/styles/themes.css):

| Token | Value |
|---|---|
| `--space-xs` | 4px |
| `--space-sm` | 8px |
| `--space-md` | 12px |
| `--space-lg` | 16px |
| `--space-xl` | 24px |
| `--space-2xl` | 32px |
| `--space-3xl` | 64px |

**Usage in practice:** The spacing tokens are rarely used directly. Most components apply spacing via inline `padding`, `margin`, `gap` values hardcoded in pixels (e.g., `padding: '12px 16px'`, `gap: 8`). The tokens exist but adoption is low outside of themes.css itself.

### Layout Constants

| Token | Value | Usage |
|---|---|---|
| `--sidebar-width` | 248px | Desktop nav sidebar |
| `--topnav-height` | 52px | Top navigation bar |
| `--content-max-width` | 1200px | Main content area |
| `--page-padding-x` | 24px (implied from usage) | Page horizontal padding |

**Admin sidebar:** `--admin-sidebar-w: 220px`, `--admin-sidebar-w-sm: 56px` (collapsed)

---

## 3. Colors & Token System

### Architecture

- Single source of truth: [src/styles/themes.css](src/styles/themes.css)
- Dark theme: `:root` (default)
- Light theme: `[data-theme="light"]` selector
- `data-theme="light"` is hardcoded on `<html>` in [src/app/layout.tsx](src/app/layout.tsx) — dark theme is the CSS default but never rendered without the ThemeProvider overriding the attribute

### Background Tokens

| Token | Dark | Light |
|---|---|---|
| `--bg-primary` | `#0F172A` | `#F1F5F9` |
| `--bg-secondary` | `#1E293B` | `#E2E8F0` |
| `--bg-card` | `#1E293B` | `#FFFFFF` |
| `--bg-elevated` | `#273548` | `#F8FAFC` |
| `--bg-hover` | `#2D3F57` | `#E2E8F0` |
| `--bg-input` | `#0F172A` | `#FFFFFF` |
| `--bg-overlay` | `rgba(0,0,0,0.65)` | `rgba(0,0,0,0.35)` |
| `--bg-base` | **UNDEFINED** | **UNDEFINED** |

> `--bg-base` is referenced in `globals.css` body rule and `ProtectedRoute.tsx` but is never defined. The body background resolves to `unset`. Correct token is `--bg-primary`.

### Text Tokens

| Token | Dark | Light |
|---|---|---|
| `--text-primary` | `#F1F5F9` | `#0F172A` |
| `--text-secondary` | `#94A3B8` | `#475569` |
| `--text-muted` | `#64748B` | `#94A3B8` |
| `--text-faint` | `#475569` | `#CBD5E1` |
| `--text-inverse` | `#0F172A` | `#F1F5F9` |
| `--text-link` | `#818CF8` | `#4F46E5` |

### Accent Tokens

| Token | Dark | Light |
|---|---|---|
| `--accent-primary` | `#6366F1` (indigo) | `#4F46E5` |
| `--accent-secondary` | `#818CF8` | `#6366F1` |
| `--accent-subtle` | `rgba(99,102,241,0.1)` | `rgba(79,70,229,0.08)` |
| `--accent-border` | `rgba(99,102,241,0.3)` | `rgba(79,70,229,0.25)` |
| `--accent-muted` | `#4338CA` | `#4338CA` |

### Border Tokens

| Token | Dark | Light |
|---|---|---|
| `--border-default` | `#1E293B` | `#E2E8F0` |
| `--border-subtle` | `#273548` | `#F1F5F9` |
| `--border-strong` | `#334155` | `#CBD5E1` |
| `--border-focus` | `var(--accent-primary)` | same |

### Severity Tokens (5 tiers × 4 variants)

| Severity | `-bg` | `-border` | `-dot` | `-text` |
|---|---|---|---|---|
| `--sev-critical-*` | dark red bg | `#DC2626` | `#EF4444` | `#EF4444` |
| `--sev-high-*` | dark orange bg | `#EA580C` | `#F97316` | `#F97316` |
| `--sev-medium-*` | dark amber bg | `#D97706` | `#F59E0B` | `#F59E0B` |
| `--sev-low-*` | dark blue bg | `#2563EB` | `#3B82F6` | `#3B82F6` |
| `--sev-info-*` | dark gray bg | `#6B7280` | `#94A3B8` | `#94A3B8` |

### Status Tokens

**Semantic status** (`--status-success/warning/error/info/neutral`): each has base color + `-bg` + `-border` variants.

**Scan status** (`--scan-running/queued/done/failed/cancelled`): color + text variants.

**Engagement status** (`--eng-scoping/active/review/delivered/archived`): color + text variants.

**Finding status** (`--finding-open/fixed/accepted_risk/false_positive/draft`): color + text variants.

### Score / Health Colors

`--score-excellent → --score-good → --score-fair → --score-poor → --score-critical`

### Shadow Tokens

`--shadow-xs` through `--shadow-xl` + `--shadow-card`, `--shadow-modal`, `--shadow-dropdown`

### Admin Portal Token Namespace

Separate `[data-admin]` block: `--admin-accent: #e11d48` (rose), `--admin-bg-primary/secondary`, `--admin-sidebar-w`, `--admin-*` tokens. Fully isolated from the main app token namespace.

### Legacy Alias Tokens (still in active use)

| Legacy Token | Points To | Active Uses |
|---|---|---|
| `--bg-base` | **undefined** | `globals.css`, `ProtectedRoute`, `ScanForm` |
| `--warn` | `#F59E0B` | ~15 locations across findings, scans, UI |
| `--warn-dim` | `rgba(245,158,11,0.12)` | FindingsTableRow, status pills |
| `--danger` | `var(--status-error)` | ScanRow delete buttons |
| `--danger-border` | `rgba(239,68,68,0.3)` | ScanRow delete hover |
| `--success` | `var(--status-success)` | Various |
| `--color-*` | Various | Minimal, mostly cleaned |

---

## 4. Buttons

### Design-System Button (`src/components/ui/design-system.tsx`)

**Component:** `<Button>` — the canonical button primitive.

#### Variants

| Variant | Background | Text | Border |
|---|---|---|---|
| `primary` | `--accent-primary` | `--text-inverse` | none |
| `secondary` | transparent | `--text-primary` | `--border-strong` |
| `ghost` | transparent | `--text-secondary` | none |
| `danger` | `--status-error` | white | none |
| `success` | `--status-success` | white | none |

#### Sizes

| Size | Height | Padding | Font Size |
|---|---|---|---|
| `sm` | 28px | 0 10px | `--text-xs` (11px) |
| `md` | 32px | 0 14px | `--text-sm` (13px) |
| `lg` | 38px | 0 18px | `--text-sm` (13px) |

#### States
- **Hover:** Inline `onMouseEnter/Leave` with `useState(hovered)` — no CSS `:hover` rule.
- **Loading:** Shows `<Spinner>` inline; button becomes non-interactive.
- **Disabled:** `opacity: 0.5`, `cursor: not-allowed`.
- **Focus:** No visible focus ring defined. **Accessibility gap.**

#### Ad-hoc Button Patterns (outside design-system)

1. **Admin buttons** — `admin-btn admin-btn-accent` / `admin-btn-ghost` CSS classes in globals.css. Border-only style for ghost, solid for accent. No `:focus-visible` styles.
2. **Tab-style buttons** — `<button>` styled as filter tabs with active underline or solid background. Found in FindingsPage, ReportsPage, AdminSidebar.
3. **Icon-only buttons** — no consistent size or hover pattern. Often just opacity change.
4. **Link-as-button** — `<Link>` styled with button appearance for primary CTAs (Dashboard, Sidebar new scan link).
5. **Inline hover via JS** — nearly every ad-hoc button uses `onMouseEnter/Leave` + `useState` instead of CSS.

---

## 5. Cards

### Design-System Card

**Component:** `<Card>` in design-system.tsx.

- Background: `var(--bg-card)`
- Border: `1px solid var(--border-default)`
- Border radius: `var(--radius-lg)` (8px)
- Shadow: `var(--shadow-card)`
- Padding: `var(--space-xl)` (24px) by default, overridable via `padding` prop

### KPI / Stat Cards (Dashboard)

- Left accent bar: `3px solid {color}` (per-metric color)
- Background: `var(--bg-card)`
- Shadow: `var(--shadow-card)`
- Value: 26–28px, semi-bold; label: 12px `--text-muted`
- Hover: `transform: translateY(-2px)` + shadow upgrade

### Quick-Action Cards (Dashboard)

- Grid: `repeat(3, 1fr)`
- Hover: `translateY(-2px)` + `var(--shadow-lg)`

### Report / Scan Row Cards (mobile view)

- Flex-column layout
- Border: `1px solid var(--border-default)`
- Background: `var(--bg-card)`
- No `<Card>` component used — purely inline

### Admin Cards

- Class: `admin-card` in globals.css
- Transition: `transform 200ms ease, box-shadow 200ms ease`
- Hover: `translateY(-2px)` + `var(--admin-shadow-md)`

### Finding Drawer Header Card

- Background: `var(--bg-elevated)`
- Border radius: `var(--radius-lg)`
- Severity dot + title inside

---

## 6. Tables

### Design-System Table Components

`<Table>`, `<Th>`, `<Td>`, `<TRow>` — all inline styles, no className.

- Table: `width: 100%`, `borderCollapse: collapse`
- `Th`: `--text-muted`, 11px uppercase, `0.04em` letter-spacing, border-bottom
- `Td`: `--text-primary`, 13px, `var(--border-subtle)` bottom border
- `TRow`: hover via `useState(hovered)` → `var(--bg-hover)` background
- Sticky header: `position: sticky; top: 0` with `var(--bg-card)` background

### CSS-Grid Tables (most pages)

The majority of tables are CSS grid rows, not `<table>` elements:

| Page | Grid Template | Mechanism |
|---|---|---|
| Findings | `20px 1fr 140px 80px 100px 80px 58px` | `gridTemplateColumns` prop |
| Scans list | `TABLE_COLS` constant | CSS grid |
| Reports | `1.5fr 80px 120px 100px 180px 100px` | inline style |
| Admin users | `admin-users-grid` | CSS class |
| Admin audit | `admin-audit-grid` | CSS class |
| Admin logs | `admin-logs-grid` | CSS class |
| Admin scans | `admin-scans-grid` | CSS class |
| Bulk scans | `bsl-col-*` CSS classes | CSS class |

**Sticky headers:** Common pattern — `position: sticky; top: 0; zIndex: 10` with background matching card color.

**Row hover:** Mix of `useState(hovered)` inline and CSS class rules (e.g., `.findings-row:hover`, `.tgt-tbl-row:hover`).

**Column hiding on mobile:** Via inline `<style>` blocks or named CSS classes (e.g., `admin-users-hide-md`, `bsl-col-findings` with `@media` rules in globals.css).

**No `<table>` with `role="table"` or `role="grid"` ARIA attributes anywhere.**

---

## 7. Badges

### SeverityBadge (design-system.tsx)

- 5px dot + uppercase label
- Uses `SEV_VARS` mapping → `--sev-{level}-bg/border/dot/text` tokens
- Sizes: default 11px, compact (no label, dot only)
- All 5 levels: critical / high / medium / low / info

### StatusBadge (design-system.tsx)

- Maps engagement + finding statuses to `STATUS_VARS`
- Covers: open / fixed / accepted_risk / false_positive / not_started / draft / scoping / active / review / delivered / archived

### MonoBadge (design-system.tsx)

- `var(--font-mono)`, 10px
- Two variants: `accent` (`--accent-subtle` bg, `--accent-primary` text) and `muted` (`--bg-elevated` bg, `--text-secondary` text)
- Used for: tool names, CVE IDs, CWE identifiers, OWASP tags

### Admin Badges

- Class: `admin-badge admin-badge-{variant}` (info / success / neutral / warning)
- Defined in globals.css
- Inconsistent with main app's `StatusBadge` — separate visual system

### Ad-hoc Severity Pills (FindingsTableRow, ScanRow)

- Inline styles directly referencing `--sev-*-bg/border/text` tokens
- No shared component — duplicated logic across 4–5 files

### Scan Status Indicator

- Running: indigo left border `var(--accent-primary)` on row
- Dot indicators: `--scan-running/done/failed` color tokens
- Separate `ScanStatusBadge` component (in scans feature)

---

## 8. Forms

### Design-System Form Components

All in [src/components/ui/design-system.tsx](src/components/ui/design-system.tsx):

- `<Input>` — text input with optional `mono` prop
- `<Textarea>` — multi-line with optional `mono` prop
- `<Select>` — native select with styling
- Focus ring: `0 0 0 3px var(--accent-subtle)` via `useState(focused)` + inline style
- Error state: `border-color: var(--sev-critical-border)` + error message text

### New Scan Wizard Form

Multi-step wizard in `src/components/new-scan/`. Sub-components: `TargetStep`, `CronStep`, `ToolsStep`, `ReviewStep`. Uses design-system components.

### Engagement Forms

- AI Composer: centered modal card (620px), two-step flow (notes → review)
- Manual finding edit: direct field editing with sticky save bar
- Steps-to-reproduce: sent as string to backend

### Auth Forms (Separate Design Language)

- Login + register use a terminal/hacker aesthetic (`#00ff88`, `#0d0d0d`, `bg-[#0d0d0d]`)
- OTP input boxes: custom grid of 6 inputs
- These intentionally diverge from the main app design system

### Admin Forms

- `.admin-input`, `.admin-select` classes in globals.css
- Focus: `border-color: var(--admin-accent); box-shadow: 0 0 0 3px var(--admin-accent-subtle)`
- Visually separate from the main `<Input>` component

---

## 9. Inputs

### Text Input (`<Input>` in design-system.tsx)

```
Background:   var(--bg-input)
Border:       1px solid var(--border-default)
Border-radius: var(--radius-md) (6px)
Height:       32px
Padding:      0 10px
Font:         var(--font-sans) or var(--font-mono) if mono prop
Color:        var(--text-primary)
Placeholder:  var(--text-muted)
Focus:        0 0 0 3px var(--accent-subtle), border: var(--border-focus)
Error:        border: var(--sev-critical-border), error text below
```

### Search Inputs (ad-hoc)

Multiple search inputs exist outside the `<Input>` component:
- FindingsStatsBar: `var(--bg-elevated)` + `var(--border-default)` + focus via CSS class `.findings-search-input:focus`
- ReportsPage: similar pattern with inline `<style>` block
- AdminSidebar search (if present): `admin-input` class

### OTP Input (Auth)

- Grid of 6 `<input type="text" maxLength={1}>` boxes
- Hardcoded terminal aesthetic (`border: 1px solid #1a1a1a`, `background: #0d0d0d`)

### Disabled State

- `opacity: 0.5`, `cursor: not-allowed` on container
- No `disabled` attribute passed to native input in some ad-hoc cases

---

## 10. Dropdowns & Selects

### Design-System Select

`<Select>` component:
- Inherits same styling as `<Input>`
- Native browser `<select>` element
- `ChevronDown` icon positioned absolutely (visual only, not wired to open state)
- No custom dropdown list — relies on browser native UI

### Split Dropdown Button (`ScanReportButton`)

- State A: single "Generate" button
- State B/C: split — left part = primary action, right part = chevron that opens dropdown list
- Dropdown list positioned absolutely below the button
- No keyboard navigation defined

### Filter Dropdowns (Ad-hoc)

- `<select>` elements with `ChevronDown` icon overlay
- Styled inline to match input appearance
- Found in: FindingsPage, FindingsStatsBar, ReportsPage, ScansPage

### Admin Dropdowns

- `admin-select` class
- Native `<select>` with custom border/background

### Notification Bell Dropdown

- `<NotificationBell>` component — absolute-positioned panel
- Opens on click, closes on outside click via event listener

---

## 11. Tabs

### Pattern 1 — Underline Tabs

Active indicator: `borderBottom: '2px solid var(--accent-primary)'`  
Used in: FindingDrawer (Overview/AI Fix/Evidence), ScanDetail, ReportDetail, TargetDetail, EngagementDetail

### Pattern 2 — Pill/Solid Tabs

Active state: solid `var(--accent-primary)` bg + `var(--text-inverse)` text  
Used in: ReportsPage type filter (Individual/Bulk), ScansPage status filter

### Pattern 3 — Ghost Tabs

Active: `var(--accent-subtle)` bg + `var(--accent-primary)` text  
Used in: FindingsPage status bar (All/Open/Fixed/Accepted/FP)

### Common Properties

- All tab implementations are `<button>` arrays — no shared `<Tabs>` component
- No `role="tablist"` / `role="tab"` / `role="tabpanel"` ARIA attributes
- No keyboard arrow-key navigation
- Count badges displayed inline within tab labels

---

## 12. Sidebars

### Main App Sidebar

**Files:** [src/components/layout/Sidebar-inner.tsx](src/components/layout/Sidebar-inner.tsx), [src/components/layout/Sidebar-nav.tsx](src/components/layout/Sidebar-nav.tsx)

- Width: `--sidebar-width` (248px expanded), `56px` collapsed
- Background: `var(--bg-secondary)`
- Border-right: `1px solid var(--border-subtle)`
- Collapse toggle: narrows sidebar, icons only mode with `title` tooltip
- Mobile: overlay drawer, `aria-hidden={!mobileOpen}` on `<aside>` — correct ARIA pattern
- "New Scan" CTA: 36px height, `--accent-primary` bg, top of nav
- Sections: Main / Security / Reports / Manage / System + Admin (conditional)
- Active link: 3px indigo left bar + `--accent-subtle` bg + `font-weight: 600`
- Scroll: `overflow-y: auto`, custom scrollbar (`scrollbarWidth: thin`)
- Logo area: 56px height
- Sign-out: bottom of sidebar via `useAuth`

### Admin Sidebar

**File:** [src/components/layout/AdminSidebar.tsx](src/components/layout/AdminSidebar.tsx)

- Two `<aside>` elements: `.admin-sidebar-desktop` (sticky) + `.admin-sidebar-mobile` (fixed drawer)
- Width: `--admin-sidebar-w` (220px), `--admin-sidebar-w-sm` (56px collapsed)
- Uses `[data-admin]` token namespace: `--admin-bg-secondary`, `--admin-accent`
- Active state: 3px left bar + `--admin-accent` glow
- Logout + collapse buttons lack `aria-label`
- No `role="navigation"` or `aria-label` on `<nav>` element

### Finding Drawer (Right Panel)

- Width: 580px, fixed right edge, `top: 52px` (below topnav)
- Backdrop: `rgba(0,0,0,0.25)` (hardcoded, should be `--bg-overlay`)
- Animation: `findings-slide-in` keyframe in inline `<style>`
- Mobile: 100vw width via media query in inline `<style>`
- No `role="dialog"` or `aria-modal`

---

## 13. Navigation

### Top Navigation (`TopNav.tsx`)

- Height: `--topnav-height` (52px)
- Background: `var(--bg-secondary)`, `border-bottom: 1px solid var(--border-subtle)`
- Left: hamburger (mobile) + breadcrumb trail
- Right: notification bell + user avatar + dropdown
- Breadcrumb: `>` separator, current page non-linked
- User dropdown: avatar initial, username, email, Settings link, Sign out
- Dropdown uses `aria-label="User menu"`
- Hamburger uses `aria-label="Open navigation menu"`

### Breadcrumb

`<Breadcrumb>` component in design-system.tsx:
- Renders `<nav>` with `>` separator
- Clickable ancestors, plain text current page
- No `aria-label="breadcrumb"` on `<nav>`, no `aria-current="page"` on current

### Nav Links (Sidebar)

`<NavLink>` in Sidebar-nav.tsx:
- Uses `next/link` `<Link>` component
- Active detection via `usePathname()`
- `title` prop only when sidebar is collapsed (tooltip behavior)
- No `aria-current="page"` on active link

### Admin Navigation

- Links rendered in AdminSidebar
- `[data-admin]` section: `/admin/dashboard`, `/admin/users`, `/admin/scans`, `/admin/tools`, etc.
- Back-to-dashboard link at top

---

## 14. Dialogs & Drawers

### Modal (design-system.tsx)

```
Position: fixed, inset 0
z-index:  100
Backdrop: var(--bg-overlay)
Panel:    var(--bg-card), var(--radius-xl), var(--shadow-modal)
Close:    × button top-right (no aria-label)
```

**Accessibility gaps:**
- No `role="dialog"`
- No `aria-modal="true"`
- No `aria-labelledby` linking title
- No focus trap on open
- No `Escape` key handler (except Sidebar logout modal)

### ConfirmDialog (design-system.tsx)

- Wraps `<Modal>`
- Two variants: `danger` (red confirm) and `primary` (indigo confirm)
- Cancel + Confirm buttons
- Inherits all Modal accessibility gaps

### Logout Confirm Modal (Sidebar-inner.tsx)

- Portalled to `document.body` via `createPortal`
- `z-index: 9999`
- Has `Escape` key handler — this is the **only modal with keyboard dismissal**
- Still no `role="dialog"`, no `aria-modal`, no focus trap

### Finding Drawer (FindingDrawer.tsx)

- Right panel, 580px, slides in from right
- Backdrop `rgba(0,0,0,0.25)` (not `--bg-overlay`)
- No `role="dialog"`, no `aria-modal`, no focus trap
- Close button has `class="findings-close-btn"` (hover CSS) but no `aria-label`

### Target Modals (AddTargetModal, CreateGroupModal, BulkImportModal, AddInventoryModal)

- All use `rgba(0,0,0,0.6)` backdrop (hardcoded, not `--bg-overlay`)
- No ARIA roles or focus management
- Inline styled, no shared `<Modal>` component used

---

## 15. Charts & Data Visualization

### Severity Bar

- Horizontal bar, 3px height
- Segments proportional to finding counts per severity
- Used in: FindingsStatsBar, ScanRow, BulkScanRow, TargetRow
- **No chart library** — pure CSS `flex` with `width: X%`

### Risk Score Ring

- Circle: 46px, `border: 2.5px solid {color}`, glow `boxShadow: 0 0 0 4px ${color}18`
- Color mapped to score range (excellent → critical)
- Used in: FindingsStatsBar, TargetDetail OverviewTab
- **No chart library** — CSS border-radius circle

### KPI CountUp Animation

- Animates from 0 to target number on mount
- Used in: Dashboard KPI strip
- `<CountUp>` component from feature module

### Security Score Circle (TargetDetail)

- Larger circle variant, same CSS border approach

### "This Week" Change Bar (Dashboard)

- Flex row of divider-separated stat items
- Values in `--font-mono`, deltas as `+N` / `-N` with color coding

### Notable Absence

No `recharts`, `d3`, `chart.js`, `victory`, or other chart library is used anywhere in the codebase. All data visualization is hand-coded with CSS. This limits chart types to bars, circles, and counts.

---

## 16. Icons

### Library

**`lucide-react` exclusively** (per project rules). No `heroicons` should remain.

- Standard size: 16px or 18px
- Stroke width: `1.5` in nav links; default (`2`) in most other uses
- Color: inherited from parent `color` (most common) or explicit `var(--*)` tokens

### Common Icon Usage

| Context | Icon | Size |
|---|---|---|
| Nav items | LayoutDashboard, Target, Shield, FileText, etc. | 18px |
| Action buttons | Plus, Trash2, RefreshCw, Download, etc. | 14–16px |
| Status indicators | CheckCircle2, XCircle, AlertCircle, Clock | 14–16px |
| Finding severity | CircleDot (used inline) | custom |
| Empty states | Various (Inbox, Search, etc.) | 32–40px |
| Breadcrumb separator | ChevronRight | 14px |
| Sort indicators | ArrowUpDown, ChevronUp/Down | 12–14px |
| Close/dismiss | X | 16px |

### Shield Icon (Admin)

- AdminSidebar uses `<Shield size={18} color="#fff">` — hardcoded `#fff` (acceptable on dark bg)

---

## 17. Loading States

Four distinct skeleton/loading patterns exist in parallel:

### 1. `.skeleton` (themes.css shimmer)

- Class defined in [src/styles/themes.css](src/styles/themes.css)
- Gradient shimmer on `--bg-elevated → --bg-hover` gradient, 1.5s infinite
- Used in: `design-system.tsx` `<Skeleton>` / `<SkeletonText>`, admin pages, clients, engagements

### 2. `.ptk-skeleton` (animations.css shimmer)

- Class defined in `src/styles/animations.css`
- Similar shimmer with `ptk-shimmer` keyframe, `background-size: 200%`
- Used in: FindingsPage, ReportsPage, TargetsPage, ScheduledScansPage

### 3. Inline `ptk-pulse` animated divs

- `animation: 'ptk-pulse 1.5s ease-in-out infinite'` inline style
- Background: `var(--bg-elevated)` with opacity pulse
- Used in: FindingDrawerOverviewTab, FindingDrawerFixPanel, findings/[id] page

### 4. Tailwind `animate-pulse`

- `className="animate-pulse"` on div blocks
- Used in: BulkScansPage skeleton rows, ProtectedRoute spinner

### Spinner Approaches

| Location | Mechanism |
|---|---|
| `<Spinner>` (design-system) | SVG + inline `@keyframes dspin` |
| `ProtectedRoute` | Tailwind `animate-spin` on div |
| Admin pages | `.admin-spinner` CSS class |
| FindingDrawer status update | Inline `border: ... animation: ptk-spin` div |
| ScanReportButton | `<Spinner>` component |

**Summary:** 4 skeleton systems and 5 spinner approaches with no canonical pattern.

---

## 18. Empty States

### Shared `<EmptyState>` Component (design-system.tsx)

```
Layout:       centered column
Icon box:     44×44px, var(--bg-elevated), var(--radius-md)
Title:        var(--text-primary), 15px, 500 weight
Description:  var(--text-muted), 13px, max-width 300px
Action:       optional JSX slot
```

### Second `<EmptyState>` (separate file)

`src/components/ui/EmptyState.tsx` — separate implementation with `compact` prop variant. Coexists with design-system version.

### Ad-hoc Empty States (inline, not using shared component)

| Location | Variant |
|---|---|
| FindingsPage | "No findings yet" (with CTA links) + "No matches" (with clear button) |
| ReportsPage | "No reports yet" (with CTA) + "No matching reports" |
| DashboardPage | `<DashboardEmpty>` from feature module |
| FindingDrawer evidence tab | "No evidence captured" inline |
| ScansPage | "No scans yet" / "No scans match filters" inline |
| BulkScansPage | Separate empty + no-results inline |
| All admin tables | Ad-hoc "No X found" text, no shared component |
| engagements/[id] | "No findings yet" inline |

---

## 19. Error States

### `<Alert>` Component (design-system.tsx)

```
Variants:  error / warning / success / info
Layout:    icon + title + message + optional dismiss button
Error:     var(--status-error-bg) bg, var(--status-error-border) border, red icon
Warning:   var(--status-warning-bg) bg, amber icon
Success:   var(--status-success-bg) bg, green icon
Info:      var(--accent-subtle) bg, indigo icon
```

Dismiss button present but has no `aria-label`.

### Form Validation Errors

- `<Input>` / `<Textarea>` / `<Select>`: `error` prop shows border in `--sev-critical-border` + red message text below
- No inline error summary component

### `<Toast>` Notification

- `src/components/ui/ToastNotification.tsx`
- Success / error / info variants
- Dismissable with `aria-label="Dismiss"`
- Appears bottom-right (assumed from typical toast placement)
- Used in: ReportsPage, ScanDetail, and other action-heavy pages

### Network / API Errors

No global error boundary component is visible in the audit. Individual pages handle errors locally with conditional rendering or toast messages.

### 404 / Route Errors

Not audited — Next.js App Router handles via `not-found.tsx` / `error.tsx` conventions.

---

## 20. Responsive Behavior

### Breakpoints

No shared breakpoint tokens. Breakpoints used across inline `<style>` blocks and globals.css:

| Breakpoint | Used for |
|---|---|
| 480px | Dashboard KPI stack, mobile stack |
| 599px | Two-column → single column |
| 639px | FindingDrawer → 100vw |
| 700px | ScanRow mobile/desktop switch |
| 768px | Admin sidebar mobile switch |
| 900px | Dashboard two-column collapse |
| 1024px | Targets split panel |
| Various | Admin grid column hiding |

### Responsive Patterns

1. **Column hiding:** Named CSS classes like `admin-users-hide-md`, `bsl-col-findings` hidden at breakpoints.
2. **Mobile card view:** ScanRow, BulkScanRow detect `window.innerWidth <= 700` via JS (`useState` + resize listener) to switch from grid to flex-column layout.
3. **Sidebar:** Main sidebar uses CSS `display: none` / overlay approach for mobile. Admin sidebar has separate desktop/mobile `<aside>` elements.
4. **Grid collapse:** CSS `grid-template-columns` switches via media query in inline `<style>` blocks.
5. **Table header hiding:** Desktop-only header row hidden at small widths.

### Issues

- No shared breakpoint constants — every component defines its own px values
- JS-based breakpoint detection in ScanRow causes hydration inconsistency risk (SSR vs client)
- Responsive styles scattered across: themes.css, globals.css, animations.css, inline `<style>` blocks per component

---

## 21. Component Consistency

### Consistent Patterns

- Color: CSS variables used everywhere (with noted exceptions)
- Icons: lucide-react consistently applied
- Severity levels: `--sev-*` tokens applied consistently in badges
- Active nav state: 3px left bar + subtle background — consistent across both sidebars
- Font mono usage: correctly scoped to IDs, hostnames, code, raw output
- Card shadow: `--shadow-card` used consistently via `<Card>` component

### Inconsistent Patterns

| Pattern | Inconsistency |
|---|---|
| Hover states | Mix of CSS classes, inline `<style>` blocks, and JS `onMouseEnter/Leave` |
| Skeleton loading | 4 different systems (.skeleton, .ptk-skeleton, ptk-pulse, animate-pulse) |
| Modal/dialog | Some portalled (createPortal), some not; no shared pattern |
| Table structure | `<table>` elements vs CSS grid rows used interchangeably |
| Empty states | Two `<EmptyState>` components + many ad-hoc inline states |
| Button behavior | Canonical `<Button>` + 5 ad-hoc patterns |
| Backdrop color | `var(--bg-overlay)` vs hardcoded `rgba(0,0,0,0.6)` |
| Admin vs app | Admin portal is a completely separate visual system |
| Auth pages | Terminal aesthetic (`#00ff88`) intentionally diverges from app system |
| Spacing | `--space-*` tokens rarely used; mostly hardcoded px values |
| Focus rings | Design-system Input has focus ring; most ad-hoc buttons have none |

---

## 22. Design Inconsistencies

### Critical (functional issues)

1. **`--bg-base` undefined** — `body` background resolves to `unset`; `ProtectedRoute` loading screen has transparent background. Token `--bg-primary` is the correct replacement.

2. **`--font-sans` override in globals.css** — `themes.css` correctly chains `var(--font-inter)` but globals.css overwrites with a static string, disconnecting the Next.js font optimization from the token system.

3. **No focus styles on custom buttons** — The `<Button>` component and most ad-hoc buttons have no `:focus-visible` outline. Keyboard users get no indication of focus position.

4. **Modal accessibility** — Every modal/dialog/drawer in the app lacks `role="dialog"`, `aria-modal`, `aria-labelledby`, and focus trapping. The only Escape key handler is the sidebar logout modal.

### Moderate

5. **Legacy `--warn` token** — Still active in ~15 files. `--status-warning` and `--status-warning-bg` are the correct current tokens.

6. **`FindingsTableRow` open-status border** — Uses hardcoded `rgba(255,170,0,0.25)` instead of a CSS variable.

7. **FindingDrawer backdrop** — Uses `rgba(0,0,0,0.25)` instead of `var(--bg-overlay)`.

8. **Target modals backdrop** — Uses `rgba(0,0,0,0.6)` / `rgba(0,0,0,0.55)` instead of `var(--bg-overlay)`.

9. **JS-based breakpoint detection** — `ScanRow` uses `window.innerWidth` for mobile detection. This can cause hydration mismatches in Next.js SSR.

10. **Two `<EmptyState>` components** — `design-system.tsx` and `src/components/ui/EmptyState.tsx` both export `EmptyState`. Risk of divergence over time.

11. **Google Fonts double-loading** — `layout.tsx` loads Inter via both `next/font/google` and a manual `<link>` to `fonts.googleapis.com`.

### Minor

12. **`ProtectedRoute` uses Tailwind utilities** — the only component in the protected app layout that mixes Tailwind class-based utilities with the inline-style + CSS-var pattern.

13. **Admin `.admin-btn-ghost` has no `:focus-visible`** — Only hover states defined.

14. **`<Shield>` in AdminSidebar** — `color="#fff"` hardcoded SVG prop (minor; acceptable on dark bg).

15. **Inline `<style>` blocks in components** — FindingsPage, FindingDrawer, FindingsStatsBar, ScanRow, DashboardPage, ReportsPage all embed `<style>` tags. This creates global CSS scope risks and maintenance overhead.

16. **`data-theme="light"` hardcoded** — Dark theme as defined in `:root` is never the initial render. ThemeProvider must hydrate before dark mode appears, potentially causing a flash.

---

## 23. Reusable Design Tokens

### Well-Defined & Consistently Used

```
--bg-card, --bg-elevated, --bg-secondary, --bg-primary
--text-primary, --text-secondary, --text-muted, --text-inverse
--accent-primary, --accent-subtle, --accent-border
--border-default, --border-subtle, --border-strong
--sev-critical/high/medium/low/info (×4 variants each)
--status-success/warning/error/info/neutral (×3 variants each)
--shadow-card, --shadow-modal, --shadow-dropdown
--radius-xs/sm/md/lg/xl/pill
--font-sans, --font-mono
--sidebar-width, --topnav-height
```

### Defined But Underused

```
--space-xs/sm/md/lg/xl/2xl/3xl   — spacing scale, rarely referenced in components
--text-xs through --text-3xl      — font size scale, rarely referenced (inline px values used instead)
--transition-fast/normal/slow     — transition durations, rarely applied
--z-base through --z-tooltip      — z-index scale, not used (raw numbers like 10, 50, 100, 9999 used instead)
--content-max-width               — only referenced in a handful of containers
```

### Defined But Problematic

```
--bg-base          — referenced but never defined (should be removed or aliased to --bg-primary)
--warn             — legacy alias, 15+ active uses (should migrate to --status-warning)
--warn-dim         — legacy alias (should migrate to --status-warning-bg)
--danger           — legacy alias (points to --status-error)
--danger-border    — legacy alias
```

### Admin Namespace (Isolated)

```
--admin-accent, --admin-accent-subtle
--admin-bg-primary, --admin-bg-secondary, --admin-bg-card
--admin-text-primary, --admin-text-secondary, --admin-text-muted
--admin-border, --admin-shadow-md/lg
--admin-sidebar-w, --admin-sidebar-w-sm
```

---

## 24. Missing Enterprise Components

The following components are absent and would be expected in a security SaaS product of this scale:

### Data & Visualization
- **Trend sparklines** — no inline mini-charts for metric history
- **Gauge / donut charts** — risk score displayed as a simple circle; no proportional arc
- **Timeline / activity feed** — no chronological event component beyond basic "Recent Scans" tables
- **Heatmap** — no scan frequency or vulnerability density heatmap
- **Comparison table** (marketing only, not in app) — no in-app comparison view

### Navigation & Layout
- **Command palette** — no Cmd+K global search / navigation
- **Keyboard shortcut system** — no shortcut registry
- **Multi-level breadcrumb with overflow** — current breadcrumb truncates without ellipsis
- **Split-view layout component** — multiple pages implement 70/30 or 50/50 splits inline

### Interaction
- **Virtualized lists / tables** — no `react-window` or `react-virtual` for large finding sets
- **Drag-and-drop** — no reorderable rows or kanban drag
- **Inline editing** — cells edited via separate form, not click-to-edit
- **Date range picker** — filter bars use plain `<input type="date">` pairs
- **Multi-select combobox** — no tag-style multi-select input for targets/tools filters
- **Resizable columns** — table columns are fixed-width

### Feedback
- **Global error boundary** — no React error boundary wrapping the app
- **Offline / connection status** banner — no network state indicator
- **Progress bar** (route-level) — no page-level loading progress indicator
- **Floating action sheet** — no mobile-optimized action sheet

### Overlays
- **Tooltip component** — no shared `<Tooltip>` wrapper; title attributes used instead
- **Popover component** — no positioned popover; dropdowns implemented ad-hoc
- **Context menu** — no right-click context menu
- **Onboarding overlays** — no step-by-step feature tour

### Data Handling
- **Pagination component** — prev/next implemented inline per-page; no shared paginator
- **Sort indicator component** — column sort state managed inline per table
- **Column visibility toggle** — no show/hide columns control
- **Export progress modal** — PDF export opens a window but no progress feedback

---

## 25. Missing Accessibility Features

### Critical

| Gap | Affected Components | WCAG Criterion |
|---|---|---|
| No `role="dialog"` on modals | Modal, ConfirmDialog, FindingDrawer, all target modals, sidebar logout | 4.1.2 Name, Role, Value |
| No `aria-modal="true"` | All modals/drawers | 4.1.2 |
| No focus trap in modals | All modals/drawers | 2.1.2 No Keyboard Trap |
| No `aria-labelledby` linking modal title | All modals/drawers | 4.1.2 |
| No `Escape` key to close | All except sidebar logout modal | 2.1.1 Keyboard |
| No focus return on modal close | All modals | 2.4.3 Focus Order |
| No visible focus ring on Button | `<Button>` component + all ad-hoc buttons | 2.4.7 Focus Visible |

### High

| Gap | Affected Components | WCAG Criterion |
|---|---|---|
| Tab panels missing ARIA roles | All tab implementations | 4.1.2 |
| No `role="tablist"` / `role="tab"` / `role="tabpanel"` | FindingDrawer, ScanDetail, ReportDetail, TargetDetail tabs | 4.1.2 |
| No keyboard arrow navigation for tabs | All tab bars | 2.1.1 Keyboard |
| Tables are CSS grids without `role="table"` | Findings, Reports, Scans, all admin tables | 1.3.1 Info and Relationships |
| No `aria-current="page"` on active nav | Sidebar NavLink | 4.1.2 |
| No `aria-label` on breadcrumb nav | `<Breadcrumb>` component | 4.1.2 |
| No `aria-current="page"` on breadcrumb | `<Breadcrumb>` component | 4.1.2 |
| `aria-label` missing on close/dismiss buttons | Modal close, FindingDrawer close, Alert dismiss | 4.1.2 |
| `aria-label` missing on collapse/logout buttons | Sidebar, AdminSidebar | 4.1.2 |
| No `role="navigation"` on admin `<nav>` | AdminSidebar | 4.1.2 |

### Medium

| Gap | Affected | WCAG Criterion |
|---|---|---|
| No `aria-disabled` on disabled pagination buttons | FindingsPage prev/next | 4.1.2 |
| Pagination prev/next have `opacity: 0.5` but no disabled attribute | FindingsPage, ReportsPage | 4.1.2 |
| Status filter tabs have no ARIA checked/selected state | FindingsPage, ReportsPage status tabs | 4.1.2 |
| Sort buttons have no `aria-sort` on column headers | All sortable tables | 1.3.1 |
| No live region for toast notifications | `<Toast>` | 4.1.3 Status Messages |
| Split dropdown (`ScanReportButton`) has no keyboard-accessible open | ScanReportButton | 2.1.1 |
| `<select>` filter dropdowns: ChevronDown icon is decorative but inside label area | FindingsStatsBar, ReportsPage | 1.1.1 Non-text Content |
| Color alone used to convey severity | All severity badges (dot only in compact mode) | 1.4.1 Use of Color |
| No `alt` text on avatar initials | TopNav user avatar | 1.1.1 |

### Low / Enhancement

| Gap | Notes |
|---|---|
| No skip-to-content link | Keyboard users must tab through entire topnav + sidebar on every page |
| No `prefers-reduced-motion` query | Skeleton shimmer, CountUp animation, card hover transforms play regardless |
| No `prefers-color-scheme` detection | Theme hardcoded to light; user OS preference ignored |
| No high-contrast mode support | No `forced-colors` / `prefers-contrast` media query |
| Inter 300 weight loaded but unused | `font-weight: 300` never appears in the codebase |
| No `lang` attribute with regional subtag | `<html lang="en">` — acceptable but could be more specific |

---

*End of Design System Inventory.*
