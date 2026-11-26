/**
 * src/features/auth/types/v2.ts
 *
 * Auth V2 API types (FI-A3.0). These mirror the real Auth V2 backend contract
 * at ptk-backend/app/api/v2/auth/schemas.py and the route response models
 * (app/api/v2/auth/{login,registration,me,context,session,features,oauth}.py
 * and app/api/v2/sessions.py). Nothing here is guessed — every shape below maps
 * 1:1 to a Pydantic model in the backend, including snake_case field names.
 *
 * The V2 API returns the standard ApiResponse envelope ({success, data, ...});
 * ptkClient auto-unwraps it, so these types describe the *unwrapped* payload.
 */

// ─── Account / identity ───────────────────────────────────────────────────────

export type AccountType = 'individual' | 'business';

/** Values of backend LoginDecision (app/services/auth/application/login_application_service.py). */
export type LoginDecision = 'otp' | 'oauth' | 'sso' | 'register';

// ─── Registration ─────────────────────────────────────────────────────────────

export interface RegisterBeginResponse {
  verification_id: string;
  expires_in: number;
  masked_email: string;
  next?: string;
  sso_org?: Record<string, unknown> | null;
}

export interface RegisterCompleteRequest {
  /**
   * Dispatch selector (FI-A5.1A): "business" routes register/complete to the
   * business workflow (organization discovery + join decision). Optional —
   * individual callers may omit it (the backend defaults to "individual"), so
   * existing individual registration keeps working unchanged.
   */
  account_type?: AccountType;
  email: string;
  code: string;
  verification_id: string;
  first_name: string;
  last_name: string;
  /** Required on the business path (FI-A5.0); optional for individual callers. */
  org_name?: string | null;
  /** Required on the business path (FI-A5.0); optional for individual callers. */
  workspace_name?: string | null;
}

export interface RegisterCompleteResponse {
  identity_id: string;
  session_id: string;
  /** Bearer credential for the new session (FI-A3.1). */
  access_token: string;
  organization_id?: string | null;
  workspace_id?: string | null;
}

// ─── Login ────────────────────────────────────────────────────────────────────

export interface OtpChallenge {
  verification_id: string;
  expires_in: number;
  masked_email: string;
}

export interface LoginBeginResponse {
  /** Route decision for the email: otp / oauth / sso / register. */
  decision: LoginDecision;
  provider?: string | null;
  sso_org?: Record<string, unknown> | null;
  otp?: OtpChallenge | null;
  message?: string | null;
}

export interface LoginCompleteRequest {
  email: string;
  code: string;
  verification_id: string;
}

export interface LoginCompleteResponse {
  identity_id: string;
  session_id: string;
  /** Bearer credential for the new session (FI-A3.1). */
  access_token: string;
  active_org_id?: string | null;
  active_workspace_id?: string | null;
  /** Join outcome: auto_join / already_member / request_access / invite_required / sso_required / none / create_new_organization. */
  join_decision?: string | null;
}

// ─── OAuth ────────────────────────────────────────────────────────────────────

export interface OAuthUrlResponse {
  url: string;
  provider: string;
  state?: string;
}

export interface OAuthLoginRequest {
  code: string;
  redirect_uri?: string | null;
  state?: string | null;
  user_agent?: string | null;
  ip_address?: string | null;
}

export interface OAuthLoginResponse {
  identity_id: string;
  session_id: string;
  /** Bearer credential for the new session (FI-A3.1). */
  access_token: string;
  credential_id: string;
  active_org_id?: string | null;
  active_workspace_id?: string | null;
  is_new_identity?: boolean;
  is_new_device?: boolean;
}

export interface OAuthLinkRequest {
  provider: string;
  external_subject: string;
  oauth_email: string;
}

export interface OAuthUnlinkRequest {
  provider: string;
}

export interface OAuthLinkResponse {
  credential_id: string;
  identity_id: string;
  provider: string;
}

export interface OAuthUnlinkResponse {
  credential_id: string;
  identity_id: string;
  provider: string;
  status?: string;
}

// ─── Current user (GET /auth/me) ─────────────────────────────────────────────

export interface V2Identity {
  id: string;
  primary_email: string;
  account_type: string;
  status: string;
  role?: string | null;
  display_name?: string | null;
  avatar_url?: string | null;
  locale?: string | null;
  is_google_linked?: boolean;
  is_microsoft_linked?: boolean;
  auth_providers?: string[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface V2Membership {
  id: string;
  identity_id: string;
  org_id: string;
  role_id: string;
  workspace_id?: string | null;
  status: string;
  invited_by?: string | null;
  joined_at?: string | null;
  version: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface V2Organization {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  logo_url?: string | null;
  website?: string | null;
  industry?: string | null;
  my_role?: string | null;
  owner_id: string;
  is_active: boolean;
  is_archived: boolean;
  plan_id?: string | null;
  plan?: string | null;
  version: number;
}

export interface V2Workspace {
  id: string;
  owner_kind: string;
  name: string;
  slug: string;
  org_id?: string | null;
  identity_id?: string | null;
  status: string;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface V2MeResponse {
  identity: V2Identity;
  memberships: V2Membership[];
  active_org_id?: string | null;
  active_workspace_id?: string | null;
  organization?: V2Organization | null;
  workspace?: V2Workspace | null;
  /** Placeholder — the backend returns [] until a feature-resolution story lands. */
  features: string[];
  auth_providers?: string[];
}

// ─── Session / features ───────────────────────────────────────────────────────

export interface V2FeatureItem {
  key: string;
  enabled: boolean;
}

export interface V2SessionResponse {
  identity: V2Identity;
  organization?: V2Organization | null;
  workspace?: V2Workspace | null;
  features: V2FeatureItem[];
  source: string;
  authenticated: boolean;
}

export interface V2FeaturesResponse {
  features: V2FeatureItem[];
}

export interface V2SessionListItem {
  id: string;
  identity_id?: string | null;
  device_id?: string | null;
  user_id?: string | null;
  remember_me: boolean;
  user_agent?: string | null;
  ip_address?: string | null;
  created_at?: string | null;
  last_activity?: string | null;
  expires_at?: string | null;
  token_rotated_at?: string | null;
}

export interface V2SessionListResponse {
  items: V2SessionListItem[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface V2RevokeAllResponse {
  revoked_count: number;
}

// ─── Context selection (POST /auth/context/*) ────────────────────────────────

export interface V2SelectOrganizationRequest {
  identity_id: string;
  org_id: string;
  remembered_workspace_id?: string | null;
}

export interface V2SelectWorkspaceRequest {
  identity_id: string;
  org_id: string;
  workspace_id: string;
}

export interface V2ResolvedContext {
  active_org_id?: string | null;
  active_workspace_id?: string | null;
  organization?: V2Organization | null;
  workspace?: V2Workspace | null;
  source: string;
}

// ─── Accessible organizations (GET /api/v2/organizations, ONB-V2-2) ─────────

export interface V2OrganizationListItem {
  /** The accessible organization — the existing V2 org contract, verbatim. */
  organization: V2Organization;
  /** The caller's ACTIVE membership in that org. Its ``workspace_id`` is the
   *  caller's granted workspace — the only workspace selectable there. */
  membership: V2Membership;
}

export interface V2OrganizationListResponse {
  items: V2OrganizationListItem[];
  total: number;
}

// ─── Organization creation (POST /api/v2/organizations, ONB-V2-1) ────────────

export interface V2OrganizationCreateRequest {
  /** Organization name; the backend derives the default org-owned workspace name. */
  name: string;
  description?: string | null;
  logo_url?: string | null;
  website?: string | null;
  industry?: string | null;
  plan?: string | null;
  data_residency?: string | null;
}

export interface V2OrganizationCreateResponse {
  organization_id: string;
  workspace_id: string;
  membership_id: string;
  organization: V2Organization;
  workspace: V2Workspace;
  membership: V2Membership;
}

// ─── Auth V2 machine error codes (app/api/v2/auth/deps.py _ERROR_MAP) ────────

export const V2_ERROR_CODES = {
  ACCOUNT_LOCKED:              'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED:           'ACCOUNT_SUSPENDED',
  ACCOUNT_DISABLED:            'ACCOUNT_DISABLED',
  LOGIN_BLOCKED:               'LOGIN_BLOCKED',
  SESSION_REVOKED:             'SESSION_REVOKED',
  SESSION_EXPIRED:             'SESSION_EXPIRED',
  SESSION_INVALID:             'SESSION_INVALID',
  VERIFICATION_NOT_FOUND:      'VERIFICATION_NOT_FOUND',
  VERIFICATION_EXPIRED:        'VERIFICATION_EXPIRED',
  VERIFICATION_INVALID:        'VERIFICATION_INVALID',
  VERIFICATION_ALREADY_USED:   'VERIFICATION_ALREADY_USED',
  VERIFICATION_ATTEMPTS_EXHAUSTED: 'VERIFICATION_ATTEMPTS_EXHAUSTED',
  INVALID_EMAIL:               'INVALID_EMAIL',
  PUBLIC_EMAIL_REJECTED:       'PUBLIC_EMAIL_REJECTED',
  DISPOSABLE_EMAIL_REJECTED:   'DISPOSABLE_EMAIL_REJECTED',
  ACCOUNT_ALREADY_EXISTS:      'ACCOUNT_ALREADY_EXISTS',
  INVALID_ACCOUNT_TYPE:        'INVALID_ACCOUNT_TYPE',
  INVALID_OAUTH_PROVIDER:      'INVALID_OAUTH_PROVIDER',
  SUBJECT_ALREADY_LINKED:      'SUBJECT_ALREADY_LINKED',
  FEATURE_NOT_ENABLED:         'FEATURE_NOT_ENABLED',
  JOIN_DECISION_ERROR:         'JOIN_DECISION_ERROR',
  ORGANIZATION_UNAVAILABLE:    'ORGANIZATION_UNAVAILABLE',
  WORKSPACE_UNAVAILABLE:       'WORKSPACE_UNAVAILABLE',
  ORGANIZATION_NOT_IN_MEMBERSHIPS: 'ORGANIZATION_NOT_IN_MEMBERSHIPS',
  WORKSPACE_NOT_IN_MEMBERSHIPS:    'WORKSPACE_NOT_IN_MEMBERSHIPS',
  SESSION_NOT_FOUND:           'SESSION_NOT_FOUND',
  IDENTITY_NOT_FOUND:          'IDENTITY_NOT_FOUND',
} as const;

export type V2ErrorCode = typeof V2_ERROR_CODES[keyof typeof V2_ERROR_CODES];
