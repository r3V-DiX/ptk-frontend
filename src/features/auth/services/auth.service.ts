// Path: src/features/auth/services/auth.service.ts

import { authClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';

import type { V2Membership } from '@/features/auth/types/v2';

// ============================================
// TYPES
// ============================================

export type UserRole = 'ADMIN' | 'USER';
export type OrgRole = 'owner' | 'admin' | 'analyst' | 'member' | 'viewer' | null;
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';

export interface UserProfile {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    role: UserRole;
    isPlatformAdmin: boolean;
    orgRole: OrgRole;
    status: AccountStatus;
    isEmailVerified: boolean;
    emailVerifiedAt?: string | null;   // FIX: was missing from type
    profileImage?: string | null;
    isGoogleLinked: boolean;
    isMicrosoftLinked: boolean;
    accountType?: string;
    activeOrgId?: string | null;
    activeWorkspaceId?: string | null;
    memberships?: V2Membership[];
    createdAt?: string;
    updatedAt?: string;
}

export interface OTPResponse {
    message: string;
    expiresIn: number;
    /** V2 only — the verification_id issued by begin; complete endpoints require it. */
    verificationId?: string;
}

export interface GoogleAuthUrlResponse {
    url: string;
    provider: string;
    state?: string;
}

export interface SessionInfo {
    id: string;
    device: string;
    browser: string;
    os: string;
    summary: string;
    ipAddress: string | null;
    createdAt: string;
    lastActivity: string;
    expiresAt: string;
    rememberMe: boolean;
}

// ============================================
// HELPERS
// ============================================

/**
 * Unwrap shared-services standard response envelope.
 *
 * ResponseInterceptor wraps every return value into:
 *   { success, statusCode, message, data: <value>, timestamp }
 *
 * Axios adds its own layer, so full shape is:
 *   res.data = { success, data: <value>, ... }
 *
 * This function handles both the correct shape (controllers return directly)
 * and the legacy double-wrapped shape (controllers return { data: value }).
 */
function unwrap<T>(res: unknown): T {
    const outer = (res as { data?: unknown } | null)?.data;
    const inner = (outer as { data?: unknown } | null)?.data;

    if (inner === undefined || inner === null) {
        return outer as T;
    }

    // If inner is itself an envelope, unwrap one more level
    if (typeof inner === 'object' && inner !== null && 'data' in inner && 'success' in inner) {
        return (inner as { data: T }).data;
    }

    return inner as T;
}

/**
 * Map raw backend user to UserProfile.
 *
 * FIX: reads isGoogleLinked directly from the response instead of
 * deriving it from googleId (which is stripped by formatUserResponse
 * on the backend before the response is sent).
 */
/**
 * Raw user payload as returned by the backend. Loosely typed — the API
 * contract is not strictly typed, so mapUser treats every field as unknown
 * and narrows it into UserProfile. Runtime behavior is unchanged.
 */
interface RawUser {
    id?: unknown;
    email?: unknown;
    firstName?: unknown;
    lastName?: unknown;
    phone?: unknown;
    role?: unknown;
    status?: unknown;
    isEmailVerified?: unknown;
    emailVerifiedAt?: unknown;
    profileImage?: unknown;
    isGoogleLinked?: unknown;
    googleId?: unknown;
    isMicrosoftLinked?: unknown;
    microsoftId?: unknown;
    createdAt?: unknown;
    updatedAt?: unknown;
}

function mapUser(raw: unknown): UserProfile {
    if (!raw || typeof raw !== 'object') {
        throw new Error(`mapUser received invalid data: ${JSON.stringify(raw)}`);
    }
    const user = raw as RawUser;
    if (!user.id) {
        console.error('[auth.service] mapUser: raw.id missing. Raw:', raw);
        throw new Error('User data is malformed — missing id field');
    }
    return {
        id: user.id as string,
        email: user.email as string,
        firstName: user.firstName as string,
        lastName: user.lastName as string,
        phone: (user.phone ?? null) as string | null,
        role: (user.role ?? 'USER') as UserRole,
        isPlatformAdmin: user.role === 'ADMIN',
        orgRole: null,
        status: user.status as AccountStatus,
        isEmailVerified: user.isEmailVerified as boolean,
        emailVerifiedAt: user.emailVerifiedAt as string | null,
        profileImage: user.profileImage as string | null,
        // FIX: backend now sends isGoogleLinked directly via formatUserResponse.
        // Fall back to !!raw.googleId for any endpoint that still sends the raw field.
        isGoogleLinked:    user.isGoogleLinked    !== undefined ? Boolean(user.isGoogleLinked)    : Boolean(user.googleId),
        isMicrosoftLinked: user.isMicrosoftLinked !== undefined ? Boolean(user.isMicrosoftLinked) : Boolean(user.microsoftId),
        createdAt: user.createdAt as string | undefined,
        updatedAt: user.updatedAt as string | undefined,
    };
}

// ============================================
// AUTH SERVICE
// ============================================

class AuthService {

    // ── OTP Register ──────────────────────────────────────────────────────────

    /**
     * V2-first (FI-A3.0): register/begin issues the OTP *and* the
     * verification_id that register/complete requires. The challenge is stored
     * in sessionStore (kind: 'register') so verifyRegisterOTP can chain.
     * The legacy V1 envelope fields (message/expiresIn) are preserved so
     * callers like RegisterContent keep working unchanged.
     */
    async requestRegisterOTP(email: string): Promise<OTPResponse> {
        const begin = await authServiceV2.registerBegin('individual', email);
        return {
            message: 'Registration started',
            expiresIn: begin.expires_in,
            verificationId: begin.verification_id,
        };
    }

    // ── Google OAuth ──────────────────────────────────────────────────────────

    async getGoogleAuthUrl(accountType?: 'PERSONAL' | 'BUSINESS' | string): Promise<GoogleAuthUrlResponse> {
        const res = await authServiceV2.getGoogleAuthUrl(accountType);
        return {
            url: res.url,
            provider: res.provider || 'google',
            state: res.state,
        };
    }

    // ── Microsoft OAuth ───────────────────────────────────────────────────────

    async getMicrosoftAuthUrl(accountType?: 'PERSONAL' | 'BUSINESS' | string): Promise<{ url: string; provider: string; state?: string }> {
        const res = await authServiceV2.getMicrosoftAuthUrl(accountType);
        return {
            url: res.url,
            provider: res.provider || 'microsoft',
            state: res.state,
        };
    }

    // ── Session ───────────────────────────────────────────────────────────────

    /**
     * Dual-mode (FI-A3.0 + V2-AUTH-IMPLEMENT-2): V2-first, V1 cookie upgrade.
     *  - If a V2 session is established (identity_id AND bearer_token in sessionStore),
     *    refresh from GET /auth/me (identity resolved from the bearer session, FI-A3.1)
     *    and sync the resolved context.
     *  - Otherwise, probe V1 cookie session (/api/v1/auth/me) and automatically
     *    upgrade it to a full V2 bearer session via POST /api/v1/auth/session/upgrade.
     */
    async getCurrentUser(): Promise<UserProfile> {
        const identityId = sessionStore.getIdentityId();
        const bearerToken = sessionStore.getBearerToken();
        if (identityId && bearerToken) {
            try {
                return await authServiceV2.getV2UserProfile();
            } catch (err: unknown) {
                const e = err as {
                    response?: { status?: number; data?: { error?: { code?: string } } };
                    error?: { code?: string; status_code?: number };
                    meta?: { request_id?: string };
                };
                const status = e?.response?.status ?? e?.error?.status_code ?? 0;
                const code = e?.response?.data?.error?.code ?? e?.error?.code ?? '';

                // If this is a network/connection error (status 0), do not attempt V1 fallback
                if (status === 0 || code === 'NETWORK_ERROR') {
                    console.warn('[auth] Network error during V2 user profile refresh', {
                        stage: 'refresh_user',
                        error_code: code || 'NETWORK_ERROR',
                        request_id: e?.meta?.request_id ?? null,
                    });
                    throw err;
                }

                // If V2 returned 401 (session revoked/expired), check if legacy V1 cookie exists
                if (status === 401) {
                    console.info('[auth] V2 bearer session invalid or expired, probing V1 cookie', {
                        stage: 'refresh_user',
                        error_code: code || 'V2_EXPIRED',
                        request_id: e?.meta?.request_id ?? null,
                    });
                } else {
                    console.warn('[auth] V2 user profile refresh returned error, probing V1 cookie', {
                        stage: 'refresh_user',
                        error_code: code || 'V2_ME_FAILED',
                        http_status: status,
                        request_id: e?.meta?.request_id ?? null,
                    });
                }
                // Fall through to V1 cookie / upgrade path below
            }
        }

        // 1. Probe V1 cookie session
        let raw: { active_org?: { org_id?: string } | null; id?: string; email?: string } | null = null;
        try {
            const res = await authClient.get(API_ENDPOINTS.AUTH.ME);
            raw = unwrap<{ active_org?: { org_id?: string } | null; id?: string; email?: string }>(res);
            console.info('[auth] Valid V1 cookie session detected', {
                stage: 'v1_session_detected',
                identity_id: raw?.id ?? null,
            });
        } catch (err: unknown) {
            const e = err as {
                response?: { status?: number; data?: { error?: { code?: string } } };
                error?: { code?: string; status_code?: number };
                meta?: { request_id?: string };
            };
            const status = e?.response?.status ?? e?.error?.status_code ?? 0;
            if (status === 401) {
                // Expected when user is not authenticated or has no legacy cookie
                console.info('[auth] No legacy V1 cookie session found', {
                    stage: 'v1_session_probe',
                });
            } else {
                console.warn('[auth] V1 cookie session probe error', {
                    stage: 'v1_session_probe',
                    error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'V1_AUTH_FAILED',
                    http_status: status,
                    request_id: e?.meta?.request_id ?? null,
                });
            }
            throw err;
        }

        // 2. Upgrade V1 cookie session to V2 bearer session
        console.info('[auth] Initiating V1 to V2 session upgrade', {
            stage: 'v1_session_upgrade_start',
            identity_id: raw?.id ?? null,
        });

        try {
            const upgradeRes = await authClient.post('/api/v1/auth/session/upgrade');
            const upgradeData = unwrap<{
                identity_id: string;
                session_id: string;
                access_token: string;
                active_org_id?: string | null;
                active_workspace_id?: string | null;
            }>(upgradeRes);

            if (!upgradeData?.access_token || !upgradeData?.identity_id) {
                console.error('[auth] V1 to V2 upgrade returned invalid payload', {
                    stage: 'v1_session_upgrade_failed',
                    error_code: 'V1_TO_V2_UPGRADE_FAILED',
                });
                throw new Error('V1_TO_V2_UPGRADE_FAILED');
            }

            try {
                sessionStore.applySession({
                    identity_id: upgradeData.identity_id,
                    session_id: upgradeData.session_id,
                    bearer_token: upgradeData.access_token,
                    active_org_id: upgradeData.active_org_id ?? null,
                    active_workspace_id: upgradeData.active_workspace_id ?? null,
                    remember_me: false,
                });
                console.info('[auth] V2 session applied from upgrade', {
                    stage: 'v2_session_applied',
                    identity_id: upgradeData.identity_id,
                });
            } catch {
                console.error('[auth] Failed to apply V2 session store state', {
                    stage: 'v1_session_upgrade_failed',
                    error_code: 'V2_SESSION_APPLY_FAILED',
                    identity_id: upgradeData.identity_id,
                });
                throw new Error('V2_SESSION_APPLY_FAILED');
            }

            // 3. Load V2 profile with the new bearer session
            try {
                const v2Profile = await authServiceV2.getV2UserProfile();
                console.info('[auth] V2 session ready and profile resolved', {
                    stage: 'v2_session_ready',
                    identity_id: upgradeData.identity_id,
                });
                return v2Profile;
            } catch (err: unknown) {
                const e = err as {
                    response?: { status?: number; data?: { error?: { code?: string } } };
                    error?: { code?: string; status_code?: number };
                    meta?: { request_id?: string };
                };
                console.warn('[auth] V2 user profile fetch failed after upgrade, using mapped V1 data', {
                    stage: 'v2_session_ready',
                    error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'V2_ME_FAILED',
                    http_status: e?.response?.status ?? e?.error?.status_code ?? null,
                    request_id: e?.meta?.request_id ?? null,
                    identity_id: upgradeData.identity_id,
                });
            }
        } catch (upgradeErr: unknown) {
            const e = upgradeErr as {
                response?: { status?: number; data?: { error?: { code?: string } } };
                error?: { code?: string; status_code?: number };
                meta?: { request_id?: string };
            };
            console.error('[auth] V1 to V2 session upgrade failed', {
                stage: 'v1_session_upgrade_failed',
                error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'V1_TO_V2_UPGRADE_FAILED',
                http_status: e?.response?.status ?? e?.error?.status_code ?? null,
                request_id: e?.meta?.request_id ?? null,
            });
            throw upgradeErr;
        }

        if (!orgStore.getOrgId() && sessionStore.getActiveOrgId() !== null) {
            const orgId = raw?.active_org?.org_id ?? null;
            if (orgId) orgStore.setOrgId(orgId);
        }
        return mapUser(raw);
    }

    async getSessions(): Promise<SessionInfo[]> {
        const res = await authClient.get(API_ENDPOINTS.AUTH.SESSIONS);
        return unwrap<SessionInfo[]>(res) ?? [];
    }

    /**
     * Dual-mode logout (FI-A3.0). With a V2 session, revoke it server-side via
     * the sessions resource (best-effort — local state is always cleared even
     * if the revoke call fails). Without one, fall back to the V1 cookie
     * logout for legacy sessions.
     */
    async logout(): Promise<void> {
        const identityId = sessionStore.getIdentityId();
        const sessionId  = sessionStore.getSessionId();

        // 1. Best-effort V2 session revocation while bearer token is still in sessionStore
        if (sessionId || identityId) {
            try {
                if (sessionId) {
                    await authServiceV2.revokeV2Session(sessionId);
                } else if (identityId) {
                    await authServiceV2.revokeAllV2Sessions(identityId);
                }
            } catch {
                // Best-effort
            }
        }

        // 2. Best-effort V1 cookie clear
        try {
            await authClient.post(API_ENDPOINTS.AUTH.LOGOUT);
        } catch {
            // Best-effort V1 cookie clear
        }

        // 3. Clear local state and client presence cookies
        sessionStore.clear();
        orgStore.clear();
        if (typeof document !== 'undefined') {
            document.cookie = 'r_suite_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            document.cookie = 'ptk_v2_auth=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        }
    }

    /**
     * Dual-mode logout-from-all-devices. V2 revokes every session of the
     * identity; V1 fallback for legacy cookie sessions.
     */
    async logoutFromAllDevices(): Promise<void> {
        const identityId = sessionStore.getIdentityId();

        // 1. Best-effort V2 session revocation while bearer token is still in sessionStore
        if (identityId) {
            try {
                await authServiceV2.revokeAllV2Sessions(identityId);
            } catch {
                // Best-effort
            }
        }

        // 2. Best-effort V1 cookie clear
        try {
            await authClient.post(API_ENDPOINTS.AUTH.LOGOUT_ALL);
        } catch {
            // Best-effort V1 cookie clear
        }

        // 3. Clear local state and client presence cookies
        sessionStore.clear();
        orgStore.clear();
        if (typeof document !== 'undefined') {
            document.cookie = 'r_suite_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            document.cookie = 'ptk_v2_auth=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        }
    }

    // ── Profile ───────────────────────────────────────────────────────────────

    async updateProfile(data: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        profileImage?: string;
    }): Promise<UserProfile> {
        const res = await authClient.patch(API_ENDPOINTS.AUTH.ME, data);
        return mapUser(unwrap<unknown>(res));
    }
}

export const authService = new AuthService();
export default authService;

// V2 service — full Auth V2 surface (FI-A3.0). Imported by use-auth and the
// React Query auth hooks; kept out of the AuthService class so the legacy
// V1 methods and their callers stay untouched.
export { authServiceV2 } from '@/features/auth/services/auth.service.v2';

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getFullName(user: UserProfile | null): string {
    if (!user) return '';
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.join(' ') || user.email;
}