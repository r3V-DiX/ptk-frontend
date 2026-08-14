# UI Improvement Specification — Pentoolkit Frontend

> Generated from `DESIGN_SYSTEM_INVENTORY.md` audit + code review of `/ptk-frontend`. Target: production-grade, accessible, consistent SaaS UI.

---

## Executive Summary

The frontend has a **solid token foundation** (`themes.css`) but **inconsistent adoption** across components. Critical accessibility gaps (modals, focus, ARIA) block WCAG 2.1 AA. Four parallel skeleton systems, five spinner approaches, and ad-hoc button patterns create maintenance debt. Admin portal is a fully separate visual system. Auth pages intentionally diverge.

**Priority order:** Fix critical a11y → Consolidate patterns → Adopt tokens everywhere → Add missing enterprise components.

---

## 1. Critical Fixes (Blockers)

| # | Issue | Files | Fix |
|---|-------|-------|-----|
| 1.1 | `--bg-base` **undefined** — `body` background resolves `unset`, `ProtectedRoute` transparent | `themes.css`, `globals.css`, `ProtectedRoute.tsx` | Add `--bg-base: var(--bg-primary)` to `:root` in `themes.css`. Replace all `--bg-base` refs with `--bg-primary`. |
| 1.2 | **No `:focus-visible`** on `<Button>` or any ad-hoc button | `design-system.tsx` (Button), `globals.css` (admin-btn, tab buttons) | Add `:focus-visible { outline: 2px solid var(--border-focus); outline-offset: 2px; }` to all button CSS. |
| 1.3 | **Modals/drawers lack ARIA** — no `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, Escape close | `design-system.tsx` (Modal, ConfirmDialog), `FindingDrawer.tsx`, `Sidebar-inner.tsx` (logout), all target modals | Wrap every modal/drawer in `<DialogProvider>` primitive (exists at `lib/dialog/DialogProvider.tsx`). Add `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, focus trap, Escape handler, focus return on close. |
| 1.4 | **Tabs missing ARIA** — no `role="tablist"`, `role="tab"`, `role="tabpanel"`, no arrow nav | `FindingDrawer.tsx`, `ScanDetail.tsx`, `ReportDetail.tsx`, `TargetDetail.tsx`, `FindingsPage.tsx`, `ReportsPage.tsx` | Replace all ad-hoc tab bars with a shared `<Tabs>` component implementing WAI-ARIA tabs pattern. |
| 1.5 | **Tables are CSS grids** without `role="table"` / `role="grid"` | `FindingsPage`, `ReportsPage`, `ScansPage`, all admin tables | Add `role="table"` (or `role="grid"` for interactive) + `role="row"` / `role="columnheader"` / `role="gridcell"` on grid rows. Or migrate to semantic `<table>`. |
| 1.6 | **Google Fonts double-load** — `next/font` + manual `<link>` in `layout.tsx` | `layout.tsx` L47-L49 | Remove manual `<link>`; `next/font` handles preconnect + swap. |
| 1.7 | **`--font-sans` override** — `globals.css` L12 sets static string, breaks `var(--font-inter)` chain | `globals.css` L12 | Delete L12. `themes.css` L395 correctly uses `var(--font-inter)`. |

---

## 2. High-Impact Consolidation

| Area | Current State | Target |
|------|---------------|--------|
| **Skeleton loading** | 4 systems: `.skeleton` (themes.css), `.ptk-skeleton` (animations.css), inline `ptk-pulse`, Tailwind `animate-pulse` | **One** `.skeleton` in `themes.css` (shimmer). Delete others. Migrate all usages. |
| **Spinners** | 5: `<Spinner>` (design-system), Tailwind `animate-spin`, `.admin-spinner`, inline `ptk-spin`, `ScanReportButton` | **Two**: `<Spinner>` component (SVG) + `.admin-spinner` (CSS). Remove inline keyframes. |
| **Buttons** | Canonical `<Button>` + 5 ad-hoc patterns (admin, tab-style, icon-only, link-as-button, JS hover) | **One** `<Button>` with `variant: 'primary' \| 'secondary' \| 'ghost' \| 'danger' \| 'success' \| 'link' \| 'admin-accent' \| 'admin-ghost'`. Delete ad-hoc CSS. |
| **Empty states** | Two `<EmptyState>` components + 7+ ad-hoc inline | **One** shared `<EmptyState>` in design-system. Migrate all. |
| **Modals/drawers** | 6+ implementations (Modal, ConfirmDialog, FindingDrawer, Target modals, Sidebar logout, Admin) | **One** `<Dialog>` primitive from `lib/dialog/DialogProvider.tsx` — all consumers use it. |
| **Backdrop color** | `var(--bg-overlay)` vs hardcoded `rgba(0,0,0,0.6)` / `0.55` / `0.25` | **Always** `var(--bg-overlay)` (dark) / `var(--admin-overlay)` (admin). |
| **Breakpoints** | No shared tokens; inline per-component `@media` with magic numbers | Add `--bp-sm: 480px`, `--bp-md: 640px`, `--bp-lg: 768px`, `--bp-xl: 1024px`, `--bp-2xl: 1280px` to `themes.css`. Replace all magic numbers. |
| **Z-index** | Raw numbers: 10, 50, 100, 9999 | Use `--z-base` through `--z-tooltip` tokens (already defined L435-L441). |

---

## 3. Token Adoption Gaps

| Token Category | Defined | Used in Components | Action |
|----------------|---------|-------------------|--------|
| `--space-*` | 7 values | Rarely | Replace all hardcoded `padding: '12px 16px'`, `gap: 8`, `margin: '16px'` with tokens. |
| `--text-*` | 9 sizes | Rarely (inline `fontSize: 13` etc.) | Replace inline font-size with token refs. |
| `--font-normal/medium/semibold` | 3 weights | Never (inline `fontWeight: 600`) | Replace inline font-weight with tokens. |
| `--leading-*` | 3 values | Never | Add to base typography where line-height set inline. |
| `--transition-*` | 3 values | Rarely | Replace inline `transition: 'background 0.1s'` with `var(--transition-fast)`. |
| `--radius-*` | 6 values | Partial | Ensure all `borderRadius` refs use tokens. |
| `--z-*` | 7 values | Never | Replace all raw `zIndex: 100` etc. |

**Rule:** No raw px/hex/ms values in component inline styles. All come from tokens.

---

## 4. Component Standardization

### 4.1 Button — 8 States Required

Every interactive button must style all 8 states:

| State | Selector | Visual |
|-------|----------|--------|
| Default | `.btn` / `[data-state="default"]` | Base |
| Hover | `.btn:hover`, `.btn[data-state="hover"]` | Background shift |
| Focus | `.btn:focus-visible`, `.btn[data-state="focus"]` | **Visible ring** 2px `var(--border-focus)` |
| Active | `.btn:active`, `.btn[data-state="active"]` | `transform: translateY(1px)` |
| Disabled | `.btn:disabled`, `[disabled]` | `opacity: 0.5`, `cursor: not-allowed` |
| Loading | `[data-state="loading"]` | Spinner + disabled |
| Error | `[data-state="error"]` | Red border + shake? |
| Success | `[data-state="success"]` | Green flash + check |

**Implementation:** Add `data-state` prop to `<Button>`; demo page renders all 8 simultaneously via `.is-hover`, `.is-focus` etc. classes.

### 4.2 Input / Select / Textarea — 8 States

Same 8 states. Current `<Input>` has default, focus, error. Add hover, active, disabled, loading, success.

### 4.3 Tabs — Shared Component

```tsx
<Tabs defaultValue="overview">
  <TabsList role="tablist" aria-label="Finding details">
    <TabsTrigger value="overview" role="tab" aria-selected={true}>Overview</TabsTrigger>
    <TabsTrigger value="ai-fix" role="tab">AI Fix</TabsTrigger>
    <TabsTrigger value="evidence" role="tab">Evidence</TabsTrigger>
  </TabsList>
  <TabsContent value="overview" role="tabpanel">...</TabsContent>
  <TabsContent value="ai-fix" role="tabpanel">...</TabsContent>
  <TabsContent value="evidence" role="tabpanel">...</TabsContent>
</Tabs>
```

- Keyboard: `←`/`→` moves focus, `Home`/`End` jumps, `Enter`/`Space` activates
- `aria-selected` on active trigger, `hidden` on inactive panels

### 4.4 Tables — Semantic or ARIA Grid

Option A (preferred): Migrate CSS-grid tables to semantic `<table>` + `<thead>`/`<tbody>`/`<tr>`/`<th>`/`<td>`. Use `position: sticky` on `<thead>`.

Option B: Add full ARIA grid roles to existing grid rows. More work, less semantic.

### 4.5 Modal / Dialog — Single Primitive

`lib/dialog/DialogProvider.tsx` exists. Audit its API; ensure it provides:
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby`
- Focus trap (tab cycles inside)
- Escape close
- Focus return to trigger on close
- Portal to `document.body` (already via `createPortal`)

All consumers: `Modal`, `ConfirmDialog`, `FindingDrawer`, `AddTargetModal`, `CreateGroupModal`, `BulkImportModal`, `AddInventoryModal`, Sidebar logout, Admin modals → refactor to use DialogProvider.

### 4.6 Tooltip — Missing

No shared `<Tooltip>`. Only native `title` attributes. Build one:
- Delay: 800ms hover, 0ms focus
- `role="tooltip"`, `aria-describedby` on trigger
- Position via Floating UI or CSS anchor positioning

### 4.7 Popover / Dropdown — Missing

`ScanReportButton` split dropdown, filter `<select>` with ChevronDown icon, NotificationBell — all ad-hoc. Build shared `<Popover>` / `<DropdownMenu>` primitive.

### 4.8 Pagination — Missing

Prev/Next inline per page (Findings, Reports, Scans). Build `<Pagination>` with:
- `aria-label="Pagination"`, `aria-current="page"` on active
- Disabled attr on prev/next at boundaries (not just opacity)

### 4.9 Sortable Column Header — Missing

Sort buttons inline per table. Build `<ColumnHeader>` with `aria-sort="ascending" \| "descending" \| "none"`.

---

## 5. Admin Portal — Decide Strategy

**Current:** Completely separate token namespace (`[data-admin]`), rose accent, light-only, separate components.

**Options:**
1. **Unify** — Admin uses same tokens, dark theme supported, shared components. Rose accent becomes `--accent-admin` variant.
2. **Keep separate** — But document the boundary, share primitives (Button, Input, Modal, Table) via composition.

**Recommendation:** Option 1. Admin is not a different product; it's a privileged view of the same app. Shared components reduce drift. Add `--admin-accent: #e11d48` as a token variant, not a namespace.

---

## 6. Auth Pages — Document Intentional Divergence

Terminal aesthetic (`#00ff88`, `#0d0d0d`) is intentional. **Do not force main tokens.** But:
- Use same `<Button>`, `<Input>`, `<Modal>` primitives (styled via variant)
- Same focus ring, ARIA, focus trap
- Only color/font differ

---

## 7. Missing Enterprise Components (from Inventory §24)

| Component | Priority | Notes |
|-----------|----------|-------|
| **Command palette** (Cmd+K) | High | Global search + nav. Keyboard-first. |
| **Virtualized tables** | High | Findings/Scans can hit 1000+ rows. `react-window` or `@tanstack/react-virtual`. |
| **Inline editing** | Medium | Click-to-edit cells → save on blur/Enter. |
| **Date range picker** | Medium | Replace dual `<input type="date">` pairs. |
| **Multi-select combobox** | Medium | Tag-style for targets/tools filters. |
| **Resizable columns** | Medium | Table columns fixed-width now. |
| **Global error boundary** | High | Wrap app; show friendly fallback + report. |
| **Offline banner** | Low | `navigator.onLine` listener + toast. |
| **Route progress bar** | Low | NProgress-style top bar on route change. |
| **Tooltip component** | High | See §4.6. |
| **Popover / Dropdown** | High | See §4.7. |
| **Context menu** | Low | Right-click on rows (findings, scans). |
| **Column visibility toggle** | Medium | Show/hide columns in dense tables. |
| **Export progress modal** | Low | PDF/CSV export with progress feedback. |

---

## 8. Accessibility Remediation Plan (from Inventory §25)

### Critical (WCAG 2.1 AA Blockers)

| Gap | Fix | Est. Effort |
|-----|-----|-------------|
| No `role="dialog"` on modals | Use DialogProvider everywhere | 1 day |
| No `aria-modal="true"` | DialogProvider sets it | Included |
| No focus trap | DialogProvider implements | Included |
| No `aria-labelledby` | DialogProvider links title | Included |
| No Escape close (except logout) | DialogProvider handles | Included |
| No focus return on close | DialogProvider handles | Included |
| No visible focus ring on Button | Add `:focus-visible` to Button + all buttons | 0.5 day |

### High

| Gap | Fix |
|-----|-----|
| Tabs missing ARIA roles | Shared `<Tabs>` component |
| No keyboard arrow nav for tabs | `<Tabs>` implements |
| Tables CSS grids without `role="table"` | Migrate to `<table>` or add ARIA grid |
| No `aria-current="page"` on active nav | Update `NavLink` in Sidebar |
| No `aria-label` on breadcrumb nav | Add to `<Breadcrumb>` |
| No `aria-current="page"` on breadcrumb | Add to `<Breadcrumb>` |
| Missing `aria-label` on close/dismiss | Add to Modal, FindingDrawer, Alert |
| Missing `aria-label` on collapse/logout | Add to Sidebar, AdminSidebar |
| No `role="navigation"` on admin `<nav>` | Add to AdminSidebar |

### Medium

| Gap | Fix |
|-----|-----|
| No `aria-disabled` on pagination | `<Pagination>` component |
| Pagination prev/next missing `disabled` attr | `<Pagination>` component |
| Status filter tabs no ARIA checked/selected | `<Tabs>` component |
| Sort buttons no `aria-sort` | `<ColumnHeader>` component |
| No live region for toasts | Add `role="status" aria-live="polite"` to Toast |
| Split dropdown no keyboard open | `<DropdownMenu>` component |
| ChevronDown icon in label area | Move icon outside `<label>` or `aria-hidden="true"` |
| Color alone conveys severity (compact badge) | Ensure text label always present or add pattern |
| No alt on avatar initials | Add `alt="User initials"` or `aria-label` |

### Low / Enhancement

| Gap | Fix |
|-----|-----|
| No skip-to-content link | Add `<a href="#main" class="skip-link">Skip to content</a>` at top of body |
| No `prefers-reduced-motion` | Already in `animations.css` L854-L860 — verify all animations respect it |
| No `prefers-color-scheme` detection | ThemeProvider already reads OS preference — verify initial script matches |
| No high-contrast mode | Add `@media (forced-colors: active)` / `(prefers-contrast: more)` overrides |
| Inter 300 loaded but unused | Remove weight 300 from `next/font` import |

---

## 9. Visual Polish (Non-Functional)

| Area | Current | Target |
|------|---------|--------|
| **Hover patterns** | Mix of CSS, inline `<style>`, JS `onMouseEnter` | **CSS-only** via `:hover` / `[data-state="hover"]`. Remove JS hover. |
| **Section tags** (e.g. `01 · OVERVIEW`) | Used inconsistently | **Default OFF**. Only when user requests ordinal numbering. Max 1–2 per page. Stack vertical (tag above heading). |
| **Hero headline sizing** | Page titles 15–17px (too small) | Match `typography.md`: ≤ 50 chars → `--text-display` (clamp 3.5–5rem), 51–90 → `--text-display-s`, > 90 rewrite. |
| **Motion** | Card hover `translateY(-2px)`, skeleton shimmer, CountUp | **Cut before add.** Keep: skeleton shimmer, drawer slide, dropdown drop. Remove: card hover lift, KPI CountUp (or make optional). Respect `prefers-reduced-motion`. |
| **Shadows** | Multiple shadow tokens, some duplicate (`--shadow-modal` = `--shadow-xl`) | Consolidate to 5: `xs`, `sm`, `card`, `lg`, `xl`. |
| **Border radius** | 6 values, `--radius-lg` (12px) used for cards | Keep scale. Use `--radius-lg` for cards, `--radius-md` for inputs/buttons, `--radius-pill` for badges. |

---

## 10. Implementation Sequence

```
Phase 0 (Day 1) — Foundation
  1. Fix --bg-base, --font-sans override, Google Fonts double-load
  2. Add breakpoint tokens (--bp-*) to themes.css
  3. Add :focus-visible to Button + all button CSS in globals.css
  4. Consolidate skeleton → one .skeleton in themes.css
  5. Consolidate spinners → Spinner component + .admin-spinner

Phase 1 (Days 2–3) — Dialog System
  6. Audit DialogProvider API; fix gaps (focus trap, Escape, return focus, ARIA)
  7. Refactor Modal, ConfirmDialog, FindingDrawer, all target modals, Sidebar logout, Admin modals → DialogProvider
  8. Add shared <Tabs> with full ARIA + keyboard
  9. Replace all ad-hoc tab bars

Phase 2 (Days 4–5) — Tables & Forms
  10. Migrate CSS-grid tables → semantic <table> OR add full ARIA grid roles
  11. Build shared <Pagination>, <ColumnHeader>, <Tooltip>, <Popover>/<DropdownMenu>
  12. Extend Button/Input/Select to 8 states (data-state prop + demo page)
  13. Build shared <EmptyState>; migrate all ad-hoc

Phase 3 (Days 6–7) — Token Adoption
  14. Replace all hardcoded px/hex/ms in inline styles with token refs
  15. Replace raw z-index with --z-* tokens
  16. Admin portal: unify tokens, add --admin-accent variant, migrate components

Phase 4 (Days 8–10) — Enterprise Components
  17. Command palette (Cmd+K)
  18. Virtualized tables (react-window)
  19. Inline editing, date range picker, multi-select combobox
  20. Global error boundary, offline banner, route progress bar

Phase 5 (Day 11) — Polish & Verify
  21. Run full a11y audit (axe-core + manual keyboard test)
  22. Visual regression check (chromatic/percy or manual)
  23. Reduced-motion + high-contrast verification
  24. Document token system in DESIGN.md (lock the system)
```

---

## 11. Acceptance Criteria (Definition of Done)

- [ ] Zero console errors/warnings on all pages
- [ ] `axe-core` reports **0 violations** (WCAG 2.1 AA)
- [ ] Keyboard-only navigation works on every page (tab order logical, focus visible, Escape closes modals, focus returns)
- [ ] Screen reader (NVDA/VoiceOver) reads all modals, tabs, tables, toasts correctly
- [ ] All buttons/inputs show 8 states in demo page
- [ ] No hardcoded px/hex/ms in component inline styles (grep passes)
- [ ] Single skeleton, single spinner, single button, single modal, single empty state, single tabs implementation
- [ ] Admin portal uses main token system (dark theme works)
- [ ] `prefers-reduced-motion` collapses all motion to ≤150ms opacity fade
- [ ] `prefers-color-scheme` respected on first paint (no flash)
- [ ] `tokens.css` exported at project root with all tokens
- [ ] `design.md` created locking the system (per Hallmark contract)

---

## 12. Files to Modify (Scoped)

| File | Change Type |
|------|-------------|
| `src/styles/themes.css` | Add `--bg-base`, `--bp-*`, verify tokens |
| `src/app/globals.css` | Remove `--font-sans` override, remove Google Fonts `<link>`, add `:focus-visible` for admin buttons |
| `src/app/layout.tsx` | Remove manual Google Fonts `<link>` |
| `src/components/ui/design-system.tsx` | Button 8 states, Input 8 states, shared Tabs, Pagination, ColumnHeader, Tooltip, Popover, EmptyState migration |
| `src/lib/dialog/DialogProvider.tsx` | Ensure full ARIA, focus trap, Escape, focus return |
| `src/components/ui/Modal.tsx` (if separate) | Delete → use DialogProvider |
| `src/components/layout/Sidebar-inner.tsx` | Add `aria-label` to close/logout, `aria-current` on NavLink |
| `src/components/layout/AdminSidebar.tsx` | Add `role="navigation"`, `aria-label`, fix button labels |
| `src/components/ui/Breadcrumb.tsx` | Add `aria-label="breadcrumb"`, `aria-current="page"` |
| `src/features/*/FindingDrawer.tsx` | Use DialogProvider + shared Tabs |
| `src/features/*/TargetModals/*.tsx` | Use DialogProvider |
| `src/features/admin/*` | Migrate to main tokens, use shared components |
| `src/styles/animations.css` | Remove duplicate skeleton/spinner keyframes |
| `src/components/ui/ptk/ptk-ds.css` | Consolidate button/input variants |
| **New files** | `src/components/ui/Tabs.tsx`, `src/components/ui/Pagination.tsx`, `src/components/ui/Tooltip.tsx`, `src/components/ui/DropdownMenu.tsx`, `src/components/ui/ColumnHeader.tsx`, `src/components/ui/CommandPalette.tsx`, `tokens.css` (root), `design.md` (root) |

---

## 13. Out of Scope

- Backend API changes
- New product features
- Brand/color palette redesign (indigo + navy is fine)
- Marketing site (separate repo)
- Mobile app

---

*End of spec. Next: approve Phase 0 or adjust priority.*