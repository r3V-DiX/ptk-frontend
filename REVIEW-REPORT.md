# Frontend Code Review Report

**Generated:** 2026-08-15
**Scope:** Full `ptk-frontend` codebase (Next.js + TypeScript + Tailwind)
**Verdict:** REQUEST CHANGES

---

## Review Summary

**Verdict:** REQUEST CHANGES

**Overview:** A thoughtfully-architected dual-mode (V1 cookie / V2 bearer) Next.js app with a centralized axios client, clear `src/features/*` boundaries, and unusually careful auth-race handling. However, there are concrete security and correctness issues around token storage, middleware trust of a client-set cookie, a side effect inside a render body, and brittle role derivation that warrant changes before merge.

---

## Critical Issues

### 1. V2 bearer token persisted to `localStorage` — XSS-exfiltratable
**File:** `src/lib/store/sessionStore.ts:32,112-119,171`
**Problem:** The V2 **bearer access token is persisted to `localStorage`** (key `ptk_v2_session`) and read on every request by the axios interceptor. `localStorage` is readable by any script, so a single XSS (and this repo has 149 `as any` casts plus no HTML sanitizer library) can exfiltrate the live bearer and perform authenticated API calls. This is a deliberate trade-off (documented because the JS must read it synchronously), but the blast radius is high.
**Fix:** Move the bearer to an HttpOnly cookie set by the backend (the V1 path already does this), or, at minimum, document this as an accepted risk in the threat model and strip the token from any client-exfiltratable surface.

### 2. Middleware trusts client-set, spoofable `ptk_v2_auth` cookie for edge auth
**Files:** `src/middleware.ts:59-61` + `src/lib/store/sessionStore.ts:50-69`
**Problem:** The edge auth gate trusts the client-set **`ptk_v2_auth` presence cookie** (`hasSession = !!sessionCookie || !!v2PresenceCookie`). That cookie is written via `document.cookie` (no `Secure`, no `HttpOnly`) and is trivially spoofable by any visitor, letting them load the SPA shell on protected routes. The code comments acknowledge real access is backend-enforced, but it means the Next.js middleware provides **zero edge-level protection** for V2 sessions (anyone can reach `/dashboard` prerender + mounting). Not a full bypass (APIs still 401), but it defeats the purpose of an edge guard.
**Fix:** Add the `Secure` attribute at minimum. Trusting client-controlled cookies for *any* routing decision is a red flag — ideally the edge middleware should validate the bearer via a backend `/auth/verify` call or rely solely on the HttpOnly V1 cookie path for middleware-level gating.

---

## Important Issues

### 3. Side effect (navigation) inside render body
**File:** `src/features/onboarding/OnboardingGate.tsx:290-292`
**Problem:** `window.location.replace('/onboarding')` is called **inside the render body** when the derived `stage` needs user input. Side effects during render run on every render (and during the RSC/SSR pass unless guarded), risking navigation thrash and React warnings.
**Fix:** Move into a `useEffect` keyed on `stage`.

### 4. Role derived via brittle substring matching
**File:** `src/features/auth/services/auth.service.v2.ts:93-94`
**Problem:** Role is derived with substring matching: `roleId.includes('admin') || roleId.includes('owner')` feeds `UserProfile.role` (`'ADMIN' | 'USER'`), which `ProtectedRoute.tsx:34-36` then uses to route users to `/admin/dashboard`. Substring matching is brittle: any future seeded role whose `role_id` merely *contains* "admin"/"owner" (e.g. a future `role_admin_assistant` or a typo) would be promoted to ADMIN in the global `role`. Backend is authoritative so impact is UX/misrouting, but it should use exact equality against `V2_ROLES` (already defined in `useV2Permissions.ts:58-63`).
**Fix:** Replace `includes` with exact match against the authoritative role IDs from backend.

### 5. Hardcoded client-side permission map that will drift from backend
**File:** `src/features/auth/hooks/useV2Permissions.ts:155-179`
**Problem:** The `roleHasPermission` map is a **hardcoded copy of the backend role→permission catalog** with an explicit "if the backend catalog changes, this MUST be updated to match" comment. Because frontend gating is UX-only this is tolerable, but it is a guaranteed drift source: a backend permission change silently desyncs UI gating (e.g. showing an action the user can't actually perform, or hiding one they can).
**Fix:** Prefer shipping the resolved permission set from `/auth/me`/session rather than re-deriving it client-side.

### 6. `as any` casts at API boundary defeat strict types
**Files:** `src/features/findings/services/findings.service.ts:111` and `src/features/orgs/services/org.service.ts:172,194` (149 occurrences across `src`)
**Problem:** `as any` casts (`return res.data as any`, `ptkClient.get<any>(...)`) bypass the strict-type contract at the API boundary and silently widen types. With 149 `as any` occurrences across `src`, real response-shape regressions (the exact class of bug the unified envelope + `ApiResponse<T>` types were built to catch) pass the compiler.
**Fix:** Add runtime validation (zod) at the boundary and remove the casts.

---

## Suggestions

### 7. `useSessionGuard` polls in background tabs
**Files:** `src/components/layout/AppShell.tsx:80-96` + `src/hooks/use-session-guard.ts:7,69`
**Problem:** `useSessionGuard` polls `getCurrentUser()` every 30s with no `document.hidden` guard, so it keeps firing in backgrounded tabs.
**Fix:** Pause the interval when `document.hidden` is true.

### 8. Duplicate `/auth/me` fetch on mount
**Files:** `src/contexts/auth-context.tsx` + `src/features/auth/hooks/useV2Capabilities.ts:128`
**Problem:** On app mount, `/api/v2/auth/me` is fetched **twice**: once imperatively by `useAuth().refreshUser()` (via `getV2UserProfile`) and once by `useV2Capabilities` through React Query (`useV2Me`). Different cache keys → no dedup.
**Fix:** Route both through the same RQ query key to collapse into one request.

### 9. `mapUser` applies unchecked casts without validation
**File:** `src/features/auth/services/auth.service.ts:121-148`
**Problem:** `mapUser` applies unchecked `as string`/`as boolean` casts to every field with no shape validation; malformed backend payloads propagate as `undefined` into the UI rather than failing loudly.
**Fix:** Validate with zod at the service boundary.

### 10. `redirectAfterLogin` uses `sessionStorage` flag set by registration
**File:** `src/features/auth/hooks/use-auth.ts:218-228`
**Problem:** `redirectAfterLogin` reads `WELCOME_FLAG` from `sessionStorage`; a prior *registration* sets it, so a later *login* (which never clears it) can wrongly route an existing user to `/onboarding`.
**Fix:** Scope or clear the flag per session.

### 11. Zero test files exist
**Problem:** `find src -name '*.test.*' -o -name '*.spec.*'` → 0. For an auth/authorization codebase of this complexity, add at least unit coverage for `resolveOnboardingStage`, `useV2Permissions` capability logic, and the `client.ts` envelope unwrap/error-normalization paths.

---

## What's Done Well

- **No XSS exposure from API content.** The only `dangerouslySetInnerHTML` is the inert theme-init script in `src/app/layout.tsx:52` (no user input). No markdown/HTML rendering libraries are installed, and AI-generated content in `src/features/dashboard/components/AiSummary.tsx` is rendered as escaped plain text (`<p>`/`<li>`), not HTML — a genuinely good posture for an app that displays LLM output.
- **Careful async race handling** in `src/features/auth/hooks/use-auth.ts`: the `refreshSeq` ref + `pathnameRef` pattern correctly drops stale `getCurrentUser` responses and avoids re-firing the mount effect on every navigation (lines 104-114, 150-187).
- **Centralized, well-documented API client** (`src/lib/api/client.ts`) with a single envelope-unwrap interceptor, normalized error shape, AI-timeout bump, and consent/expiry event dispatch — the dual-mode V1/V2 logic is thoroughly commented and coherent.
- **Auth-race hardening in `use-session-guard.ts`** (requires two *consecutive* confirmed-auth failures, AU-3) correctly avoids false session-expiry from the V2→V1 fallback 401s.
- **Consent gate correctness** (`OnboardingGate.tsx:192`, `consent-context.tsx`) blocks app mounting and V1 reads until consent is recorded (FE-ONB-V2-3), with sensible fail-open behavior.

---

## Verification Story

| Check | Result |
|-------|--------|
| Tests reviewed | **No** — `0` test files found anywhere in `src`. Coverage is absent for auth, permissions, and the API envelope logic. |
| Type-check verified | **Yes** — `npm run type-check` (`tsc --noEmit`) passes cleanly. |
| Build verified | **Yes** — `npm run build` completes; all routes prerender/compile without error. |
| Security checked | **Yes** — reviewed middleware trust model, token storage, `dangerouslySetInnerHTML`, role/permission derivation, and API-content rendering. Headline concerns are the localStorage bearer token (XSS-exfiltratable) and the client-set, spoofable `ptk_v2_auth` cookie used as an edge auth gate. |