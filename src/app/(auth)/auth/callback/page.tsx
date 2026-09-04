'use client';

export const dynamic = 'force-dynamic';

import { Suspense, useEffect, useState, useRef } from 'react';

import { useAuth } from '@/contexts/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';
import { authClient, ptkClient, unwrap } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';
import { logger } from '@/lib/utils/logger';

interface SessionSetPayload {
    id?: string;
    identity_id?: string;
    session_id?: string;
    access_token?: string;
    active_org_id?: string | null;
    active_workspace_id?: string | null;
    active_org?: { org_id?: string } | null;
    workspaces?: unknown[];
}

function AuthCallbackContent() {
    const { refreshUser, user } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState<string | null>(null);
    const processedRef = useRef(false);

    useEffect(() => {
        if (processedRef.current) return;

        const code = searchParams.get('code');
        const token = searchParams.get('token');
        const oauthError = searchParams.get('error');

        if (!code && !token && !oauthError) return;
        processedRef.current = true;

        // Clean up URL query parameters from browser history to prevent code/token leakage
        if (typeof window !== 'undefined' && window.location.search) {
            window.history.replaceState({}, '', window.location.pathname);
        }

        const run = async () => {
            const storedProvider = typeof window !== 'undefined'
                ? sessionStorage.getItem('ptk_oauth_provider')
                : null;
            if (typeof window !== 'undefined') {
                sessionStorage.removeItem('ptk_oauth_provider');
            }
            const isMicrosoft = Boolean(
                storedProvider === 'microsoft' ||
                (typeof window !== 'undefined' && window.location.href.includes('microsoft'))
            );
            const provider = isMicrosoft ? 'microsoft' : 'google';

            if (oauthError) {
                logger.error('[auth] OAuth callback returned error', {
                    provider,
                    stage: 'oauth_callback',
                    error_code: oauthError,
                });
                setError('Authentication failed. Please try again.');
                setTimeout(() => router.push(`/login?error=${oauthError}`), 2000);
                return;
            }

            // ── V2 Flow: Authorization code exchange ────────────────────────
            if (code) {
                try {
                    const redirect_uri = typeof window !== 'undefined'
                        ? `${window.location.origin}/auth/callback`
                        : undefined;
                    const res = isMicrosoft
                        ? await authServiceV2.oauthMicrosoft({ code, redirect_uri })
                        : await authServiceV2.oauthGoogle({ code, redirect_uri });

                    sessionStore.applySession({
                        identity_id: res.identity_id,
                        session_id: res.session_id,
                        bearer_token: res.access_token,
                        active_org_id: res.active_org_id ?? null,
                        active_workspace_id: res.active_workspace_id ?? null,
                        remember_me: false,
                    });

                    await refreshUser();
                    return;
                } catch (err: unknown) {
                    const e = err as {
                        response?: { status?: number; data?: { error?: { code?: string; message?: string } } };
                        error?: { code?: string; message?: string; status_code?: number };
                        meta?: { request_id?: string };
                    };
                    logger.error('[auth] V2 OAuth code exchange failed', {
                        provider,
                        stage: 'oauth_v2_code_exchange',
                        error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'OAUTH_EXCHANGE_FAILED',
                        http_status: e?.response?.status ?? e?.error?.status_code ?? null,
                        request_id: e?.meta?.request_id ?? null,
                    });
                    setError('Authentication failed. Please try again.');
                    setTimeout(() => router.push('/login?error=OAUTH_EXCHANGE_FAILED'), 2000);
                    return;
                }
            }

            // ── Legacy V1 Flow (Token redirect fallback) ────────────────────
            if (!token) {
                logger.error('[auth] OAuth callback missing token or code parameter', {
                    provider,
                    stage: 'oauth_callback',
                    error_code: 'MISSING_CREDENTIALS',
                });
                router.push('/login?error=MISSING_TOKEN');
                return;
            }

            // 1. Establish cookie session via backend (V1 compatibility) + retrieve session info
            let sessionData: SessionSetPayload | null = null;
            try {
                const res = await authClient.post('/api/v1/auth/session/set', { token });
                sessionData = unwrap<SessionSetPayload>(res);
            } catch (err: unknown) {
                const e = err as {
                    response?: { status?: number; data?: { error?: { code?: string } } };
                    error?: { code?: string; status_code?: number };
                    meta?: { request_id?: string };
                };
                logger.error('[auth] OAuth session set failed', {
                    provider,
                    stage: 'oauth_exchange',
                    error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'SESSION_SET_FAILED',
                    http_status: e?.response?.status ?? e?.error?.status_code ?? null,
                    request_id: e?.meta?.request_id ?? null,
                });
                router.push('/login?error=SESSION_SET_FAILED');
                return;
            }

            // 2. Establish V2 bearer session in sessionStore
            try {
                const identityId = sessionData?.identity_id || sessionData?.id || '';
                const sessionId = sessionData?.session_id || '';
                const activeOrgId = sessionData?.active_org_id || sessionData?.active_org?.org_id || null;
                const activeWorkspaceId = sessionData?.active_workspace_id || null;

                sessionStore.applySession({
                    identity_id: identityId,
                    session_id: sessionId,
                    bearer_token: token,
                    active_org_id: activeOrgId,
                    active_workspace_id: activeWorkspaceId,
                    remember_me: false,
                });
            } catch {
                logger.error('[auth] OAuth session apply failed', {
                    provider,
                    stage: 'session_apply',
                    error_code: 'SESSION_APPLY_FAILED',
                });
                router.push('/login?error=SESSION_APPLY_FAILED');
                return;
            }

            // 3. Refresh user state via V2-first getCurrentUser
            try {
                await refreshUser();
            } catch (err: unknown) {
                const e = err as {
                    response?: { status?: number; data?: { error?: { code?: string } } };
                    error?: { code?: string; status_code?: number };
                    meta?: { request_id?: string };
                };
                logger.error('[auth] OAuth refresh user failed', {
                    provider,
                    stage: 'refresh_user',
                    error_code: e?.response?.data?.error?.code ?? e?.error?.code ?? 'REFRESH_USER_FAILED',
                    http_status: e?.response?.status ?? e?.error?.status_code ?? null,
                    request_id: e?.meta?.request_id ?? null,
                });
                router.push('/login?error=AUTH_FAILED');
            }
        };

        run();
    }, [refreshUser, router, searchParams]);

    useEffect(() => {
        if (!user) return;

        const provider = typeof window !== 'undefined' && window.location.href.includes('microsoft')
            ? 'microsoft_oauth'
            : 'google_oauth';
        ptkClient.post(API.PRIVACY_V2.CONSENT.ACCEPT, {
            source_page: '/auth/callback', form_name: provider,
        }).catch(() => { /* non-fatal */ });

        // Consume the redirect saved before the OAuth bounce (e.g. /join?token=xxx)
        const pendingRedirect = typeof window !== 'undefined'
            ? sessionStorage.getItem('ptk_oauth_redirect')
            : null;
        if (pendingRedirect) {
            sessionStorage.removeItem('ptk_oauth_redirect');
            router.replace(pendingRedirect);
            return;
        }

        // Centralized post-auth destination resolution
        const dest = resolvePostAuthDestination(user);
        redirectWithPolicyCheck(router.replace.bind(router), dest);
    }, [user, router]);

    if (error) {
        return (
            <div style={{
                minHeight: '100vh',
                background: 'var(--bg-primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'var(--font-sans)',
            }}>
                <div style={{ textAlign: 'center' }}>
                    <p style={{ color: 'var(--sev-critical)', fontSize: 14, marginBottom: 8 }}>{error}</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>Redirecting to login...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'var(--bg-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-sans)',
        }}>
            <div style={{ textAlign: 'center' }}>
                <span style={{
                    display: 'inline-block', width: 20, height: 20,
                    border: '2px solid var(--border-default)',
                    borderTopColor: 'var(--accent-primary)',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                    marginBottom: 12,
                }} />
                <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>Completing authentication...</p>
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}

export default function OAuthCallbackPage() {
    return (
        <Suspense fallback={
            <div style={{
                minHeight: '100vh',
                background: 'var(--bg-primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
                <span style={{
                    display: 'inline-block', width: 20, height: 20,
                    border: '2px solid var(--border-default)',
                    borderTopColor: 'var(--accent-primary)',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                }} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        }>
            <AuthCallbackContent />
        </Suspense>
    );
}
