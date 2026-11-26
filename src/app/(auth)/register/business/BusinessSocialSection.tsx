'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Building2 } from 'lucide-react';
import { authService } from '@/features/auth/services/auth.service';
import { getErrorMessage } from '@/features/auth/utils/auth-errors';
import { GoogleButton, MicrosoftButton, GitHubButton } from '@/features/auth/components/providers';
import { OrDivider } from '../RegisterShared';

interface BusinessSocialSectionProps {
  isSubmitting: boolean;
  onError: (msg: string | null) => void;
}

export function BusinessSocialSection({ isSubmitting, onError }: BusinessSocialSectionProps) {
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
        onError(`Unable to start ${provider} signup. Please try again.`);
      }
    } catch (err) {
      setLoading(false);
      onError(getErrorMessage(err, `Unable to start ${provider} signup. Please try again.`));
    }
  };

  return (
    <>
      <OrDivider />

      <div className="flex flex-col gap-2.5">
        <GoogleButton
          onClick={() =>
            handleProviderOAuth(
              'google',
              () =>
                authService.getGoogleAuthUrl(
                  'BUSINESS',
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
                  'BUSINESS',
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

      {/* Need SSO prompt */}
      <div className="pt-3 pb-1 text-center text-xs text-slate-600 flex items-center justify-center gap-1.5">
        <Building2 size={13} className="text-slate-400" />
        <span>Need SSO for your organization?</span>
        <a
          href="mailto:sales@pentoolkit.com?subject=Enterprise%20SSO%20Inquiry"
          className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          Contact sales
        </a>
      </div>
    </>
  );
}

export default BusinessSocialSection;
