'use client';

import { Suspense, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter, useSearchParams } from 'next/navigation';
import { redirectWithPolicyCheck } from '@/lib/auth/policyRedirect';
import { ptkClient } from '@/lib/api/client';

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
                    const { authClient } = await import('@/lib/api/client');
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

        if (window.opener && !window.opener.closed) {
            window.opener.postMessage(
                { type: 'AUTH_SUCCESS', role: user.role },
                window.location.origin,
            );
            window.close();
            return;
        }

        // Fire consent silently — idempotent on backend, safe for both new and returning users
        ptkClient.post('/api/v1/privacy/consent', {
            consented: true, source_page: '/auth/callback', form_name: 'google_oauth',
        }).catch(() => { /* non-fatal */ });

        const dest = user.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard';
        redirectWithPolicyCheck(router.replace.bind(router), dest);
    }, [user, router, searchParams]);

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
