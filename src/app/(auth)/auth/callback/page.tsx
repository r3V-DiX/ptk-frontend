'use client';

export const dynamic = 'force-dynamic';

import { Suspense, useEffect, useState, useRef } from 'react';

import { useAuth } from '@/contexts/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';
import { ptkClient } from '@/lib/api/client';
import { API } from '@/config/api.config';
import { authServiceV2 } from '@/features/auth/services/auth.service.v2';
import { sessionStore } from '@/lib/store/sessionStore';
import { logger } from '@/lib/utils/logger';

function AuthCallbackContent() {
    const { refreshUser, user } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState<string | null>(null);
    const processedRef = useRef(false);

    useEffect(() => {
        if (processedRef.current) return;

        const code = searchParams.get('code');
        const state = searchParams.get('state');
        const oauthError = searchParams.get('error');
        const errorDesc = searchParams.get('error_description');

        if (!code && !oauthError) {
            // User landed on callback without OAuth parameters
            return;
        }
        processedRef.current = true;

        // Clean up URL query parameters from browser history immediately to prevent code leakage
        if (typeof window !== 'undefined' && window.location.search) {
            window.history.replaceState({}, '', window.location.pathname);
        }

        const run = async () => {
            const savedState = typeof window !== 'undefined'
                ? sessionStorage.getItem('ptk_oauth_state')
                : null;
            const savedProvider = typeof window !== 'undefined'
                ? sessionStorage.getItem('ptk_oauth_provider')
                : null;
            const savedRedirectUri = typeof window !== 'undefined'
                ? sessionStorage.getItem('ptk_oauth_redirect_uri')
                : null;

            // Clear temporary storage items
            if (typeof window !== 'undefined') {
                sessionStorage.removeItem('ptk_oauth_state');
                sessionStorage.removeItem('ptk_oauth_provider');
                sessionStorage.removeItem('ptk_oauth_redirect_uri');
            }

            // Determine provider: prefer explicit sessionStorage, fallback to state prefix
            let provider: 'google' | 'microsoft' = 'google';
            if (savedProvider === 'microsoft' || (state && state.startsWith('microsoft_'))) {
                provider = 'microsoft';
            } else if (savedProvider === 'google' || (state && state.startsWith('google_'))) {
                provider = 'google';
            }

            // Handle provider-reported errors or user cancellation
            if (oauthError) {
                const isCancellation = oauthError === 'access_denied' || oauthError === 'consent_required';
                logger.warn('[auth] OAuth provider returned error/cancellation', {
                    provider,
                    stage: 'oauth_callback',
                    error_code: oauthError,
                    error_description: errorDesc || null,
                });

                if (isCancellation) {
                    setError('Sign-in was cancelled.');
                    setTimeout(() => router.push('/login?error=cancelled'), 1500);
                } else {
                    setError('Authentication failed. Please try again.');
                    setTimeout(() => router.push(`/login?error=${encodeURIComponent(oauthError)}`), 2000);
                }
                return;
            }

            // CSRF State parameter verification (if state was recorded at start)
            if (savedState && state && savedState !== state) {
                logger.error('[auth] OAuth state verification failed (CSRF mismatch)', {
                    provider,
                    stage: 'oauth_callback_state_check',
                    error_code: 'CSRF_STATE_MISMATCH',
                });
                setError('Security verification failed. Please try again.');
                setTimeout(() => router.push('/login?error=CSRF_STATE_MISMATCH'), 2000);
                return;
            }

            // V2 Flow: Authorization code exchange via POST JSON
            if (code) {
                try {
                    const redirect_uri = savedRedirectUri || (typeof window !== 'undefined'
                        ? `${window.location.origin}/auth/callback`
                        : undefined);

                    const res = provider === 'microsoft'
                        ? await authServiceV2.oauthMicrosoft({ code, redirect_uri, state: state || undefined })
                        : await authServiceV2.oauthGoogle({ code, redirect_uri, state: state || undefined });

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
                    const errorCode = e?.response?.data?.error?.code ?? e?.error?.code ?? 'OAUTH_EXCHANGE_FAILED';
                    logger.error('[auth] V2 OAuth code exchange failed', {
                        provider,
                        stage: 'oauth_v2_code_exchange',
                        error_code: errorCode,
                        http_status: e?.response?.status ?? e?.error?.status_code ?? null,
                        request_id: e?.meta?.request_id ?? null,
                    });
                    setError('Authentication failed. Please try again.');
                    setTimeout(() => router.push(`/login?error=${encodeURIComponent(errorCode)}`), 2000);
                    return;
                }
            }

            // Neither code nor error parameter present
            logger.error('[auth] OAuth callback missing code parameter', {
                provider,
                stage: 'oauth_callback',
                error_code: 'MISSING_CODE',
            });
            router.push('/login?error=MISSING_CODE');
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
