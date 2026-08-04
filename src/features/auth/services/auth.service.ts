// Path: src/features/auth/services/auth.service.ts

import { authClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/config/api.config';
import { orgStore } from '@/lib/store/orgStore';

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
function unwrap<T>(res: any): T {
    const outer = res?.data;
    const inner = outer?.data;

    if (inner === undefined || inner === null) {
        return outer as T;
    }

    // If inner is itself an envelope, unwrap one more level
    if (typeof inner === 'object' && 'data' in inner && 'success' in inner) {
        return inner.data as T;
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
function mapUser(raw: any): UserProfile {
    if (!raw || typeof raw !== 'object') {
        throw new Error(`mapUser received invalid data: ${JSON.stringify(raw)}`);
    }
    if (!raw.id) {
        console.error('[auth.service] mapUser: raw.id missing. Raw:', raw);
        throw new Error('User data is malformed — missing id field');
    }
    return {
        id: raw.id,
        email: raw.email,
        firstName: raw.firstName,
        lastName: raw.lastName,
        phone: raw.phone ?? null,
        role: raw.role,
        status: raw.status,
        isEmailVerified: raw.isEmailVerified,
        emailVerifiedAt: raw.emailVerifiedAt ?? null,
        profileImage: raw.profileImage ?? null,
        // FIX: backend now sends isGoogleLinked directly via formatUserResponse.
        // Fall back to !!raw.googleId for any endpoint that still sends the raw field.
        isGoogleLinked:    raw.isGoogleLinked    !== undefined ? Boolean(raw.isGoogleLinked)    : Boolean(raw.googleId),
        isMicrosoftLinked: raw.isMicrosoftLinked !== undefined ? Boolean(raw.isMicrosoftLinked) : Boolean(raw.microsoftId),
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
    };
}

// ============================================
// AUTH SERVICE
// ============================================

class AuthService {

    // ── OTP Login ─────────────────────────────────────────────────────────────

    async requestOTP(email: string): Promise<OTPResponse> {
        const res = await authClient.post(API_ENDPOINTS.AUTH.OTP.REQUEST, { email });
        return unwrap<OTPResponse>(res);
    }

    async verifyOTP(
        email: string,
        code: string,
        rememberMe: boolean = false,
    ): Promise<UserProfile> {
        const res = await authClient.post(API_ENDPOINTS.AUTH.OTP.VERIFY, {
            email,
            code,
            rememberMe,
        });
        // Backend wraps the user inside data: { user, workspaces, active_workspace_id }
        // — extract the user before mapping.
        const data = unwrap<any>(res);
        return mapUser(data?.user ?? data);
    }

    // ── OTP Register ──────────────────────────────────────────────────────────

    async requestRegisterOTP(email: string): Promise<OTPResponse> {
        const res = await authClient.post(API_ENDPOINTS.AUTH.REGISTER.OTP_REQUEST, { email });
        return unwrap<OTPResponse>(res);
    }

    async verifyRegisterOTP(
        email: string,
        code: string,
        firstName: string,
        lastName: string,
        phone?: string,
    ): Promise<UserProfile> {
        const res = await authClient.post(API_ENDPOINTS.AUTH.REGISTER.OTP_VERIFY, {
            email,
            code,
            firstName,
            lastName,
            ...(phone ? { phone } : {}),
        });
        // Backend wraps the user inside data: { user, workspace }
        // — extract the user before mapping.
        const data = unwrap<any>(res);
        return mapUser(data?.user ?? data);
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

    async getCurrentUser(): Promise<UserProfile> {
        const res  = await authClient.get(API_ENDPOINTS.AUTH.ME);
        const raw  = unwrap<any>(res);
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

    async logout(): Promise<void> {
        await authClient.post(API_ENDPOINTS.AUTH.LOGOUT);
        orgStore.clear();
    }

    async logoutFromAllDevices(): Promise<void> {
        await authClient.post(API_ENDPOINTS.AUTH.LOGOUT_ALL);
        orgStore.clear();
    }

    // ── Profile ───────────────────────────────────────────────────────────────

    async getProfile(): Promise<UserProfile> {
        const res = await authClient.get(API_ENDPOINTS.USERS.ME);
        return mapUser(unwrap<any>(res));
    }

    async updateProfile(data: {
        firstName?: string;
        lastName?: string;
        phone?: string;
        profileImage?: string;
    }): Promise<UserProfile> {
        const res = await authClient.patch(API_ENDPOINTS.USERS.UPDATE_ME, data);
        return mapUser(unwrap<any>(res));
    }
}

export const authService = new AuthService();
export default authService;

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getFullName(user: UserProfile | null): string {
    if (!user) return '';
    const parts = [user.firstName, user.lastName].filter(Boolean);
    return parts.join(' ') || user.email;
}

export function isAdmin(user: UserProfile | null): boolean {
    return user?.role === 'ADMIN';
}