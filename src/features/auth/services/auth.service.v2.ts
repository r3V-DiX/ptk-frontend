/**
 * src/features/auth/services/auth.service.v2.ts
 *
 * Auth V2 service (FI-A3.0). Every method maps 1:1 to a route on the real
 * Auth V2 backend — ptk-backend/app/api/v2/auth/{login,registration,
 * oauth,me,context,session,features}.py and app/api/v2/sessions.py.
 * Nothing here is guessed: request bodies, response shapes and the
 * `Idempotency-Key` header requirement all mirror the backend schemas.
 *
 * Transport: methods use ptkClient, whose response interceptor auto-unwraps the
 * standard ApiResponse envelope, so `res.data` is the payload type directly.
 * Web client session authentication is carried via HttpOnly cookies (ptk_session)
 * with credentials: true. X-Org-ID is skipped for all `/api/v2/auth` paths.
 *
 * Security Architecture (VULN-05):
 *   - Completion routes (login/register/complete + OAuth) issue HttpOnly session
 *     cookies. No raw bearer tokens are stored or sent by browser requests.
 *   - GET /auth/session and GET /auth/features authenticate via
 *     `get_authenticated_context`, resolving the identity directly from the
 *     HttpOnly cookie (or Bearer header for programmatic CLI/API callers).
 */

import { ptkClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { sessionStore } from '@/lib/store/sessionStore';
import { createIdempotencyKey } from '@/features/auth/utils/idempotency';

import type { AccountStatus, OrgRole, UserProfile } from './auth.service';
import type {
  AccountType,
  LoginBeginResponse,
  LoginCompleteRequest,
  LoginCompleteResponse,
  OAuthLinkRequest,
  OAuthLinkResponse,
  OAuthLoginRequest,
  OAuthLoginResponse,
  OAuthUnlinkRequest,
  OAuthUnlinkResponse,
  OAuthUrlResponse,
  RegisterBeginResponse,
  RegisterCompleteRequest,
  RegisterCompleteResponse,
  V2FeaturesResponse,
  V2Identity,
  V2MeResponse,
  V2OrganizationListResponse,
  V2ResolvedContext,
  V2RevokeAllResponse,
  V2SelectOrganizationRequest,
  V2SelectWorkspaceRequest,
  V2SessionListItem,
  V2SessionListResponse,
  V2SessionResponse,
  V2OrganizationCreateRequest,
  V2OrganizationCreateResponse,
} from '@/features/auth/types/v2';

// ============================================
// V2 → V1 PROFILE MAPPING
// ============================================

function splitDisplayName(displayName: string | null | undefined): { first: string; last: string } {
  if (!displayName) return { first: '', last: '' };
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

function mapV2Status(status: string): AccountStatus {
  const s = status.toUpperCase();
  if (s === 'ACTIVE' || s === 'INACTIVE' || s === 'PENDING' || s === 'SUSPENDED') {
    return s as AccountStatus;
  }
  if (s === 'DISABLED') return 'INACTIVE';
  return 'ACTIVE';
}

function parseOrgRole(rawRole: string | null | undefined): OrgRole {
  if (!rawRole) return null;
  const normalized = rawRole.toLowerCase().replace(/^role_/, '').trim();
  if (normalized === 'owner') return 'owner';
  if (normalized === 'admin') return 'admin';
  if (normalized === 'analyst') return 'analyst';
  if (normalized === 'member') return 'member';
  if (normalized === 'viewer') return 'viewer';
  return null;
}

/**
 * Map a V2 IdentityResponse onto the legacy V1 UserProfile so existing pages
 * keep rendering unchanged.
 *
 * CRITICAL (FE-V2-PLATFORM-ADMIN-2 Phase 1):
 * Platform Admin authority (isPlatformAdmin) is strictly derived from identity.role === 'ADMIN'.
 * Organization roles (Owner, Admin, Analyst, Member, Viewer) are tenant-scoped and NEVER elevate
 * or grant Platform Admin authority.
 */
export function mapV2IdentityToProfile(
  identity: V2Identity,
  memberships?: V2MeResponse['memberships'],
  activeOrgId?: string | null,
  activeWorkspaceId?: string | null,
  authProviders?: string[],
): UserProfile {
  const { first, last } = splitDisplayName(identity.display_name);

  // Platform authority: strictly derived from identity.role === 'ADMIN'
  const isPlatformAdmin = identity.role === 'ADMIN';
  const role: 'ADMIN' | 'USER' = isPlatformAdmin ? 'ADMIN' : 'USER';

  // Organization authority: strictly derived from active membership in activeOrgId (or first active membership)
  let orgRole: OrgRole = null;
  if (memberships && memberships.length > 0) {
    const activeMembership = activeOrgId
      ? memberships.find((m) => m.org_id === activeOrgId)
      : memberships[0];
    orgRole = parseOrgRole(activeMembership?.role_id);
  }

  const providers = authProviders ?? identity.auth_providers ?? [];
  const isGoogleLinked = Boolean(
    identity.is_google_linked ||
    providers.includes('google') ||
    providers.includes('oauth_google') ||
    providers.includes('OAUTH_GOOGLE')
  );
  const isMicrosoftLinked = Boolean(
    identity.is_microsoft_linked ||
    providers.includes('microsoft') ||
    providers.includes('oauth_microsoft') ||
    providers.includes('OAUTH_MICROSOFT')
  );

  return {
    id: identity.id,
    email: identity.primary_email,
    firstName: first,
    lastName: last,
    phone: null,
    role,
    isPlatformAdmin,
    orgRole,
    status: mapV2Status(identity.status),
    // V2 /auth/me does not return email-verification state; treat as verified
    // (the identity only exists once its primary email was verified).
    isEmailVerified: true,
    profileImage: identity.avatar_url ?? null,
    isGoogleLinked,
    isMicrosoftLinked,
    accountType: identity.account_type,
    activeOrgId: activeOrgId ?? null,
    activeWorkspaceId: activeWorkspaceId ?? null,
    memberships: memberships ?? [],
    createdAt: identity.created_at ?? undefined,
    updatedAt: identity.updated_at ?? undefined,
  };
}

// ============================================
// AUTH SERVICE V2
// ============================================

class AuthServiceV2 {
  // ── Login ──────────────────────────────────────────────────────────────────

  /**
   * POST /auth/login/begin — route the email (otp / oauth / sso / register).
   * When the decision is OTP, the issued verification_id is persisted to
   * sessionStore so the follow-up login/complete can chain across page-level
   * calls (the V2 begin → complete flow requires it).
   */
  async loginBegin(email: string, turnstileToken?: string): Promise<LoginBeginResponse> {
    const res = await ptkClient.post<LoginBeginResponse>(API_ENDPOINTS.AUTH_V2.LOGIN.BEGIN, {
      email,
      ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
    });
    if (res.data.decision === 'otp' && res.data.otp?.verification_id) {
      sessionStore.setPending({
        verification_id: res.data.otp.verification_id,
        email,
        kind: 'login',
      });
    }
    return res.data;
  }

  /**
   * POST /auth/login/complete — verify the OTP and establish the session.
   * Idempotency-Key makes replay of the same intent return the same session
   * instead of creating a second one.
   */
  async loginComplete(
    req: LoginCompleteRequest,
    idempotencyKey: string = createIdempotencyKey(),
  ): Promise<LoginCompleteResponse> {
    const res = await ptkClient.post<LoginCompleteResponse>(
      API_ENDPOINTS.AUTH_V2.LOGIN.COMPLETE,
      req,
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return res.data;
  }

  // ── Registration ───────────────────────────────────────────────────────────

  /**
   * POST /auth/register/begin — start OTP verification for a new account.
   * The issued verification_id is stored (kind: 'register') so register/complete
   * can chain. account_type routes the challenge (business uses OTP purpose
   * business_verify); register/complete dispatches the business workflow when the
   * caller sends account_type: "business" (FI-A5.1B).
   */
  async registerBegin(
    accountType: AccountType,
    email: string,
    turnstileToken?: string,
  ): Promise<RegisterBeginResponse> {
    const res = await ptkClient.post<RegisterBeginResponse>(API_ENDPOINTS.AUTH_V2.REGISTER.BEGIN, {
      account_type: accountType,
      email,
      ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
    });
    sessionStore.setPending({
      verification_id: res.data.verification_id,
      email,
      kind: 'register',
    });
    return res.data;
  }

  async registerComplete(
    req: RegisterCompleteRequest,
    idempotencyKey: string = createIdempotencyKey(),
  ): Promise<RegisterCompleteResponse> {
    const res = await ptkClient.post<RegisterCompleteResponse>(
      API_ENDPOINTS.AUTH_V2.REGISTER.COMPLETE,
      req,
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return res.data;
  }

  // ── OAuth ──────────────────────────────────────────────────────────────────

  /** GET /auth/oauth/google/url — get Google OAuth consent URL. */
  async getGoogleAuthUrl(accountType?: string, redirectUri?: string): Promise<OAuthUrlResponse> {
    const params: Record<string, string> = {};
    if (accountType) params.account_type = accountType;
    if (redirectUri) params.redirect_uri = redirectUri;
    const res = await ptkClient.get<OAuthUrlResponse>(
      API_ENDPOINTS.AUTH_V2.OAUTH.GOOGLE_URL,
      { params: Object.keys(params).length ? params : undefined }
    );
    return res.data;
  }

  /** POST /auth/oauth/google — authorization-code exchange (anonymous). */
  async oauthGoogle(req: OAuthLoginRequest): Promise<OAuthLoginResponse> {
    const res = await ptkClient.post<OAuthLoginResponse>(API_ENDPOINTS.AUTH_V2.OAUTH.GOOGLE, req, {
      timeout: 60000,
    });
    return res.data;
  }

  /** GET /auth/oauth/microsoft/url — get Microsoft OAuth consent URL. */
  async getMicrosoftAuthUrl(accountType?: string, redirectUri?: string): Promise<OAuthUrlResponse> {
    const params: Record<string, string> = {};
    if (accountType) params.account_type = accountType;
    if (redirectUri) params.redirect_uri = redirectUri;
    const res = await ptkClient.get<OAuthUrlResponse>(
      API_ENDPOINTS.AUTH_V2.OAUTH.MICROSOFT_URL,
      { params: Object.keys(params).length ? params : undefined }
    );
    return res.data;
  }

  /** POST /auth/oauth/microsoft — authorization-code exchange (anonymous). */
  async oauthMicrosoft(req: OAuthLoginRequest): Promise<OAuthLoginResponse> {
    const res = await ptkClient.post<OAuthLoginResponse>(API_ENDPOINTS.AUTH_V2.OAUTH.MICROSOFT, req, {
      timeout: 60000,
    });
    return res.data;
  }

  /** POST /auth/oauth/link — attach an OAuth credential (bearer required). */
  async linkOAuth(req: OAuthLinkRequest): Promise<OAuthLinkResponse> {
    const res = await ptkClient.post<OAuthLinkResponse>(API_ENDPOINTS.AUTH_V2.OAUTH.LINK, req, {
      timeout: 60000,
    });
    return res.data;
  }

  /** POST /auth/oauth/unlink — detach an OAuth credential (bearer required). */
  async unlinkOAuth(req: OAuthUnlinkRequest): Promise<OAuthUnlinkResponse> {
    const res = await ptkClient.post<OAuthUnlinkResponse>(API_ENDPOINTS.AUTH_V2.OAUTH.UNLINK, req);
    return res.data;
  }

  // ── Current user / session / features ──────────────────────────────────────

  /**
   * GET /auth/me — full profile + memberships + context. FI-A3.1: the identity
   * is resolved from the bearer session via get_authenticated_context, so no
   * identity_id input is sent.
   */
  async getV2Me(): Promise<V2MeResponse> {
    const res = await ptkClient.get<V2MeResponse>(API_ENDPOINTS.AUTH_V2.ME);
    return res.data;
  }

  /**
   * GET /auth/me mapped to the legacy UserProfile, and the resolved context
   * synced into sessionStore/orgStore so resource calls scope correctly.
   */
  async getV2UserProfile(): Promise<UserProfile> {
    const me = await this.getV2Me();
    const storedOrgId = sessionStore.getActiveOrgId();

    // If the stored selection is null (Personal Workspace context), preserve it
    let resolvedOrgId: string | null = null;
    if (storedOrgId !== null) {
      const isMember = me.memberships && me.memberships.length > 0 && me.memberships.some(m => m.org_id === storedOrgId);
      resolvedOrgId = isMember ? storedOrgId : (me.active_org_id ?? (me.memberships?.[0]?.org_id ?? null));
    } else {
      // Explicitly personal workspace context
      resolvedOrgId = null;
    }

    sessionStore.applyContext({
      active_org_id: resolvedOrgId,
      active_workspace_id: me.active_workspace_id ?? null,
    });
    return mapV2IdentityToProfile(me.identity, me.memberships, resolvedOrgId, me.active_workspace_id, me.auth_providers);
  }

  /**
   * GET /auth/session — aggregated session. FI-A3.1: identity resolved from the
   * bearer session; returns the identity + org/workspace + feature flags.
   */
  async getV2Session(): Promise<V2SessionResponse> {
    const res = await ptkClient.get<V2SessionResponse>(API_ENDPOINTS.AUTH_V2.SESSION);
    return res.data;
  }

  /**
   * GET /auth/features — enabled features for the bearer session (FI-A3.1).
   */
  async getV2Features(): Promise<V2FeaturesResponse> {
    const res = await ptkClient.get<V2FeaturesResponse>(API_ENDPOINTS.AUTH_V2.FEATURES);
    return res.data;
  }

  // ── Sessions (device management) ───────────────────────────────────────────

  /** GET /sessions?identity_id=&limit=&offset= */
  async listV2Sessions(identityId: string, limit = 100, offset = 0): Promise<V2SessionListResponse> {
    const res = await ptkClient.get<V2SessionListResponse>(API_ENDPOINTS.AUTH_V2.SESSIONS.LIST, {
      params: { identity_id: identityId, limit, offset },
    });
    return res.data;
  }

  /** DELETE /sessions/{session_id} — revoke one session. */
  async revokeV2Session(sessionId: string): Promise<V2SessionListItem> {
    const res = await ptkClient.delete<V2SessionListItem>(API_ENDPOINTS.AUTH_V2.SESSIONS.REVOKE(sessionId));
    return res.data;
  }

  /** DELETE /sessions?identity_id=... — revoke every session of an identity. */
  async revokeAllV2Sessions(identityId: string): Promise<V2RevokeAllResponse> {
    const res = await ptkClient.delete<V2RevokeAllResponse>(API_ENDPOINTS.AUTH_V2.SESSIONS.REVOKE_ALL, {
      params: { identity_id: identityId },
    });
    return res.data;
  }

  // ── Accessible organizations / workspace context ───────────────────────────

  /**
   * GET /api/v2/organizations (ONB-V2-2) — every organization the identity can
   * access through an ACTIVE membership, each with the caller's membership
   * (membership.workspace_id is the caller's granted workspace). Personal users
   * receive an empty collection (200) — no organization is required.
   */
  async listV2Organizations(): Promise<V2OrganizationListResponse> {
    const res = await ptkClient.get<V2OrganizationListResponse>(
      API_ENDPOINTS.AUTH_V2.ORGANIZATIONS,
    );
    return res.data;
  }

  /**
   * POST /auth/context/organization — resolve the active org to org_id
   * (read-only; eligibility 404/409 surfaced by the backend).
   */
  async selectV2Organization(req: V2SelectOrganizationRequest): Promise<V2ResolvedContext> {
    const res = await ptkClient.post<V2ResolvedContext>(API_ENDPOINTS.AUTH_V2.CONTEXT.ORGANIZATION, req);
    return res.data;
  }

  /**
   * POST /auth/context/workspace — resolve the active workspace within an org.
   */
  async selectV2Workspace(req: V2SelectWorkspaceRequest): Promise<V2ResolvedContext> {
    const res = await ptkClient.post<V2ResolvedContext>(API_ENDPOINTS.AUTH_V2.CONTEXT.WORKSPACE, req);
    return res.data;
  }

  // ── Organization creation (ONB-V2-1) ────────────────────────────────────────

  /**
   * POST /api/v2/organizations — create a new organization the authenticated
   * identity owns. Atomically creates the organization, its initial org-owned
   * workspace, and the caller's ACTIVE role_owner membership carrying that
   * workspace grant. The owner is resolved from the authenticated session
   * (bearer token) — never from the request body.
   */
  async createV2Organization(req: V2OrganizationCreateRequest): Promise<V2OrganizationCreateResponse> {
    const res = await ptkClient.post<V2OrganizationCreateResponse>(
      API_ENDPOINTS.AUTH_V2.ORGANIZATIONS,
      req,
    );
    return res.data;
  }

}

export const authServiceV2 = new AuthServiceV2();
export default authServiceV2;
