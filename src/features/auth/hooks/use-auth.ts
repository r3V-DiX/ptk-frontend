// Path: src/features/auth/hooks/use-auth.ts
// Core auth hook — OTP login + register flow (Auth V2, FI-A3.0) with the
// legacy V1 cookie path retained for existing production sessions.

import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { authService, OrgRole, UserProfile } from '../services/auth.service';
import { authServiceV2 } from '../services/auth.service.v2';
import { SESSION_CLEARED_EVENT } from '@/lib/api/client';
import ptkClient from '@/lib/api/client';
import { POLICY_FLAG } from '@/lib/auth/policyRedirect';
import { isSessionFreeRoute } from '@/lib/auth/sessionFreeRoutes';
import { sessionStore } from '@/lib/store/sessionStore';
import { createIdempotencyKey } from '../utils/idempotency';
import { authError, getErrorCode, getErrorMessage, getErrorStatus } from '../utils/auth-errors';

const WELCOME_FLAG = 'ptk_show_welcome';

// ============================================
// TYPES
// ============================================

export interface UseAuthReturn {
    // State
    user: UserProfile | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    isPlatformAdmin: boolean;
    orgRole: OrgRole;

    // Features
    features: string[];
    hasFeature: (feature: string) => boolean;

    // OTP Login
    requestLoginOTP: (email: string) => Promise<void>;
    verifyLoginOTP: (email: string, code: string, rememberMe?: boolean) => Promise<void>;

    // OTP Register
    requestRegisterOTP: (email: string) => Promise<void>;
    verifyRegisterOTP: (
        email: string,
        code: string,
        firstName: string,
        lastName: string,
        phone?: string,
        redirectOverride?: string,
    ) => Promise<void>;

    // OTP shared state
    otpLoading: boolean;
    otpSent: boolean;
    otpExpiresIn: number | null;
    resetOTP: () => void;

    // Session
    refreshUser: () => Promise<void>;
    logout: (redirectTo?: string, options?: { redirect?: boolean }) => Promise<void>;
    logoutFromAllDevices: (options?: { redirect?: boolean }) => Promise<void>;
    /** Clears local session state and navigates. Call this from `onAfterClose`
     * after `logout(…, { redirect: false })` / `logoutFromAllDevices({ redirect: false })`. */
    completeLogout: (redirectTo?: string) => void;

    // Auth V2 session (FI-A3.0)
    identityId: string | null;
    sessionId: string | null;
    activeOrgId: string | null;
    activeWorkspaceId: string | null;
    hasV2Session: boolean;
    sessionToken: string | null;
    switchOrganization: (orgId: string, rememberedWorkspaceId?: string | null) => Promise<void>;
    switchWorkspace: (orgId: string, workspaceId: string) => Promise<void>;

    // Errors
    error: string | null;
    clearError: () => void;
}

// ============================================
// HOOK
// ============================================

export function useAuth(): UseAuthReturn {
    const router = useRouter();
    const pathname = usePathname();

    const [user, setUser]               = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading]     = useState(true);
    const [features, setFeatures]       = useState<string[]>([]);
    const [otpLoading, setOtpLoading]   = useState(false);
    const [otpSent, setOtpSent]         = useState(false);
    const [otpExpiresIn, setOtpExpiresIn] = useState<number | null>(null);
    const [error, setError]             = useState<string | null>(null);

    // V2 session ids mirrored from sessionStore into React state so consumers
    // can read identityId/sessionId/active context reactively. Seeded from the
    // store on mount (page reload) and synced after each session mutation.
    const [sessionIds, setSessionIds] = useState(() => ({
        identityId: sessionStore.getIdentityId(),
        sessionId: sessionStore.getSessionId(),
        bearerToken: sessionStore.getBearerToken(),
        activeOrgId: sessionStore.getActiveOrgId(),
        activeWorkspaceId: sessionStore.getActiveWorkspaceId(),
    }));

    // Monotonic counter — each refreshUser() call gets a unique id.
    // Only the response from the LATEST call updates state; stale
    // responses (e.g. the initial mount 401 that races with the
    // post-OAuth cookie call) are silently dropped.
    const refreshSeq = useRef(0);

    // Always-current pathname for refreshUser's session-free-route check
    // (chunk 6) without making pathname a dependency of refreshUser itself —
    // AuthProvider wraps the whole app and never remounts on navigation, so
    // refreshUser must keep its original "run once on mount" identity
    // (deps: [fetchFeatures, syncSession]); re-deriving it per pathname would
    // re-fire the mount effect on every client-side route change instead of
    // once per page load.
    const pathnameRef = useRef(pathname);
    pathnameRef.current = pathname;

    const syncSession = useCallback(() => {
        setSessionIds({
            identityId: sessionStore.getIdentityId(),
            sessionId: sessionStore.getSessionId(),
            bearerToken: sessionStore.getBearerToken(),
            activeOrgId: sessionStore.getActiveOrgId(),
            activeWorkspaceId: sessionStore.getActiveWorkspaceId(),
        });
    }, []);

    // ── Fetch current user on mount ──────────────────────────────────────────

    /**
     * Features (Auth V2): resolve via Auth V2 GET /auth/features
     * when a V2 session exists. Fail closed if not authenticated.
     */
    const fetchFeatures = useCallback(async () => {
        try {
            if (sessionStore.getIdentityId()) {
                const res = await authServiceV2.getV2Features();
                setFeatures(res.features.filter(f => f.enabled).map(f => f.key));
                return;
            }
            setFeatures([]);
        } catch {
            setFeatures([]);
        }
    }, []);

    const refreshUser = useCallback(async () => {
        const seq = ++refreshSeq.current;
        // When there is no V2 session and the current route is session-free,
        // skip the fetch call entirely.
        // A V2 session (identityId + sessionId, backed by HttpOnly cookie) refreshes the profile.
        const hasSession = sessionStore.hasSession();
        if (!hasSession && isSessionFreeRoute(pathnameRef.current)) {
            setUser(null);
            setFeatures([]);
            setError(null);
            setIsLoading(false);
            return;
        }
        try {
            setIsLoading(true);
            const userData = await authService.getCurrentUser();
            if (seq !== refreshSeq.current) return; // stale — a newer call is in flight
            setUser(userData);
            syncSession();
            setError(null);
            await fetchFeatures(); // await so features are set before isLoading clears
        } catch (err) {
            if (seq !== refreshSeq.current) return; // stale
            setUser(null);
            setFeatures([]);
            const status = getErrorStatus(err);
            if (status === 401) {
                sessionStore.clear();
                syncSession();
            }
            if (status !== 401 && status !== 0) {
                setError(getErrorMessage(err, 'Failed to fetch user'));
            }
        } finally {
            if (seq === refreshSeq.current) setIsLoading(false);
        }
    }, [fetchFeatures, syncSession]);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    // ── Handle clearSession event from API client ─────────────────────────────
    // Don't redirect if we're already on a public route (landing page, tools)

    useEffect(() => {
        const handleSessionCleared = () => {
            setUser(null);
            setOtpSent(false);
            setOtpExpiresIn(null);
            sessionStore.clear();
            syncSession();
            // SessionExpiredModal (in DashboardLayout via GlobalModals) listens for
            // 'session-expired' and navigates with window.location.href — a hard nav
            // that resets all React state. Never use router.push here: soft nav keeps
            // user in memory, so login page sees isAuthenticated=true and redirects
            // back to dashboard, creating an infinite loop.
        };

        window.addEventListener(SESSION_CLEARED_EVENT, handleSessionCleared);
        return () => {
            window.removeEventListener(SESSION_CLEARED_EVENT, handleSessionCleared);
        };
    }, [syncSession]);

    // ── Cross-tab Session Sync ────────────────────────────────────────────────
    useEffect(() => {
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'ptk_v2_session') {
                syncSession();
                refreshUser();
            }
        };
        window.addEventListener('storage', handleStorageChange);
        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [syncSession, refreshUser]);

    // ── Role-based redirect ───────────────────────────────────────────────────

    const redirectAfterLogin = useCallback((role: UserProfile['role']) => {
        if (typeof window !== 'undefined' && !localStorage.getItem(POLICY_FLAG)) {
            localStorage.setItem(POLICY_FLAG, '1');
        }
        if (role !== 'ADMIN' && typeof window !== 'undefined' && sessionStorage.getItem(WELCOME_FLAG)) {
            router.push('/onboarding');
            return;
        }
        const dest = role === 'ADMIN' ? '/admin/dashboard' : '/dashboard';
        router.push(dest);
    }, [router]);

    // ── OTP Login ─────────────────────────────────────────────────────────────

    /**
     * V2 login/begin — the backend routes the email and the hook translates the
     * decision into the UX the login page already expects:
     *   otp      → show the OTP form (expiry from the challenge)
     *   register → throw ACCOUNT_NOT_FOUND
     *   oauth    → throw GOOGLE_ACCOUNT_USE_OAUTH (google) / OAUTH_REQUIRED
     *   sso      → throw SSO_REQUIRED
     */
    const requestLoginOTP = useCallback(async (email: string) => {
        try {
            setOtpLoading(true);
            setError(null);
            const res = await authServiceV2.loginBegin(email);
            if (res.decision === 'otp' && res.otp) {
                setOtpSent(true);
                setOtpExpiresIn(res.otp.expires_in ?? null);
                return;
            }
            if (res.decision === 'register') {
                throw authError('ACCOUNT_NOT_FOUND', 'No account found for this email. Please create one.');
            }
            if (res.decision === 'oauth') {
                if (res.provider === 'google') {
                    throw authError('GOOGLE_ACCOUNT_USE_OAUTH', 'This email uses Google sign-in.');
                }
                throw authError('OAUTH_REQUIRED', 'This email uses single sign-on. Use the sign-in button instead.');
            }
            if (res.decision === 'sso') {
                throw authError('SSO_REQUIRED', 'This email uses SSO. Contact your administrator.');
            }
            throw authError('LOGIN_UNKNOWN_DECISION', res.message ?? 'Unable to sign in with this email.');
        } catch (err) {
            const code = getErrorCode(err);
            const msg  = getErrorMessage(err, 'Failed to send OTP');
            if (code !== 'GOOGLE_ACCOUNT_USE_OAUTH') {
                setError(msg);
            }
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, []);

    /**
     * V2 login/complete — verify the OTP (verification_id chained from begin via
     * sessionStore), apply the new session, then refresh the profile.
     */
    const verifyLoginOTP = useCallback(async (
        email: string,
        code: string,
        rememberMe: boolean = false,
    ) => {
        try {
            setOtpLoading(true);
            setError(null);
            const pending = sessionStore.getPending();
            const verificationId = pending?.kind === 'login' ? pending.verification_id : undefined;
            if (!verificationId) {
                throw authError('VERIFICATION_NOT_FOUND', 'Please request a new code before verifying.');
            }
            const completed = await authServiceV2.loginComplete(
                { email, code, verification_id: verificationId },
                createIdempotencyKey(),
            );
            sessionStore.applySession({
                identity_id: completed.identity_id,
                session_id: completed.session_id,
                bearer_token: completed.access_token,
                active_org_id: completed.active_org_id ?? null,
                active_workspace_id: completed.active_workspace_id ?? null,
                remember_me: rememberMe,
            });
            const userData = await authService.getCurrentUser();
            syncSession();
            setUser(userData);
            setOtpSent(false);
            setOtpExpiresIn(null);
            redirectAfterLogin(userData.role);
        } catch (err) {
            const msg = getErrorMessage(err, 'Invalid OTP code');
            setError(msg);
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, [redirectAfterLogin, syncSession]);

    // ── OTP Register ──────────────────────────────────────────────────────────

    const requestRegisterOTP = useCallback(async (email: string) => {
        try {
            setOtpLoading(true);
            setError(null);
            const res = await authService.requestRegisterOTP(email);
            setOtpSent(true);
            setOtpExpiresIn(res.expiresIn ?? null);
        } catch (err) {
            const msg = getErrorMessage(err, 'Failed to send OTP');
            setError(msg);
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, []);

    /**
     * V2 register/complete — create the account + session. `phone` is accepted
     * for signature stability but V2 has no phone field on register/complete.
     */
    const verifyRegisterOTP = useCallback(async (
        email: string,
        code: string,
        firstName: string,
        lastName: string,
        _phone?: string,
        redirectOverride?: string,
    ) => {
        try {
            setOtpLoading(true);
            setError(null);
            const pending = sessionStore.getPending();
            const verificationId = pending?.kind === 'register' ? pending.verification_id : undefined;
            if (!verificationId) {
                throw authError('VERIFICATION_NOT_FOUND', 'Please request a new code before verifying.');
            }
            const completed = await authServiceV2.registerComplete(
                {
                    email,
                    code,
                    verification_id: verificationId,
                    first_name: firstName,
                    last_name: lastName,
                },
                createIdempotencyKey(),
            );
            sessionStore.applySession({
                identity_id: completed.identity_id,
                session_id: completed.session_id,
                bearer_token: completed.access_token,
                active_org_id: completed.organization_id ?? null,
                active_workspace_id: completed.workspace_id ?? null,
                remember_me: false,
            });
            const userData = await authService.getCurrentUser();
            syncSession();
            setUser(userData);
            setOtpSent(false);
            setOtpExpiresIn(null);
            if (redirectOverride) {
                // Invite flow — go directly to the redirect target, skip onboarding
                router.push(redirectOverride);
            } else {
                sessionStorage.setItem(WELCOME_FLAG, '1');
                redirectAfterLogin(userData.role);
            }
        } catch (err) {
            const msg = getErrorMessage(err, 'Registration failed');
            setError(msg);
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, [redirectAfterLogin, router, syncSession]);

    // ── Reset OTP state ───────────────────────────────────────────────────────

    const resetOTP = useCallback(() => {
        setOtpSent(false);
        setOtpExpiresIn(null);
        setError(null);
    }, []);

    // ── Organization / workspace context switching (FI-A3.0) ─────────────────

    const switchOrganization = useCallback(async (orgId: string, rememberedWorkspaceId?: string | null) => {
        const identityId = sessionStore.getIdentityId();
        if (!identityId) {
            throw authError('NO_V2_SESSION', 'Sign in again to switch organizations.');
        }
        const ctx = await authServiceV2.selectV2Organization({
            identity_id: identityId,
            org_id: orgId,
            remembered_workspace_id: rememberedWorkspaceId ?? null,
        });
        sessionStore.applyContext({
            active_org_id: ctx.active_org_id ?? null,
            active_workspace_id: ctx.active_workspace_id ?? null,
        });
        syncSession();
    }, [syncSession]);

    const switchWorkspace = useCallback(async (orgId: string, workspaceId: string) => {
        const identityId = sessionStore.getIdentityId();
        if (!identityId) {
            throw authError('NO_V2_SESSION', 'Sign in again to switch workspaces.');
        }
        const ctx = await authServiceV2.selectV2Workspace({
            identity_id: identityId,
            org_id: orgId,
            workspace_id: workspaceId,
        });
        sessionStore.applyContext({
            active_org_id: ctx.active_org_id ?? null,
            active_workspace_id: ctx.active_workspace_id ?? null,
        });
        syncSession();
    }, [syncSession]);

    // ── Logout ────────────────────────────────────────────────────────────────
    // `setUser(null)` is what flips ProtectedRoute's `isAuthenticated` to
    // false — the moment that happens, ProtectedRoute swaps its entire
    // children tree for a spinner (see components/layout/ProtectedRoute.tsx),
    // unmounting anything calling logout() instantly. `{ redirect: false }`
    // therefore has to defer the state clear itself, not just the redirect:
    // it leaves the session cookie-invalidated server-side but local state
    // untouched, and the caller finishes the job via completeLogout() once
    // it's safe to unmount (e.g. a confirm modal's onAfterClose).

    const completeLogout = useCallback((redirectTo?: string) => {
        setUser(null);
        syncSession();
        const targetUrl = redirectTo || '/login';
        if (typeof window !== 'undefined') {
            window.location.href = targetUrl;
        } else {
            router.push(targetUrl);
        }
    }, [router, syncSession]);

    const logout = useCallback(async (redirectTo?: string, options?: { redirect?: boolean }) => {
        try {
            await authService.logout();
        } catch {
            // ignore — server clears cookie regardless
        } finally {
            if (options?.redirect === false) return;
            completeLogout(redirectTo);
        }
    }, [completeLogout]);

    const logoutFromAllDevices = useCallback(async (options?: { redirect?: boolean }) => {
        try {
            await authService.logoutFromAllDevices();
        } catch {
            // ignore
        } finally {
            if (options?.redirect === false) return;
            completeLogout();
        }
    }, [completeLogout]);

    // ── Helpers ───────────────────────────────────────────────────────────────

    const hasFeature = useCallback((feature: string) => features.includes(feature), [features]);
    const clearError = useCallback(() => setError(null), []);

    const isPlatformAdmin = Boolean(user?.isPlatformAdmin ?? (user?.role === 'ADMIN'));
    const orgRole = user?.orgRole ?? null;

    return {
        user,
        isAuthenticated: !!user,
        isLoading,
        isPlatformAdmin,
        orgRole,
        features,
        hasFeature,
        requestLoginOTP,
        verifyLoginOTP,
        requestRegisterOTP,
        verifyRegisterOTP,
        otpLoading,
        otpSent,
        otpExpiresIn,
        resetOTP,
        refreshUser,
        logout,
        logoutFromAllDevices,
        completeLogout,
        identityId: sessionIds.identityId,
        sessionId: sessionIds.sessionId,
        activeOrgId: sessionIds.activeOrgId,
        activeWorkspaceId: sessionIds.activeWorkspaceId,
        hasV2Session: Boolean(sessionIds.identityId && sessionIds.sessionId),
        sessionToken: sessionIds.bearerToken || sessionStore.getBearerToken(),
        switchOrganization,
        switchWorkspace,
        error,
        clearError,
    };
}

export default useAuth;

// Re-export shared error helpers (moved to utils/auth-errors.ts) so existing
// callers importing them from use-auth keep working (login page etc.).
export { getErrorStatus, getErrorMessage, getErrorCode, authError };
