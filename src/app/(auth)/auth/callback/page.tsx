'use client';

import { Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { resolvePostAuthDestination } from '@/lib/auth/postAuthDestination';
import { authClient, ptkClient } from '@/lib/api/client';

function AuthCallbackContent() {
    const { refreshUser, user } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const run = async () => {
            const oauthError = searchParams.get('error');
            if (oauthError) {
                setError('Authentication failed. Please try again.');
                setTimeout(() => router.push(`/login?error=${oauthError}`), 2000);
                return;
            }

            // Google OAuth passes token in URL — POST it back to set the cookie
            // (cross-port redirect drops Set-Cookie, so we do it explicitly here)
            const token = searchParams.get('token');
            if (token) {
                try {
                    await authClient.post('/api/v1/auth/session/set', { token });
                } catch {
                    router.push('/login?error=SESSION_SET_FAILED');
                    return;
                }
            }

            try {
                await refreshUser();
            } catch {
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
        ptkClient.post('/api/v1/privacy/consent', {
            consented: true, source_page: '/auth/callback', form_name: provider,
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

        // AU-2: previously, a brand-new OAuth user (createdAt < 60s) was routed
        // to the legacy V1 `/onboarding` wizard here. That page sits entirely
        // outside dashboard/layout.tsx's ConsentProvider/OnboardingGate tree
        // (its own standalone useAuth()-based guard), so it bypassed both gates
        // — see AUTH_ONBOARDING_DEMO_AUDIT_Report.md §K/§L. Every OAuth user
        // (new or returning) now converges on the same destination as every
        // other auth path via the centralized resolver; /dashboard's own gates
        // decide what they see next.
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
