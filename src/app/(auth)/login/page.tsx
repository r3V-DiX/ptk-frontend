'use client';
// src/app/(auth)/login/page.tsx
// FI-A3.2 Task 2 — Sign In route (/auth/login). Thin page shell: the
// content lives in SignInContent (credentials form) + SignInVerification
// (verification-required transition) so each file stays under the
// 350-line limit. Suspense is required because SignInContent reads
// useSearchParams (expired / registered / redirect / error).

import { Suspense } from 'react';
import { SignInContent } from './SignInContent';
import { CenteredSpinner } from './SignInShared';

export default function LoginPage() {
  return (
    <Suspense fallback={<CenteredSpinner />}>
      <SignInContent />
    </Suspense>
  );
}
