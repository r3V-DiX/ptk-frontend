// Path: src/features/auth/services/auth.service.ts

import { authClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';

// ============================================
// TYPES
// ============================================

export type UserRole = 'ADMIN' | 'USER';
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';

export interface UserProfile {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    phone?: string | null;
    role: UserRole;
    status: AccountStatus;
    isEmailVerified: boolean;
    emailVerifiedAt?: string | null;   // FIX: was missing from type
    profileImage?: string | null;
    isGoogleLinked: boolean;
    isMicrosoftLinked: boolean;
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
        role: user.role as UserRole,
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

    async getGoogleAuthUrl(): Promise<GoogleAuthUrlResponse> {
        const res = await authClient.get(API_ENDPOINTS.AUTH.GOOGLE.AUTHORIZE);
        return unwrap<GoogleAuthUrlResponse>(res);
    }

    // ── Microsoft OAuth ───────────────────────────────────────────────────────

    async getMicrosoftAuthUrl(): Promise<{ url: string }> {
        const res = await authClient.get(API_ENDPOINTS.AUTH.MICROSOFT.AUTHORIZE);
        return unwrap<{ url: string }>(res);
    }

    // ── Session ───────────────────────────────────────────────────────────────

    /**
     * Dual-mode (FI-A3.0): V2-first, V1 cookie fallback.
     *  - If a V2 session is established (identity_id in sessionStore), refresh
     *    from GET /auth/me (identity resolved from the bearer session, FI-A3.1)
     *    and sync the resolved context.
     *  - Otherwise fall back to the V1 cookie session (/api/v1/auth/me) for
     *    existing production sessions that predate Auth V2.
     */
    async getCurrentUser(): Promise<UserProfile> {
        const identityId = sessionStore.getIdentityId();
        if (identityId) {
            try {
                return await authServiceV2.getV2UserProfile();
            } catch {
                // V2 refresh failed — fall through to the V1 cookie path rather
                // than break the page.
            }
        }
        const res  = await authClient.get(API_ENDPOINTS.AUTH.ME);
        const raw  = unwrap<{ active_org?: { org_id?: string } | null }>(res);
        // Seed orgStore from /me only if nothing is persisted yet (e.g. first login).
        // If the user already switched to a different org it lives in localStorage
        // and must not be stomped on reload.
        if (!orgStore.getOrgId()) {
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
        if (identityId || sessionId) {
            try {
                if (sessionId) {
                    await authServiceV2.revokeV2Session(sessionId);
                } else if (identityId) {
                    await authServiceV2.revokeAllV2Sessions(identityId);
                }
            } catch {
                // Best-effort server revoke — still clear local state below.
            }
            sessionStore.clear();
            orgStore.clear();
            return;
        }
        await authClient.post(API_ENDPOINTS.AUTH.LOGOUT);
        sessionStore.clear();
        orgStore.clear();
    }

    /**
     * Dual-mode logout-from-all-devices. V2 revokes every session of the
     * identity; V1 fallback for legacy cookie sessions.
     */
    async logoutFromAllDevices(): Promise<void> {
        const identityId = sessionStore.getIdentityId();
        if (identityId) {
            try {
                await authServiceV2.revokeAllV2Sessions(identityId);
            } catch {
                // Best-effort — still clear local state.
            }
            sessionStore.clear();
            orgStore.clear();
            return;
        }
        await authClient.post(API_ENDPOINTS.AUTH.LOGOUT_ALL);
        sessionStore.clear();
        orgStore.clear();
    }

    // ── Profile ───────────────────────────────────────────────────────────────

    async updateProfile(data: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        profileImage?: string;
    }): Promise<UserProfile> {
        const res = await authClient.patch(API_ENDPOINTS.USERS.UPDATE_ME, data);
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