# FE-V2-REPORTS-DATA-LAYER-1 Implementation Report

## Chunk 3 of the PenToolKit Reports Dashboard Redesign — Frontend Data Layer

**Status:** COMPLETE
**Scope:** New, independently-ready data layer (types, service, hooks) for `GET /api/v2/reports` and `GET /api/v2/reports/summary`. Additive only — the visible Reports page is untouched.

---

## A. Files Changed

| File | Change |
|---|---|
| `src/features/reports/types.ts` | Modified — added the list/summary type set (§B) |
| `src/config/api.config.ts` | Modified — added `REPORTS_V2.LIST` / `REPORTS_V2.SUMMARY` endpoint paths |
| `src/features/reports/services/reports-list.service.ts` | **New** — `listReports()`, `getReportsSummary()` |
| `src/features/reports/services/reports.service.ts` | Modified — re-exports the two new functions from the file above (split out to stay under the project's 350-line limit; see §A note below) |
| `src/features/reports/hooks/use-reports-list.ts` | **New** — `useReportsList()` |
| `src/features/reports/hooks/use-reports-summary.ts` | **New** — `useReportsSummary()` |
| `src/features/reports/index.ts` | Modified — barrel-exports the two new hooks |
| `src/tests/reports-v2-list-summary.test.mjs` | **New** — 14 tests, matching the existing lifecycle test's style |

**Note on the service split:** adding `listReports()`/`getReportsSummary()` directly into `reports.service.ts` pushed it to 373 lines, over this project's 350-line file-size rule. Rather than leave it oversized, the two new functions (and their response normalizer) were factored into a new `reports-list.service.ts` — a genuinely distinct data concern (list/analytics reads) from that file's existing report-generation/download pipeline — with a two-line re-export left in `reports.service.ts` so it remains the one canonical import path and nothing that already imports from it breaks.

`src/app/dashboard/reports/page.tsx` and `src/app/dashboard/reports/_useReports.ts` were **not touched** — confirmed via `git diff --stat`, zero changes to either file.

---

## B. Types Added/Reused

**Reused, not duplicated** (per the task's explicit instruction to search before creating):
- `ReportStatus` (`'QUEUED'|'RUNNING'|'READY'|'FAILED'|'BLOCKED'`) — already existed in this file, already correct (includes `BLOCKED`). Reused directly for `ReportAttempt.status` and `ReportListItem.latest_status` rather than declaring a second `ReportsStatus`/`ReportGenerationStatus` union.
- `ReportFormat` (`'html'|'pdf'|'csv'|'json'|'docx'`) — already existed, reused directly for `ReportAttempt.format` and `ReportListItem.available_formats`.

**New** (searched first — confirmed no shared `SeveritySummary`-shaped interface exists anywhere in the frontend; every existing consumer, e.g. `dashboard.service.ts`, `targets.service.ts`, inlines the same 5-key shape independently):
- `SeveritySummary` — the one shared severity-count shape, used for both `ReportListItem.severity` and `ReportsSummary.severity`.
- `ReportsSource` (`'single_scan'|'scheduled'`) — matches the backend exactly; `bulk_scan` is deliberately not a member since the backend rejects it as a filter value (bulk-report unification is a separate, later chunk).
- `ReportsListSort` (`'newest'|'oldest'|'most_findings'`).
- `ReportsSummaryRange` (`'7d'|'30d'|'90d'`).
- `ReportAttempt` — one Report row's list-safe metadata; used for **both** `ReportListItem.report` (latest attempt, any status) and `latest_ready_report` (always READY when present) — mirrors the backend reusing one Pydantic model for both rather than declaring two near-identical types.
- `ReportTargetInfo`, `ReportListItem`, `ReportsListPagination` (field-for-field identical to the backend's `meta.pagination` block — no renaming), `ReportsListResponse`.
- `ReportTrendPoint`, `TopTargetSummary`, `ReportsSummary` — confirmed **no** `compliance_reports` or `avg_report_size` field, matching the backend exactly; the type does not imply either exists.
- `ReportsListQuery` — frontend-local query-state shape for the future toolbar (camelCase `dateFrom`/`dateTo`, since this is request-building state, not a response type).
- `DEFAULT_REPORTS_LIST_QUERY` (`{ limit: 20, offset: 0, sort: 'newest' }`) and `DEFAULT_REPORTS_SUMMARY_RANGE` (`'30d'`) — single source of truth for defaults, imported by both the service and the hooks rather than hard-coded in multiple places.

All new response types are snake_case, matching this file's existing convention exactly (`GenerateReportData`, `ReportStatusData`, etc. already do the same — there is no camelCase-aliasing layer anywhere in this service).

---

## C. Service Functions

Both in `src/features/reports/services/reports-list.service.ts`, re-exported from `reports.service.ts`.

### `listReports(query?: Partial<ReportsListQuery>): Promise<ReportsListResponse>`
`GET /api/v2/reports`. Builds the request params explicitly (not passing the raw query object through to axios) so that:
- `limit`/`offset`/`sort` always default and are always sent.
- `q` is trimmed; only sent if non-empty after trimming.
- `status`/`format`/`source`/`dateFrom`→`date_from`/`dateTo`→`date_to` are each only added to the params object when truthy — `undefined`, `null`, and `''` are never serialized as query keys (verified by test, §I).
- Returns `{ items, pagination }`, normalized from the backend's `ApiResponse.paginated` envelope (`data[]` + `meta.pagination`) via a local `normalizeReportsListResponse()` helper that mirrors the `normalizePaginated()` pattern already established in `src/features/scheduled-scans/services/scheduled-scans.service.ts` — not a new fetch architecture.

### `getReportsSummary(range?: ReportsSummaryRange): Promise<ReportsSummary>`
`GET /api/v2/reports/summary`. Defaults to `'30d'` explicitly (sent on every request, not relying on the backend's own default) via `DEFAULT_REPORTS_SUMMARY_RANGE`. Unwraps the `ApiResponse.ok` envelope using the exact same inline pattern the existing `generateReport()`/`getReportStatus()` functions in this feature already use (`res.data?.data ?? (res.data as unknown as T)`), rather than introducing a different unwrapping helper.

---

## D. List Hook

`src/features/reports/hooks/use-reports-list.ts` — `useReportsList(query?, options?)`.

**Input:** `query: Partial<ReportsListQuery>` (any subset of `limit/offset/q/status/format/source/dateFrom/dateTo/sort` — merged with `DEFAULT_REPORTS_LIST_QUERY` before use, both for the actual request and for the query key, so a caller passing `{}` and one passing the fully-expanded defaults hit the same cache entry). `options.orgId` optionally overrides the org derived from `sessionStore.getActiveOrgId()`; `options.enabled` gates the query.

**Returns:**
```ts
{
  reports: ReportListItem[];       // [] while loading/on error, never undefined
  pagination: ReportsListPagination; // zeroed shape while loading, never undefined
  isLoading: boolean;               // true only on the very first fetch (no cached data)
  isRefreshing: boolean;            // true while fetching AND stale data already visible
  error: Error | null;
  refresh: () => void;              // TanStack's refetch, renamed to match the requested API
  ...rest of the underlying useQuery result (isError, isSuccess, status, etc.)
}
```
Built on `@tanstack/react-query`'s `useQuery` (already installed, already the established pattern in this feature — `use-report-status.ts`, `use-generate-report.ts`) — no new query library, no custom fetch/cancellation machinery, since TanStack Query already owns request de-duplication and in-flight cancellation on query-key change (see §F/race-safety below).

---

## E. Summary Hook

`src/features/reports/hooks/use-reports-summary.ts` — `useReportsSummary(range?, options?)`.

**Input:** `range: ReportsSummaryRange = '30d'`, plus the same `options.orgId`/`options.enabled` shape as the list hook.

**Returns:**
```ts
{
  summary: ReportsSummary | undefined;
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
  refresh: () => void;
  ...rest of the underlying useQuery result
}
```
`staleTime: 30_000` deliberately matches the backend's own Redis cache TTL for this endpoint (per the Chunk 2B report) — no point the frontend treating its copy as fresher than what it was actually served. Nothing in this hook computes any summary value client-side; every field is read directly off the backend response.

---

## F. Pagination Handling

`limit`/`offset` are the only pagination controls — both hooks/services are strictly server-side: `listReports()` sends exactly the `limit`/`offset` it's given, once, and returns exactly what the server returns for that page. `pagination` in the hook's return value comes verbatim from the backend's `meta.pagination` block (`total`, `limit`, `offset`, `has_more`) — no client-side slicing, no accumulating pages into a growing array, no "load more" concatenation logic. This is a deliberate contrast with the *old* `_useReports.ts` (which fetches up to 100/50 items and does everything client-side) — the new data layer does not repeat that pattern, per the task's explicit instruction (§17).

**Request race safety:** handled entirely by TanStack Query's built-in query-key mechanism, not a custom implementation. Each distinct `(orgId, query)` / `(orgId, range)` combination is its own query key; when a component's inputs change (new filter, new page, new org), TanStack Query automatically supersedes the in-flight request for the old key — a slow, stale response can't overwrite newer state because the component is now subscribed to a different key entirely. This is the project's already-established mechanism (used identically by `use-report-status.ts` and every other `useQuery` hook in the codebase) — no `AbortController` or request-ID scheme was added, since none is needed on top of it.

---

## G. Error/Loading Behavior

- **Error normalization:** both hooks expose `error: Error | null` directly from TanStack Query's `error` field — the query functions (`listReports`/`getReportsSummary`) let axios/ptkClient's existing error handling propagate rather than catching and re-wrapping, so callers get the same normalized error shape every other hook in this codebase already produces. No new error-handling framework introduced.
- **Loading vs. refreshing:** `isLoading` = TanStack's `isLoading` (true only when there is no cached data yet — the correct signal for a skeleton). `isRefreshing` = `isFetching && !isLoading` (a fetch is in flight but stale data is already visible — e.g. a filter changed, or a background refetch) — the correct signal for a subtle indicator instead of blanking the UI. This distinction is derived, not stored separately, so it can never drift out of sync with the underlying query state.
- **Empty responses:** an empty workspace (`reports: []`, `pagination.total: 0`, or a summary with every metric at `0` and `top_targets: []`) is not treated as an error anywhere in this layer — it's simply the data the query resolved to. Verified by test (§I, test 9).

---

## H. Existing Functionality Preserved

`generateReport()`, `getReportStatus()`, `downloadReport()`, `getScanReport()`, `getBulkReport()`, `downloadBulkReport()` — every existing export from `reports.service.ts` — are **unchanged**, same names, same signatures, same behavior. `git diff` on `reports.service.ts` shows only an additive 9-line block (the re-export) with nothing removed or altered elsewhere in the file. `ScanReportButton`, `ReportsExportButtons`, and `RecentReports` (the three consumers named in the task) import functions this chunk never touched the internals of. `src/tests/reports-v2-lifecycle.test.mjs` (the existing 19-test generate/poll/download contract suite) was re-run and still passes in full (§I).

---

## I. Tests

```
$ npm test
...
# tests 177
# suites 13
# pass 177
# fail 0
```

All 177 existing + new tests pass, including:
- `reports-v2-lifecycle.test.mjs` (19 tests, unchanged) — confirms the generate/poll/download contract is untouched.
- `reports-v2-list-summary.test.mjs` (**new**, 14 tests) — covering exactly the task's required scenarios:
  - **Service query serialization** (tests 1-8): defaults always sent; `q` trimmed and omitted when empty; `status`/`format`/`source` omitted when undefined, sent verbatim when present; `dateFrom`/`dateTo` → `date_from`/`date_to`; a combined test asserting the serialized params object's key set contains *only* `limit`/`offset`/`sort` when every optional filter is `undefined` (i.e., no `status: undefined` leaking into the object); custom limit/offset/sort overrides; all 3 sort values; all 5 `ReportStatus` and all 5 `ReportFormat` values round-trip correctly as filters.
  - **Response mapping** (tests 9-10): list response → `{ items, pagination }` correctly, including an empty-workspace case; summary response unwraps the envelope correctly and asserts `compliance_reports`/`avg_report_size` are absent (not silently assumed present).
  - **Status values** (test 11): `BLOCKED` explicitly confirmed present in the 5-value set and confirmed it serializes as a status filter.
  - **Summary range** (test 12): exactly `7d`/`30d`/`90d`, default `30d`.
  - Two additional tests beyond the minimum ask: default-query-value regression guard (test 13) and org-scoped query-key collision safety for both hooks, including across different `range` values for the same org (test 14) — directly verifying the race-safety/cache-isolation claims in §F.

---

## J. Build Verification

```
$ npx tsc --noEmit                    → exit 0, zero errors
$ npx eslint src/features/reports     → 4 pre-existing errors (all `any`, in
                                          reports.service.ts, confirmed via
                                          `git diff` to be untouched by this
                                          chunk — the same 4 lines existed
                                          before this work started); the one
                                          `any` this chunk introduced (in the
                                          new response normalizer) was fixed
                                          with a proper local interface
                                          instead of suppressed
$ npm test                            → 177 passed, 0 failed
$ npm run build                       → exit 0, all 70 routes compiled,
                                          including /dashboard/reports
                                          (unchanged, still static)
```

No `any` was used to bypass a type problem introduced by this chunk's own code.

---

## K. Deferred UI Work — Explicitly Confirmed Not Started

- `/dashboard/reports` page redesign — not started; `page.tsx` has zero diff.
- Summary/stat cards — not started.
- Table/list replacement — not started; `_useReports.ts` still powers the current page, untouched.
- Filters/toolbar UI — not started; `ReportsListQuery` exists as a type only, no component consumes it yet.
- Graphs / chart library — not started, not installed.
- No mock or fake analytics data was introduced anywhere in this chunk.

**Chunk 3 is complete.** Stopping here per the task's instructions — the new data layer (`useReportsList`, `useReportsSummary`, and their underlying types/services) is independently built, typed, tested, and build-verified, ready for Chunk 4 to consume without needing any further data-layer work.
