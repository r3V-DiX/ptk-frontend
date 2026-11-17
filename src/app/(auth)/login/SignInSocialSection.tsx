'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { authService } from '@/features/auth/services/auth.service';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { OrDivider } from './SignInShared';

interface SignInSocialSectionProps {
  isSubmitting: boolean;
  onError: (msg: string | null) => void;
}

export function SignInSocialSection({ isSubmitting, onError }: SignInSocialSectionProps) {
  const searchParams = useSearchParams();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [microsoftLoading, setMicrosoftLoading] = useState(false);

  const handleProviderOAuth = async (
    provider: 'google' | 'microsoft',
    getUrl: () => Promise<{ url: string; state?: string }>,
    setLoading: (v: boolean) => void,
  ) => {
    setLoading(true);
    onError(null);
    const redirect = searchParams.get('redirect');
    if (redirect) sessionStorage.setItem('ptk_oauth_redirect', redirect);
    sessionStorage.setItem('ptk_oauth_provider', provider);
    if (typeof window !== 'undefined') {
      const cb = `${window.location.origin}/auth/callback`;
      sessionStorage.setItem('ptk_oauth_redirect_uri', cb);
    }
    try {
      const res = await getUrl();
      if (res?.url) {
        if (res.state && typeof window !== 'undefined') {
          sessionStorage.setItem('ptk_oauth_state', res.state);
        }
        window.location.href = res.url;
      } else {
        setLoading(false);
        onError(`Unable to start ${provider === 'google' ? 'Google' : 'Microsoft'} sign-in.`);
      }
    } catch {
      setLoading(false);
      onError(`Unable to start ${provider === 'google' ? 'Google' : 'Microsoft'} sign-in. Please try again.`);
    }
  };

  return (
    <>
      <OrDivider />

      {/* Social / OAuth Providers */}
      <div className="flex flex-col gap-2.5">
        <GoogleButton
          onClick={() =>
            handleProviderOAuth(
              'google',
              () =>
                authService.getGoogleAuthUrl(
                  undefined,
                  typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
                ),
              setGoogleLoading,
            )
          }
          disabled={googleLoading || isSubmitting}
          loading={googleLoading}
        />
        <MicrosoftButton
          onClick={() =>
            handleProviderOAuth(
              'microsoft',
              () =>
                authService.getMicrosoftAuthUrl(
                  undefined,
                  typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
                ),
              setMicrosoftLoading,
            )
          }
          disabled={microsoftLoading || isSubmitting}
          loading={microsoftLoading}
        />
        <GitHubButton 
          disabled 
          title="GitHub sign-in is disabled." 
        />
      </div>

      {/* Enterprise SSO Link */}
      <div className="pt-3 pb-1 text-center">
        <button
          type="button"
          disabled
          title="Enterprise SSO is available for organization plans."
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 bg-slate-100/70 border border-slate-200/80 cursor-not-allowed select-none transition-colors"
        >
          <Building2 size={13} className="text-slate-400" />
          <span>Use enterprise SSO</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-1 py-0.2 rounded border border-indigo-200/60">
            Org
          </span>
        </button>
      </div>
    </>
  );
}

export default SignInSocialSection;
