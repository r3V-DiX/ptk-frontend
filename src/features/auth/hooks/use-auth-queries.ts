/**
 * src/features/auth/hooks/use-auth-queries.ts
 *
 * React Query wrappers around the Auth V2 service (FI-A3.0). @tanstack/react-query
 * is already installed + mounted via QueryProvider, but had zero callers —
 * these are the first RQ hooks in the app.
 *
 * Design notes:
 *  - Mutations generate their own Idempotency-Key per user intent (via
 *    createIdempotencyKey) and pass it into the service, which forwards it on
 *    the Idempotency-Key header — making login/register/recovery complete
 *    replay-safe against network retries.
 *  - Mutations that establish or mutate a session apply the result to
 *    sessionStore and invalidate the affected query keys, so the app shell can
 *    navigate with auth state already in place.
 *  - The login/begin DECISION (otp / register / oauth / sso) is surfaced as the
 *    mutation's data, not swallowed — callers decide what the UX should show.
 *
 * The imperative use-auth() hook remains the primary flow used by the auth
 * pages; these hooks are the service-layer-ready path for components that
 * prefer declarative query state (and for future screens).
 */

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authService } from '@/features/auth/services/auth.service';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';
import { createIdempotencyKey } from '@/features/auth/utils/idempotency';

import type {
  AccountType,
  LoginBeginResponse,
  LoginCompleteRequest,
  LoginCompleteResponse,
  RegisterBeginResponse,
  RegisterCompleteRequest,
  RegisterCompleteResponse,
  V2FeaturesResponse,
  V2MeResponse,
  V2ResolvedContext,
  V2RevokeAllResponse,
  V2SelectOrganizationRequest,
  V2SelectWorkspaceRequest,
  V2SessionListResponse,
  V2OrganizationCreateRequest,
  V2OrganizationCreateResponse,
} from '@/features/auth/types/v2';

// ============================================
// QUERY KEYS
// ============================================

export const authQueryKeys = {
  all: ['auth'] as const,
  me: (identityId?: string | null) => ['auth', 'me', identityId ?? 'none'] as const,
  features: ['auth', 'features'] as const,
  sessions: (identityId?: string | null) => ['auth', 'sessions', identityId ?? 'none'] as const,
};

// ============================================
// LOGIN
// ============================================

/** POST /auth/login/begin — decision (otp/oauth/sso/register) returned as data. */
export function useV2LoginBegin() {
  return useMutation<LoginBeginResponse, Error, { email: string }>({
    mutationFn: ({ email }) => authServiceV2.loginBegin(email),
  });
}

/** POST /auth/login/complete — applies the session to sessionStore on success. */
export function useV2LoginComplete() {
  const queryClient = useQueryClient();
  return useMutation<LoginCompleteResponse, Error, LoginCompleteRequest>({
    mutationFn: (req) => authServiceV2.loginComplete(req, createIdempotencyKey()),
    onSuccess: (data) => {
      sessionStore.applySession({
        identity_id: data.identity_id,
        session_id: data.session_id,
        bearer_token: data.access_token,
        active_org_id: data.active_org_id ?? null,
        active_workspace_id: data.active_workspace_id ?? null,
      });
      queryClient.invalidateQueries({ queryKey: authQueryKeys.me(data.identity_id) });
    },
  });
}

// ============================================
// REGISTRATION
// ============================================

/** POST /auth/register/begin — account_type + email. */
export function useV2RegisterBegin() {
  return useMutation<RegisterBeginResponse, Error, { account_type: AccountType; email: string }>({
    mutationFn: ({ account_type, email }) => authServiceV2.registerBegin(account_type, email),
  });
}

/** POST /auth/register/complete — creates the account + session. */
export function useV2RegisterComplete() {
  const queryClient = useQueryClient();
  return useMutation<RegisterCompleteResponse, Error, RegisterCompleteRequest>({
    mutationFn: (req) => authServiceV2.registerComplete(req, createIdempotencyKey()),
    onSuccess: (data) => {
      sessionStore.applySession({
        identity_id: data.identity_id,
        session_id: data.session_id,
        bearer_token: data.access_token,
        active_org_id: data.organization_id ?? null,
        active_workspace_id: data.workspace_id ?? null,
      });
      queryClient.invalidateQueries({ queryKey: authQueryKeys.me(data.identity_id) });
    },
  });
}

// ============================================
// CURRENT USER / FEATURES / SESSIONS
// ============================================

/** GET /auth/me — full profile + memberships + context (identity from bearer session, FI-A3.1). */
export function useV2Me(identityId?: string | null) {
  return useQuery<V2MeResponse, Error>({
    queryKey: authQueryKeys.me(identityId),
    queryFn: () => authServiceV2.getV2Me(),
    enabled: Boolean(identityId),
    staleTime: 60 * 1000,
  });
}

/** GET /auth/features — enabled features for the bearer session (FI-A3.1). */
export function useV2Features() {
  return useQuery<V2FeaturesResponse, Error>({
    queryKey: authQueryKeys.features,
    queryFn: () => authServiceV2.getV2Features(),
    retry: 0,
  });
}

/** GET /sessions?identity_id=... — paged device list. */
export function useV2SessionList(identityId?: string | null) {
  return useQuery<V2SessionListResponse, Error>({
    queryKey: authQueryKeys.sessions(identityId),
    queryFn: () => authServiceV2.listV2Sessions(identityId!),
    enabled: Boolean(identityId),
    staleTime: 30 * 1000,
  });
}

// ============================================
// LOGOUT / REVOCATION
// ============================================

/** Shared logout — dual-mode (V2 revoke when a V2 session exists, V1 cookie otherwise). */
export function useV2Logout() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: () => authService.logout(),
    onSuccess: () => {
      sessionStore.clear();
      queryClient.clear();
    },
  });
}

/** DELETE /sessions/{session_id} — revoke one device session. */
export function useV2RevokeSession() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (sessionId) => authServiceV2.revokeV2Session(sessionId).then(() => undefined),
    onSuccess: () => {
      const identityId = sessionStore.getIdentityId();
      if (identityId) {
        queryClient.invalidateQueries({ queryKey: authQueryKeys.sessions(identityId) });
      }
    },
  });
}

/** DELETE /sessions?identity_id=... — revoke every session of an identity. */
export function useV2RevokeAllSessions() {
  const queryClient = useQueryClient();
  return useMutation<V2RevokeAllResponse, Error, string>({
    mutationFn: (identityId) => authServiceV2.revokeAllV2Sessions(identityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

// ============================================
// ORGANIZATION / WORKSPACE CONTEXT
// ============================================

/** POST /auth/context/organization — resolve the active org + sync context. */
export function useV2SwitchOrganization() {
  const queryClient = useQueryClient();
  return useMutation<V2ResolvedContext, Error, V2SelectOrganizationRequest>({
    mutationFn: (req) => authServiceV2.selectV2Organization(req),
    onSuccess: (ctx) => {
      sessionStore.applyContext({
        active_org_id: ctx.active_org_id ?? null,
        active_workspace_id: ctx.active_workspace_id ?? null,
      });
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

/** POST /auth/context/workspace — resolve the active workspace + sync context. */
export function useV2SwitchWorkspace() {
  const queryClient = useQueryClient();
  return useMutation<V2ResolvedContext, Error, V2SelectWorkspaceRequest>({
    mutationFn: (req) => authServiceV2.selectV2Workspace(req),
    onSuccess: (ctx) => {
      sessionStore.applyContext({
        active_org_id: ctx.active_org_id ?? null,
        active_workspace_id: ctx.active_workspace_id ?? null,
      });
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}

// ============================================
// ORGANIZATION CREATION (FE-ONB-V2-2)
// ============================================

/** POST /api/v2/organizations — create org + org-owned workspace + owner membership. */
export function useV2CreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation<V2OrganizationCreateResponse, Error, V2OrganizationCreateRequest>({
    mutationFn: (req) => authServiceV2.createV2Organization(req),
    onSuccess: (result) => {
      sessionStore.applyContext({
        active_org_id: result.organization_id,
        active_workspace_id: result.workspace_id,
      });
      queryClient.invalidateQueries({ queryKey: authQueryKeys.all });
    },
  });
}
