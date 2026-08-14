# UI Improvement Specification — Pentoolkit Frontend

> Updated following Auth V2 & Onboarding flow release. Target: production-grade, accessible, consistent enterprise SaaS UI across Core Application.

---

## Executive Summary

The Pentoolkit frontend has established modern Auth V2 authentication and dedicated multi-page onboarding workflows. The next core priority is **Core App UI & Accessibility Polish**: standardizing the central application pages (`/dashboard`, `/scans`, `/findings`, `/reports`, `/settings`) with unified design tokens, dense high-legibility enterprise tables, accessible slide-over drawers/modals, and WCAG 2.1 AA compliance.

---

## 1. Design System & Foundation Fixes

| # | Item | Files Affected | Target Resolution | Status |
|---|------|----------------|-------------------|--------|
| 1.1 | **Token Consolidation** | `themes.css`, `globals.css`, `shell.css` | Map `--bg-base` to `--bg-primary`. Consolidate elevation, shadow, and radius tokens. Eliminate magic raw px/hex values. | Planned |
| 1.2 | **Typography & Font Optimization** | `layout.tsx`, `globals.css` | Use `next/font` Inter and JetBrains Mono exclusively. Remove redundant manual `<link>` font tags and remove static font-family overrides. | Planned |
| 1.3 | **Focus & Interactive States** | `design-system.tsx`, all buttons, inputs | Implement standard `:focus-visible { outline: 2px solid var(--border-focus); outline-offset: 2px; }` across all clickable components. | Planned |
| 1.4 | **Unified Skeleton Loading** | `themes.css`, `animations.css` | Consolidate 4 fragmented skeleton implementations into single shimmer `.skeleton` token. | Planned |

---

## 2. Core App Presentation Standards

### 2.1 Enterprise Data Tables (`/scans`, `/findings`, `/reports`)
- **Structure:** Semantic `<table>` or grid with full WAI-ARIA table roles (`role="table"`, `role="row"`, `role="columnheader"`, `role="cell"`).
- **Header:** Sticky `<thead>` with sort indicators (`aria-sort`) and consistent column alignments.
- **Visuals:** High-contrast text, clear severity pills (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO`), compact row heights (40-48px), and hover row highlight.
- **Pagination & Filters:** Standard `<Pagination>` controls with proper `aria-disabled` and keyboard navigation.

### 2.2 Modal & Slide-Over Drawer System
- **Finding / Scan Inspection:** Slide-over Drawer anchored to the right viewport with smooth entrance, sticky tab header, and backdrop blur.
- **Action Modals (New Scan, Export, Delete):** Centered dialog modals with clear primary/secondary actions.
- **Accessibility:** Powered by accessible dialog primitives with `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, Escape key dismissal, and focus trapping.

### 2.3 Accessible Tabs (`<Tabs>`)
- Replaces ad-hoc tab implementations in Finding drawer, Scan details, and Settings tabs.
- Includes `role="tablist"`, `role="tab"`, `role="tabpanel"`, with keyboard arrow navigation (`←`/`→`) and `aria-selected` status.

---

## 3. Page-by-Page Modernization Plan

### 3.1 Dashboard (`/dashboard`)
- **KPI Summary Cards:** Uniform metrics cards with clear labels, trend indicators, and tokenized backgrounds.
- **Recent Scans & Quick Actions:** Compact table with direct scan trigger buttons and real-time status pills.
- **Severity Breakdown Chart:** Clean responsive distribution bars with high-contrast labels.

### 3.2 Findings Explorer (`/findings`)
- **Filter Toolbar:** Unified search input, severity dropdown, tool filter, and clear all filters action.
- **Findings Table:** Dense tabular view with CVE/CWE tags, affected target, tool badge, and timestamp.
- **Detail Drawer:** Deep inspection with AI remediation guidance, request/response evidence, and export actions.

### 3.3 Scans Management (`/scans`)
- **Scan Queue & History:** Real-time progress indicators, duration, tool badges, and finding count summary.
- **New Scan Modal:** Clean target input, template selector, and advanced configuration toggles.
- **Scan Detail View:** Tool execution logs with monospace code blocks and finding linkages.

### 3.4 Reports (`/reports`)
- **Report Catalog:** Generated executive summaries, technical compliance reports, and CSV/PDF export status.
- **Report Generator:** Modal with date range, target scope, and format selection.

### 3.5 Settings (`/settings`)
- **Profile, Workspace & Organization:** Tabbed navigation using standardized `<Tabs>`.
- **API Keys & Webhooks:** Secure token masks with one-click copy and permission scopes.
- **Privacy & Data Governance:** Direct links to privacy center and data export/deletion controls.

---

## 4. Execution Roadmap

1. **Phase 1: Foundations & Shared Primitives**
   - Fix token aliases, font optimization, and focus rings.
   - Build/refactor canonical `<Tabs>`, `<Dialog>`, `<Drawer>`, `<Table>`, and `<EmptyState>`.

2. **Phase 2: Scans & Findings Pages**
   - Modernize `/findings` table, filter bar, and right slide-over `FindingDrawer`.
   - Modernize `/scans` table, logs viewer, and `NewScanModal`.

3. **Phase 3: Dashboard & Reports**
   - Polish `/dashboard` metrics grid, charts, and activity feeds.
   - Polish `/reports` table and export modals.

4. **Phase 4: Settings & Verification**
   - Standardize `/settings` tabbed sections.
   - Run complete WCAG 2.1 AA accessibility and responsive audit.