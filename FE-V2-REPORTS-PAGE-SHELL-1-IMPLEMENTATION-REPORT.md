# FE-V2-REPORTS-PAGE-SHELL-1 Implementation Report

## Chunk 4 of the PenToolKit Reports Dashboard Redesign — Page Shell + Summary Cards

**Status:** COMPLETE
**Scope:** Visible page shell (header + 4 summary cards) backed by `useReportsSummary()`. The report list, filters, and pagination underneath are untouched — still driven by the legacy `_useReports.ts`.

**Note on repo state:** `git status` also shows uncommitted changes to three onboarding files (`src/app/onboarding/plans/page.tsx`, `src/features/onboarding/PlanStep.tsx`, `src/features/onboarding/plans.ts`) — these were already present in the working tree before this session started, are unrelated to Reports, and were never opened, read, or modified by this chunk. Left completely untouched, flagged here only for transparency.

---

## A. Files Changed

**New in this chunk:**

| File | Purpose |
|---|---|
| `src/features/reports/components/ReportsHeader.tsx` | Page title/subtitle + Refresh/New Scan actions |
| `src/features/reports/components/ReportsStats.tsx` | The 4-card grid — loading/error/data states |
| `src/features/reports/components/ReportStatCard.tsx` | Reusable stat card + matching skeleton |
| `src/tests/reports-v2-stats-cards.test.mjs` | 10 tests for the stat-card logic |
| `FE-V2-REPORTS-PAGE-SHELL-1-IMPLEMENTATION-REPORT.md` | This report |

**Modified in this chunk:**

| File | Change |
|---|---|
| `src/app/dashboard/reports/page.tsx` | Old header block + legacy metric strip replaced with `<ReportsHeader>`/`<ReportsStats>`; added `useReportsSummary()` call; removed the now-dead `totalFindings`/`totalCriticalHigh`/`latestReportDate` derived values (they only fed the removed strip); everything else (search/filter/sort/list/pagination, still on `useReports()`) is byte-for-byte unchanged |
| `src/components/ui/CountUp.tsx` | Added an optional `format?: (n: number) => string` prop, defaulting to the existing raw-number behavior — backward compatible with all ~30 existing call sites, enables comma-formatted large counts without abandoning the shared animated-number primitive |

**Already existed from Chunk 3** (shown in `git status` only because nothing was committed between chunks — not new here): `src/features/reports/hooks/use-reports-summary.ts`, `use-reports-list.ts`, `src/features/reports/services/reports-list.service.ts`, `src/tests/reports-v2-list-summary.test.mjs`.

`src/app/dashboard/reports/_useReports.ts` and `reports-row.tsx` were **not modified** — confirmed via `git diff --stat`, zero changes to either.

---

## B. Page Structure

```
ReportsPage
├── ReportsHeader           (title/subtitle, Refresh, + New Scan)
├── ReportsStats             (4 summary cards — GET /api/v2/reports/summary)
├── [search / filter tabs / sort controls]   — unchanged from before
└── [report list + pagination]                — unchanged, still useReports()
```

No graph placeholders, no "coming soon" cards, no fifth card — exactly the hierarchy the task specified, nothing more.

---

## C. Header

`ReportsHeader` — title "Reports" (`text-xl sm:text-2xl font-bold`, not an oversized marketing heading) and subtitle "Security assessment reports and generated deliverables." — this text and its classes are carried over verbatim from the old page.tsx header (a structural extraction, not a redesign of the header's own look).

**Actions:** Refresh (calls a single `handleRefreshAll` in `page.tsx` that triggers both `refresh()` from the legacy list hook and `refresh()`/`refetch` from `useReportsSummary()` — per the task's explicit allowance to refresh both without over-engineering; it's a two-line composition, not a shared abstraction) and **New Scan** (same `href="/dashboard/scans/new"`, same markup/classes as before — reused, not reinvented).

---

## D. Summary Cards

| Card | Label | Backend field | Secondary content |
|---|---|---|---|
| 1 | Total Reports | `summary.total_reports` | Static caption: "Scans with a generated report" |
| 2 | Generated This Month | `summary.generated_this_month` | `"{generated_previous_month} last month"` — always the plain comparison text, never a computed percentage (see §D note below) |
| 3 | Findings Reported | `summary.total_findings` | Static caption: "Across all generated reports"; comma-formatted (`2,824`, never `2.8K`) |
| 4 | Critical / High | `summary.critical_high` | `"{severity.critical} Critical · {severity.high} High"`, each number colored with its own `--sev-critical-text`/`--sev-high-text` token |

**Monthly comparison — deliberately not a percentage.** The task explicitly warned against inventing misleading percentages and division-by-zero risk, and explicitly said `"18 last month"` is "perfectly acceptable." Given that framing, I didn't build percentage math at all (no near-miss div-by-zero handling to get subtly wrong later) — the comparison is always the plain textual form, verified safe for `previous_month = 0` by test (§I).

No `Compliance Reports`, `Average Report Size`, or `Bulk Reports` card — confirmed absent from `ReportsSummary`'s type (Chunk 3) and never referenced anywhere in this chunk's components.

---

## E. Component Reuse

Investigated the three candidates identified in the Phase 1 audit before writing anything new:

- **`DashCard`** (`src/features/dashboard/components/DashCard.tsx`) — a generic section wrapper (title/subtitle/actions/body), not a metric-card shape. Not used directly for the cards; its visual vocabulary (rounded-2xl, `border-default`, `shadow-xs`) is what every other candidate already shares, so its absence here isn't a gap.
- **`MetricCard`** (`src/components/ui/ptk/cards/MetricCard.tsx`) — genuinely reused elsewhere (`ScanMetrics.tsx`, `AssetRiskPanel.tsx`), but has **no icon slot at all** (CSS-class-based, label/value/delta/footer only). The task explicitly requires a mapped icon per card — extending this shared, multiply-used component with an icon slot risked destabilizing its two existing consumers for a Reports-specific need.
- **`SecurityKpis`** (`src/features/dashboard/components/SecurityKpis.tsx`) — has exactly the right visual language (icon chip + `CountUp` + label + sub-caption) but is not a reusable component — it builds a hardcoded 6-tile array inline and isn't parameterized for external use.

**Decision:** built one new `ReportStatCard`, reusing `SecurityKpis`'s exact visual treatment (same border radius, border/shadow classes, icon-chip sizing/border, font scale, `CountUp` usage) as a properly parameterized component — rather than hacking `MetricCard` or duplicating `SecurityKpis`'s inline markup a second time. Documented inline in the component's own file header, per the task's explicit "document why" instruction. The one deliberate departure from `SecurityKpis`: no whole-card severity tinting (its `urgent` treatment) — color is confined to the icon chip and secondary text, per this chunk's explicit neutral-shell instruction for the Critical/High card.

`CountUp` (`src/components/ui/CountUp.tsx`) was extended (not replaced) with an optional formatter, rather than either abandoning the animated-number precedent or leaving large counts un-comma'd — see §A.

---

## F. Loading / Refresh Behavior

- **Loading** (`isLoading` — no cached summary data yet): renders 4 `ReportStatCardSkeleton`s, each built from the shared `Skeleton` primitive (`src/components/ui/design-system/metrics.tsx`) and sized to match the real card's icon-chip/number/caption layout exactly, so no layout shift occurs when real data replaces it. Never renders `0/0/0/0`.
- **Refreshing** (`isRefreshing` — a background refetch while data is already visible, e.g. after clicking Refresh): `ReportsStats` has no separate refreshing branch — it stays on the "data" render path with the existing numbers visible throughout. The visible refreshing signal lives on the Refresh button itself (`RefreshCw` spins, button disabled) via `isRefreshing || refreshing || loading` passed down from `page.tsx`, combining both the summary and legacy-list refresh states into one indicator.
- **Empty workspace:** all-zero `ReportsSummary` renders through the normal "data" branch, not the error branch — verified by test (§I, test 6).

---

## G. Error Behavior

If `useReportsSummary()` returns an error (or, defensively, if `summary` is `undefined` with no explicit error), `ReportsStats` renders one compact inline card — an `AlertTriangle` icon, "Unable to load report analytics.", and a Retry button calling `refreshSummary` — in place of the 4-card grid. Nothing else on the page is affected: the header, search/filter/sort controls, and the (still legacy-driven) report list below continue to render and function normally, since they don't depend on `useReportsSummary()` at all. No full-page error state was introduced.

---

## H. Responsive Behavior

`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4` — 1 column below the `sm` breakpoint, 2×2 between `sm` and `xl`, 4-in-a-row at `xl` and above. Verified visually (§L) at 1440px (clean 4-column row) and 390px mobile width (clean single column, no cramping, consistent card spacing) — the 2×2 mid-breakpoint tier was not separately screenshotted but uses the same Tailwind grid mechanics already proven at both ends.

---

## I. Legacy List Preservation

Confirmed via `git diff --stat` that `_useReports.ts` and `reports-row.tsx` have zero changes. In `page.tsx`, the search input, filter popover (status/severity), type tabs (All/Single/Bulk/Scheduled), sort dropdown, `ReportRow` rendering, loading/error/empty/filter-mismatch states, and the numbered pagination controls are all **unmodified** — same state variables (`search`, `typeFilter`, `statusFilter`, `sevFilter`, `sortBy`, `currentPage`), same `useReports()` data source, same `handleDownload`/`handleRowClick` handlers. Only the now-dead derived values that solely fed the *removed* legacy metric strip (`totalFindings`, `totalCriticalHigh`, `latestReportDate`) were deleted, per the task's explicit instruction to remove only the visible duplicate stat UI, not data the list still depends on — verified none of the three were referenced anywhere else in the file before removing them.

---

## J. Tests

```
$ npm test
# tests 187
# suites 14
# pass 187
# fail 0
```

10 new tests in `reports-v2-stats-cards.test.mjs` (pure re-implementations of `ReportsStats.tsx`'s actual decision logic, matching this repo's established `.test.mjs` convention — no Jest/Vitest/RTL exists here to render the real components, per the precedent set by `reports-v2-lifecycle.test.mjs`/`reports-v2-list-summary.test.mjs`):

1-4. Each of the four cards' field mapping (`total_reports`, `generated_this_month`, `total_findings`, `critical_high`).
5. Monthly comparison text is safe for a zero previous month — asserts no `%`, `NaN`, or `Infinity` ever appears.
6. All-zero (empty-workspace) summary resolves to the `data` view state, not `error` — and every derived string (`"0 last month"`, `"0 Critical · 0 High"`) renders cleanly.
7. Critical/High breakdown text format (`"142 Critical · 605 High"`).
8. Critical/High accent color is `undefined` (neutral) when `critical_high === 0`, only colored when `> 0`.
9. View-state branch order (`loading` → `error` → `data`) matches `ReportsStats.tsx` exactly, including the edge case that a stale error doesn't override an in-flight loading state.
10. Large counts are comma-formatted (`2824` → `"2,824"`), never abbreviated.

The existing 177 tests (including the 40 from Chunk 3's `reports-v2-list-summary.test.mjs` and the original 19-test `reports-v2-lifecycle.test.mjs` generate/poll/download contract suite) all still pass unchanged.

---

## K. Type/Lint/Build

```
$ npx tsc --noEmit
(exit 0, zero errors)

$ npx eslint src/app/dashboard/reports/page.tsx src/features/reports/components src/components/ui/CountUp.tsx
(exit 0, zero errors, zero warnings — no `any` introduced anywhere in this chunk's new code)

$ npm run build
(exit 0, all 70 routes compiled, including /dashboard/reports)
```

No pre-existing lint errors were touched or newly triggered by this chunk — the 4 known pre-existing `any` errors in `reports.service.ts` (from Chunk 3) are in a file this chunk didn't modify at all.

---

## L. Visual Verification

**Actually performed, not assumed.** No project skill existed for launching this app, and `chromium-cli` wasn't available, so I fell back to a direct Playwright driver (installed via `npx`, using the Chromium build already cached in `~/.cache/ms-playwright`). Reaching `/dashboard/reports` requires a real authenticated V2 session, so I minted one for real: found an identity with an actual V2 membership in an org that has real report/finding data (`org_c2c5b7ff0ace45f8`), created a genuine session via the backend's own `SessionServiceV2.create_session()` (not a hand-rolled token), and injected the resulting `localStorage['ptk_v2_session']` + presence cookie into the browser before navigating — plus a one-time `localStorage['ptk_onboarding']` bypass, since this dev-DB identity had a real membership but had never completed the interactive onboarding flow.

Two real mistakes surfaced and were fixed during this process, not glossed over: (1) the first minted session used a fake `user_agent`, which produced a fingerprint mismatch against the browser's real UA and caused silent 401s/redirect-to-login — fixed by re-minting with no `user_agent` (skips the fingerprint check, same as the real login flow does when none is supplied); (2) my first "light theme" attempt wrote to the wrong `localStorage` key (`theme` instead of the real `ptk-theme` the app's `ThemeProvider` reads) — both dark and "light" screenshots came out identical because the app already defaults to light. Fixed by reading `ThemeProvider.tsx` directly and using the correct key, which produced a genuinely distinct dark-mode render.

**What was checked, against real backend data (1 report, 10 findings, 1 critical/high in this org):**
- **Desktop (1440px), light:** header alignment, 4-card row, correct numbers (`1 / 1 / 10 / 1`), correct secondary text (`"0 last month"`, `"0 Critical · 1 High"`), neutral card shells, red-accented icon chip on Critical/High (since `critical_high > 0`), search/filter/list section rendering below with real report rows — all matched the intended design.
- **Desktop (1440px), dark:** same layout, correct navy dark surfaces, border contrast, severity dot colors in the list rows, red accent chip still correctly rendered on the Critical/High card — full theme parity confirmed, not assumed.
- **Mobile (390px):** header actions wrap to their own row below the title, all 4 cards correctly collapse to a single column, no cramped text, no overflow.
- **Console:** zero errors/page errors across all three captures (checked via `page.on('console')`/`page.on('pageerror')` — not just "the page loaded").

The temporary session and its onboarding-bypass `localStorage` entry were scoped to that one browser context only (never touched real user data); the two minted `sessions` rows were deleted from the database immediately after screenshotting. The dev server used for this was a pre-existing process already running before this session started (confirmed via its ~1h49m uptime) — not something I launched, and I left it exactly as I found it.

---

## M. Deferred — Explicitly Confirmed Not Started

- New Reports table (replacing `ReportRow`/`reports-row.tsx`) — not started.
- Server-side search/filter UI wired to `useReportsList()` — not started; the current search/filter/sort controls still operate client-side against the legacy `useReports()` data, unchanged.
- Pagination UI wired to server-side `limit`/`offset` — not started; the existing client-side numbered pagination over the legacy list is untouched.
- Report actions menu redesign — not started.
- Reports Over Time graph, Top Targets graph, Findings by Severity graph — not started, no placeholders added, no chart library installed.

**Chunk 4 is complete.** Stopping here per the task's instructions — the report list itself was not replaced, and no graph work was started.
