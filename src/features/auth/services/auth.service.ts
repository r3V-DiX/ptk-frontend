// Path: src/features/auth/services/auth.service.ts

import { authClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { logger } from '@/lib/utils/logger';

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
        logger.error('[auth.service] mapUser: raw.id missing', { raw });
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

    async getGoogleAuthUrl(accountType?: 'PERSONAL' | 'BUSINESS' | string, redirectUri?: string): Promise<GoogleAuthUrlResponse> {
        const res = await authServiceV2.getGoogleAuthUrl(accountType, redirectUri);
        return {
            url: res.url,
            provider: res.provider || 'google',
            state: res.state,
        };
    }

    // ── Microsoft OAuth ───────────────────────────────────────────────────────

    async getMicrosoftAuthUrl(accountType?: 'PERSONAL' | 'BUSINESS' | string, redirectUri?: string): Promise<{ url: string; provider: string; state?: string }> {
        const res = await authServiceV2.getMicrosoftAuthUrl(accountType, redirectUri);
        return {
            url: res.url,
            provider: res.provider || 'microsoft',
            state: res.state,
        };
    }

    // ── Session ───────────────────────────────────────────────────────────────

    /**
     * V2 session-driven profile retrieval.
     * Identity and context are resolved from the V2 bearer token via GET /api/v2/auth/me.
     */
    async getCurrentUser(): Promise<UserProfile> {
        return await authServiceV2.getV2UserProfile();
    }

    async getSessions(): Promise<SessionInfo[]> {
        const identityId = sessionStore.getIdentityId();
        if (!identityId) return [];
        const res = await authServiceV2.listV2Sessions(identityId);
        const items = res?.items ?? [];
        return items.map((s) => ({
            id: s.id,
            device: s.user_agent || 'Unknown Device',
            browser: '',
            os: '',
            summary: s.user_agent || 'Active Session',
            ipAddress: s.ip_address ?? null,
            createdAt: s.created_at || '',
            lastActivity: s.last_activity || s.created_at || '',
            expiresAt: s.expires_at || '',
            rememberMe: s.remember_me,
        }));
    }

    /**
     * V2 logout: revoke session server-side and clear local storage & cookies.
     */
    async logout(): Promise<void> {
        const identityId = sessionStore.getIdentityId();
        const sessionId  = sessionStore.getSessionId();

        if (sessionId) {
            try {
                await authServiceV2.revokeV2Session(sessionId);
            } catch (err) {
                logger.warn('[AuthService] Best-effort session revocation failed', { sessionId, err });
            }
        } else if (identityId) {
            try {
                await authServiceV2.revokeAllV2Sessions(identityId);
            } catch (err) {
                logger.warn('[AuthService] Best-effort identity sessions revocation failed', { identityId, err });
            }
        }

        sessionStore.clear();
        orgStore.clear();
        if (typeof document !== 'undefined') {
            document.cookie = 'ptk_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            document.cookie = 'r_suite_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            document.cookie = 'ptk_v2_auth=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        }
    }

    /**
     * V2 logout-from-all-devices: revoke all sessions of the current identity.
     */
    async logoutFromAllDevices(): Promise<void> {
        const identityId = sessionStore.getIdentityId();
        if (identityId) {
            try {
                await authServiceV2.revokeAllV2Sessions(identityId);
            } catch (err) {
                logger.warn('[AuthService] Best-effort revokeAllV2Sessions failed', { identityId, err });
            }
        }

        sessionStore.clear();
        orgStore.clear();
        if (typeof document !== 'undefined') {
            document.cookie = 'ptk_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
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
        // Optimistically merge updated display details onto current profile
        const current = await this.getCurrentUser();
        return {
            ...current,
            firstName: data.firstName ?? current.firstName,
            lastName: data.lastName ?? current.lastName,
            phone: data.phone !== undefined ? data.phone : current.phone,
            profileImage: data.profileImage !== undefined ? data.profileImage : current.profileImage,
        };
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