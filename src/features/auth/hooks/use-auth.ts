// Path: src/features/auth/hooks/use-auth.ts
// Core auth hook — OTP login + register flow, cookie-based, no localStorage



import { useState, useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { authService, UserProfile } from '../services/auth.service';
import { SESSION_CLEARED_EVENT } from '@/lib/api/client';
import ptkClient from '@/lib/api/client';
import { POLICY_FLAG } from '@/lib/auth/policyRedirect';

const WELCOME_FLAG = 'ptk_show_welcome';

// ============================================
// PUBLIC ROUTES — no redirect on these paths
// ============================================

// ============================================
// TYPES
// ============================================

export type AuthStep =
    | 'idle'
    | 'otp_sent'
    | 'loading'
    | 'authenticated';

export interface UseAuthReturn {
    // State
    user: UserProfile | null;
    isAuthenticated: boolean;
    isLoading: boolean;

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
    logout: () => Promise<void>;
    logoutFromAllDevices: () => Promise<void>;

    // Errors
    error: string | null;
    clearError: () => void;
}

// ============================================
// HELPERS
// ============================================`

function getErrorStatus(err: any): number {
    if (err?.response?.status) return err.response.status;
    if (err?.response?.data?.statusCode) return err.response.data.statusCode;
    if (err?.error?.statusCode) return err.error.statusCode;
    if (err?.statusCode) return err.statusCode;
    return 0;
}

function getErrorMessage(err: any, fallback: string): string {
    if (err?.error?.detail) return err.error.detail;
    if (err?.error?.message) return err.error.message;

    const data = err?.response?.data ?? err;

    if (data?.code && data.code !== 'VALIDATION_ERROR') {
        return data.message || fallback;
    }

    if (data?.code === 'VALIDATION_ERROR') {
        return data?.errors?.[0] || data?.message || fallback;
    }

    return data?.message || err?.message || fallback;
}

export function getErrorCode(err: any): string | null {
    return (
        err?.response?.data?.code ||
        err?.code ||
        err?.error?.code ||
        null
    );
}

// ============================================
// HOOK
// ============================================

export function useAuth(): UseAuthReturn {
    const router = useRouter();

    const [user, setUser]               = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading]     = useState(true);
    const [features, setFeatures]       = useState<string[]>([]);
    const [otpLoading, setOtpLoading]   = useState(false);
    const [otpSent, setOtpSent]         = useState(false);
    const [otpExpiresIn, setOtpExpiresIn] = useState<number | null>(null);
    const [error, setError]             = useState<string | null>(null);

    // Monotonic counter — each refreshUser() call gets a unique id.
    // Only the response from the LATEST call updates state; stale
    // responses (e.g. the initial mount 401 that races with the
    // post-OAuth cookie call) are silently dropped.
    const refreshSeq = useRef(0);

    // ── Fetch current user on mount ──────────────────────────────────────────

    const fetchFeatures = useCallback(async () => {
        try {
            const res = await ptkClient.get('/api/v1/preferences');
            setFeatures(res.data?.features_enabled ?? []);
        } catch {
            setFeatures([]);
        }
    }, []);

    const refreshUser = useCallback(async () => {
        const seq = ++refreshSeq.current;
        try {
            setIsLoading(true);
            const userData = await authService.getCurrentUser();
            if (seq !== refreshSeq.current) return; // stale — a newer call is in flight
            setUser(userData);
            setError(null);
            await fetchFeatures(); // await so features are set before isLoading clears
        } catch (err: any) {
            if (seq !== refreshSeq.current) return; // stale
            setUser(null);
            setFeatures([]);
            const status = getErrorStatus(err);
            if (status !== 401 && status !== 0) {
                setError(getErrorMessage(err, 'Failed to fetch user'));
            }
        } finally {
            if (seq === refreshSeq.current) setIsLoading(false);
        }
    }, [fetchFeatures]);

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
    }, []);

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

    const requestLoginOTP = useCallback(async (email: string) => {
        try {
            setOtpLoading(true);
            setError(null);
            const res = await authService.requestOTP(email);
            setOtpSent(true);
            setOtpExpiresIn(res.expiresIn ?? null);
        } catch (err: any) {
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

    const verifyLoginOTP = useCallback(async (
        email: string,
        code: string,
        rememberMe: boolean = false,
    ) => {
        try {
            setOtpLoading(true);
            setError(null);
            const userData = await authService.verifyOTP(email, code, rememberMe);
            setUser(userData);
            setOtpSent(false);
            setOtpExpiresIn(null);
            redirectAfterLogin(userData.role);
        } catch (err: any) {
            const msg = getErrorMessage(err, 'Invalid OTP code');
            setError(msg);
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, [redirectAfterLogin]);

    // ── OTP Register ──────────────────────────────────────────────────────────

    const requestRegisterOTP = useCallback(async (email: string) => {
        try {
            setOtpLoading(true);
            setError(null);
            const res = await authService.requestRegisterOTP(email);
            setOtpSent(true);
            setOtpExpiresIn(res.expiresIn ?? null);
        } catch (err: any) {
            const msg = getErrorMessage(err, 'Failed to send OTP');
            setError(msg);
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, []);

    const verifyRegisterOTP = useCallback(async (
        email: string,
        code: string,
        firstName: string,
        lastName: string,
        phone?: string,
        redirectOverride?: string,
    ) => {
        try {
            setOtpLoading(true);
            setError(null);
            const userData = await authService.verifyRegisterOTP(
                email, code, firstName, lastName, phone,
            );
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
        } catch (err: any) {
            const msg = getErrorMessage(err, 'Registration failed');
            setError(msg);
            throw err;
        } finally {
            setOtpLoading(false);
        }
    }, [redirectAfterLogin, router]);

    // ── Reset OTP state ───────────────────────────────────────────────────────

    const resetOTP = useCallback(() => {
        setOtpSent(false);
        setOtpExpiresIn(null);
        setError(null);
    }, []);

    // ── Logout ────────────────────────────────────────────────────────────────

    const logout = useCallback(async () => {
        try {
            await authService.logout();
        } catch {
            // ignore — server clears cookie regardless
        } finally {
            setUser(null);
            router.push('/login');
        }
    }, [router]);

    const logoutFromAllDevices = useCallback(async () => {
        try {
            await authService.logoutFromAllDevices();
        } catch {
            // ignore
        } finally {
            setUser(null);
            router.push('/login');
        }
    }, [router]);

    // ── Helpers ───────────────────────────────────────────────────────────────

    const hasFeature = useCallback((feature: string) => features.includes(feature), [features]);
    const clearError = useCallback(() => setError(null), []);

    return {
        user,
        isAuthenticated: !!user,
        isLoading,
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
        error,
        clearError,
    };
}

export default useAuth;